/**
 * One attempt at one snippet: the Monaco editor you type in, the ghost layer,
 * and the engine deciding after every change whether you're on track.
 *
 * Strict mode reverts an off-track edit with the inverse edit (no undo stop,
 * so it nets out inside the same undo group). Free mode keeps it and
 * underlines the wrong range. Errors are counted when made.
 */
import "./editor.css";
import { evaluate, type Cursor, type Evaluation } from "../engine/evaluate.ts";
import { fadeHiddenLines, type FadeLevel } from "../engine/fade.ts";
import { ghostMask } from "../engine/ghost.ts";
import {
  nextTokenRange,
  restOfLineRange,
  type TargetRange,
} from "../engine/hints.ts";
import { MetricsRecorder, type AttemptMetrics } from "../engine/metrics.ts";
import { indentOf, normalize, offsetToPos } from "../engine/text.ts";
import { loadFont } from "../theme/fonts.ts";
import { engineProfile, type EditorBehavior } from "./behavior.ts";
import { UnderlayGhost } from "./ghost-underlay.ts";
import {
  applyPythonRules,
  forceTokenization,
  installDedentOnType,
  monaco,
} from "./monaco-setup.ts";
import {
  overlayOptions,
  SMOOTH_CARET_MS,
  type EditorAppearance,
} from "./monaco-options.ts";

/** The caret starts blinking after this long without a key (§6.5). */
export const IDLE_BLINK_MS = 1000;

export type SessionSnippet = {
  id: string;
  prefill: string;
  target: string;
  hash: string;
};

export type SessionConfig = {
  snippet: SessionSnippet;
  behavior: EditorBehavior;
  editorPresetId: string;
  appearance: EditorAppearance;
  usePrefill: boolean;
  fadeLevel: FadeLevel;
  fadeSeed: number;
  showShape: boolean;
  idleMs: number;
  hesitationMs: number;
  /** called on every wrong keystroke (sound, flash) */
  onError?: () => void;
  /** called on every content keystroke (click sound) */
  onKey?: () => void;
};

export type SessionStatus = "ready" | "typing" | "complete" | "submitted";

export type LiveState = {
  status: SessionStatus;
  onTrack: boolean;
  /** share of the target typed, 0..1 */
  progress: number;
  elapsedMs: number;
  cpm: number;
  accuracy: number;
  errors: number;
  hints: number;
};

export type AttemptResult = {
  snippetId: string;
  contentHash: string;
  completed: boolean;
  submittedWithMistakes: boolean;
  /** wrong characters left when submitted (free mode) */
  mistakesLeft: number;
  fadeLevel: FadeLevel;
  mistakeMode: EditorBehavior["mistakeMode"];
  editorPresetId: string;
  usedPrefill: boolean;
  metrics: AttemptMetrics;
  /** wall-clock ms of the first key and of the finish */
  startedAt: number;
  finishedAt: number;
  fadeSeed: number;
};

type PendingChange = { inserted: string; undoRedo: boolean };

const MODIFIER_KEYS = new Set([
  "Shift",
  "Control",
  "Alt",
  "Meta",
  "CapsLock",
  "AltGraph",
]);

export class TypingSession {
  readonly editor: monaco.editor.IStandaloneCodeEditor;
  readonly ghost: UnderlayGhost;
  readonly latency: number[] = [];
  private readonly model: monaco.editor.ITextModel;
  private readonly overlayHost: HTMLElement;
  private readonly target: string;
  private readonly targetLines: string[];
  private readonly prefixText: string;
  private readonly typedStartLine: number;
  private readonly fadeHidden: boolean[];
  private readonly metrics: MetricsRecorder;
  private readonly overlayDecorations: monaco.editor.IEditorDecorationsCollection;
  private readonly disposables: (() => void)[] = [];
  private readonly listeners = new Set<(s: LiveState) => void>();
  private readonly completionListeners = new Set<(r: AttemptResult) => void>();
  private prev: {
    text: string;
    selections: monaco.Selection[];
    evaluation: Evaluation;
  };
  private pending: PendingChange | null = null;
  private reverting = false;
  private revealed: TargetRange[] = [];
  private lastHint: { progress: number; kind: "token" | "line" } | null = null;
  private status: SessionStatus = "ready";
  private result: AttemptResult | null = null;
  private startedAt: number | null = null;
  /** the typed text, kept after dispose (results screen, tests) */
  private finalDoc: string | null = null;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  /** where followCaret last sent the view (a glide may still be under way) */
  private wantedScrollTop = 0;

  /** Loads the font first: Monaco measures glyphs when the editor is created. */
  static async create(
    container: HTMLElement,
    config: SessionConfig,
  ): Promise<TypingSession> {
    await loadFont(config.appearance.fontFamily, config.appearance.fontSize);
    monaco.editor.remeasureFonts();
    return new TypingSession(container, config);
  }

  /** This session's own element inside the host (a host may briefly hold two). */
  private readonly container: HTMLElement;

  private constructor(
    host: HTMLElement,
    private readonly config: SessionConfig,
  ) {
    const { snippet, behavior, appearance } = config;
    applyPythonRules(behavior);

    const showPrefill = config.usePrefill && snippet.prefill !== "";
    this.target =
      showPrefill || !snippet.prefill
        ? snippet.target
        : normalize(`${snippet.prefill}\n${snippet.target}`);
    this.targetLines = this.target.split("\n");
    this.prefixText = showPrefill ? `${snippet.prefill}\n` : "";
    this.typedStartLine = showPrefill
      ? snippet.prefill.split("\n").length + 1
      : 1;
    this.fadeHidden = fadeHiddenLines(
      this.target,
      config.fadeLevel,
      config.fadeSeed,
    );

    const container = document.createElement("div");
    container.className = "mmt-editor-stack";
    container.style.width = "100%";
    container.style.height = "100%";
    // §6.5: caret glide speed, optional typed fade-in, blinking only when idle
    container.style.setProperty(
      "--caret-speed",
      `${SMOOTH_CARET_MS[appearance.smoothCaret]}ms`,
    );
    container.classList.toggle("mmt-fade-typed", appearance.typedFadeIn);
    container.classList.add("mmt-idle");
    host.append(container);
    this.container = container;
    this.overlayHost = document.createElement("div");
    this.overlayHost.className = "mmt-overlay";
    container.append(this.overlayHost);

    const initialText = showPrefill
      ? `${this.prefixText}${" ".repeat(indentOf(this.targetLines[0] ?? ""))}`
      : "";
    this.editor = monaco.editor.create(this.overlayHost, {
      ...overlayOptions(behavior, appearance),
      value: initialText,
    });
    this.model = this.editor.getModel()!;
    // Monaco defaults to CRLF on Windows; targets and content are LF
    this.model.setEOL(monaco.editor.EndOfLineSequence.LF);
    this.model.updateOptions({
      tabSize: behavior.tabSize,
      insertSpaces: behavior.tabInsertsSpaces,
    });
    this.overlayDecorations = this.editor.createDecorationsCollection();

    this.ghost = new UnderlayGhost(container, this.editor, appearance);
    this.ghost.setTarget(
      `${this.prefixText}${this.target}`,
      this.targetLines,
      this.typedStartLine,
    );

    this.metrics = new MetricsRecorder({
      effectiveChars: this.effectiveChars(),
      targetLines: this.targetLines.length,
      idleMs: config.idleMs,
      hesitationMs: config.hesitationMs,
    });

    const end = this.model.getFullModelRange().getEndPosition();
    this.editor.setPosition(end);
    forceTokenization(this.model, end.lineNumber);
    const cursor = this.typedCursor();
    this.prev = {
      text: initialText,
      selections: this.editor.getSelections() ?? [],
      evaluation: evaluate(
        this.typedDoc(initialText),
        cursor,
        this.target,
        this.profile,
      ),
    };

    this.installHandlers();
    this.render(this.typedDoc(initialText), cursor, this.prev.evaluation);
    this.editor.focus();
  }

  // ---- public API ----------------------------------------------------------

  get liveState(): LiveState {
    const m = this.metrics.snapshot();
    const elapsed = this.result
      ? m.activeMs
      : this.metrics.elapsed(performance.now());
    const typed = this.prev.evaluation.progressIndex;
    return {
      status: this.status,
      onTrack: this.prev.evaluation.status !== "off-track",
      progress: this.target.length ? typed / this.target.length : 1,
      elapsedMs: elapsed,
      cpm:
        elapsed > 0 ? (this.charsTypedEffective(typed) / elapsed) * 60000 : 0,
      accuracy: m.accuracy,
      errors: m.errors.length,
      hints: m.hints.length,
    };
  }

  get evaluation(): Evaluation {
    return this.prev.evaluation;
  }

  get attempt(): AttemptResult | null {
    return this.result;
  }

  get docText(): string {
    return this.finalDoc ?? this.typedDoc(this.model.getValue());
  }

  get targetText(): string {
    return this.target;
  }

  subscribe(fn: (s: LiveState) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  onComplete(fn: (r: AttemptResult) => void): () => void {
    this.completionListeners.add(fn);
    return () => this.completionListeners.delete(fn);
  }

  /** Reveal the next token; a second press in a row reveals the rest of the line. */
  hint(): void {
    if (this.result) return;
    const p = this.prev.evaluation.progressIndex;
    const again =
      this.lastHint?.progress === p && this.lastHint.kind === "token";
    const kind =
      again || this.config.behavior.hintReveals === "line" ? "line" : "token";
    const range =
      kind === "line"
        ? restOfLineRange(this.target, p)
        : nextTokenRange(this.target, p);
    if (!range) return;
    this.revealed.push(range);
    this.lastHint = { progress: p, kind };
    const at = offsetToPos(this.targetLines, range.start);
    this.metrics.hint({ line: at.line, col: at.col, kind });
    this.render(
      this.typedDoc(this.prev.text),
      this.typedCursor(),
      this.prev.evaluation,
    );
  }

  /** Free mode Ctrl+Enter: score the attempt as it is. */
  submit(): void {
    // free mode only, and only once something is typed (the Ctrl+Enter key
    // itself already started the clock, so status can't tell)
    if (
      this.result ||
      this.config.behavior.mistakeMode !== "free" ||
      this.typedDoc(this.prev.text).trim() === ""
    )
      return;
    // everything after the correct prefix is still wrong or missing
    const remaining = Math.max(
      0,
      this.target.length - this.prev.evaluation.progressIndex,
    );
    this.finish(
      false,
      this.prev.evaluation.status === "complete" ? 0 : remaining,
    );
  }

  focus(): void {
    this.editor.focus();
  }

  dispose(): void {
    this.finalDoc = this.docText;
    if (this.idleTimer) clearTimeout(this.idleTimer);
    for (const d of this.disposables) d();
    this.ghost.dispose();
    this.editor.dispose();
    this.container.remove();
  }

  // ---- internals -------------------------------------------------------------

  private get profile() {
    return engineProfile(this.config.behavior);
  }

  /** A key: the caret stops blinking until the keys stop for IDLE_BLINK_MS. */
  private markActive(): void {
    this.container.classList.remove("mmt-idle");
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      this.idleTimer = null;
      this.container.classList.add("mmt-idle");
    }, IDLE_BLINK_MS);
  }

  /**
   * Monkeytype look: keep the typing line at a fixed height, gliding the
   * view (smooth scroll) to follow it; never past the end of the snippet,
   * so a snippet that fits never scrolls.
   */
  private followCaret(): void {
    const anchor = this.config.appearance.scrollAnchor;
    const pos = this.editor.getPosition();
    if (anchor === null || !pos) return;
    const height = this.editor.getLayoutInfo().height;
    const lineHeight = this.config.appearance.lineHeight;
    const lines = this.typedStartLine - 1 + this.targetLines.length;
    // the overlay only holds what is typed so far: size the whole snippet (padding 12 + 12)
    const content = 24 + lines * lineHeight;
    const max = Math.max(0, content - height);
    const lineTop = this.editor.getTopForLineNumber(pos.lineNumber);
    const want = Math.round(
      Math.min(max, Math.max(0, lineTop - (height - lineHeight) * anchor)),
    );
    if (Math.abs(want - this.wantedScrollTop) < 1) return;
    this.wantedScrollTop = want;
    this.editor.setScrollTop(want, monaco.editor.ScrollType.Smooth);
  }

  private effectiveChars(): number {
    return (
      this.targetLines.reduce((n, l) => n + l.length - indentOf(l), 0) +
      this.targetLines.length -
      1
    );
  }

  private charsTypedEffective(progress: number): number {
    const typed = this.target.slice(0, progress).split("\n");
    return (
      typed.reduce((n, l) => n + l.length - indentOf(l), 0) + typed.length - 1
    );
  }

  private typedDoc(text: string): string {
    return text.slice(this.prefixText.length);
  }

  private typedCursor(): Cursor {
    const pos = this.editor.getPosition() ?? new monaco.Position(1, 1);
    const line = pos.lineNumber - this.typedStartLine;
    return line < 0 ? { line: 0, col: 0 } : { line, col: pos.column - 1 };
  }

  private installHandlers(): void {
    const ed = this.editor;
    const sub = (d: monaco.IDisposable) =>
      this.disposables.push(() => d.dispose());

    const b = this.config.behavior;
    sub(
      installDedentOnType(
        ed,
        () => b.autoIndentOnEnter && b.autoDedentKeywords,
      ),
    );

    sub(
      this.model.onDidChangeContent((e) => {
        if (this.reverting || this.result) return;
        const inserted = e.changes.map((c) => c.text).join("");
        const undoRedo = e.isUndoing || e.isRedoing;
        if (this.pending) {
          this.pending.inserted += inserted;
          this.pending.undoRedo ||= undoRedo;
          return;
        }
        this.pending = { inserted, undoRedo };
        // the cursor is updated after the content event; evaluate once it has
        queueMicrotask(() => this.processChange());
      }),
    );

    sub(
      ed.onDidChangeCursorSelection(() => {
        if (this.pending || this.reverting || this.result) return;
        this.prev.selections = ed.getSelections() ?? [];
        const cursor = this.typedCursor();
        const doc = this.typedDoc(this.prev.text);
        this.prev.evaluation = evaluate(doc, cursor, this.target, this.profile);
        this.render(doc, cursor, this.prev.evaluation);
      }),
    );

    sub(
      ed.onKeyDown((e) => {
        if (MODIFIER_KEYS.has(e.browserEvent.key) || this.result) return;
        const at = offsetToPos(
          this.targetLines,
          this.prev.evaluation.progressIndex,
        );
        this.metrics.key(performance.now(), at.line, at.col);
        this.markActive();
        if (this.status === "ready") {
          this.status = "typing";
          this.startedAt = Date.now();
        }
        if (e.browserEvent.key === "Backspace") this.metrics.backspace();
      }),
    );

    sub(ed.onDidBlurEditorText(() => this.metrics.blur(performance.now())));
    const onWindowBlur = () => this.metrics.blur(performance.now());
    window.addEventListener("blur", onWindowBlur);
    this.disposables.push(() =>
      window.removeEventListener("blur", onWindowBlur),
    );

    // no pasting or dropping text in: count the attempt instead
    const block = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.type === "paste" || e.type === "drop") this.metrics.paste();
    };
    for (const type of ["paste", "drop", "dragover"]) {
      this.container.addEventListener(type, block, true);
      this.disposables.push(() =>
        this.container.removeEventListener(type, block, true),
      );
    }

    // app shortcuts (hint, submit, …) are handled by the app (ui/shortcuts);
    // F1 must not open anything
    ed.addCommand(monaco.KeyCode.F1, () => undefined);
  }

  private processChange(): void {
    const change = this.pending;
    this.pending = null;
    if (!change || this.result) return;
    const t0 = performance.now();
    // keep tokens up to the cursor so the next Enter applies the indent rules
    forceTokenization(this.model, this.editor.getPosition()?.lineNumber ?? 1);
    const text = this.model.getValue();

    // the prefill is read-only
    if (this.prefixText && !text.startsWith(this.prefixText)) {
      this.revert(text);
      this.recordLatency(t0);
      return;
    }

    const doc = this.typedDoc(text);
    const cursor = this.typedCursor();
    const ev = evaluate(doc, cursor, this.target, this.profile);

    // free mode: a mistake counts once, when it is made; keys typed while the
    // code is already off track are neither right nor wrong (§4.3)
    const alreadyOff =
      this.config.behavior.mistakeMode === "free" &&
      this.prev.evaluation.status === "off-track";
    if (change.inserted.length > 0 && !change.undoRedo && alreadyOff) {
      this.config.onKey?.();
    } else if (change.inserted.length > 0 && !change.undoRedo) {
      const correct = ev.status !== "off-track";
      this.metrics.content(correct);
      this.config.onKey?.();
      if (!correct) {
        const p = this.prev.evaluation.progressIndex;
        const at = offsetToPos(this.targetLines, p);
        const expected = this.target[p] ?? "";
        this.metrics.error(performance.now(), {
          line: at.line,
          col: at.col,
          expected: expected === "\n" ? "⏎" : expected,
          typed: change.inserted,
        });
        this.signalError();
        if (this.config.behavior.mistakeMode === "strict") {
          this.revert(text);
          this.emit();
          this.recordLatency(t0);
          return;
        }
      }
    }

    this.prev = {
      text,
      selections: this.editor.getSelections() ?? [],
      evaluation: ev,
    };
    this.render(doc, cursor, ev);
    if (ev.status === "complete") this.finish(true, 0);
    this.recordLatency(t0);
  }

  /** Undo the last change with its inverse edit (no undo stop: it nets out in the undo group). */
  private revert(current: string): void {
    const prev = this.prev.text;
    let p = 0;
    while (p < prev.length && p < current.length && prev[p] === current[p]) p++;
    let s = 0;
    while (
      s < prev.length - p &&
      s < current.length - p &&
      prev[prev.length - 1 - s] === current[current.length - 1 - s]
    ) {
      s++;
    }
    const start = this.model.getPositionAt(p);
    const end = this.model.getPositionAt(current.length - s);
    this.reverting = true;
    try {
      this.editor.executeEdits(
        "mmt-strict",
        [
          {
            range: monaco.Range.fromPositions(start, end),
            text: prev.slice(p, prev.length - s),
          },
        ],
        this.prev.selections,
      );
      this.editor.setSelections(this.prev.selections);
    } finally {
      this.reverting = false;
    }
  }

  private signalError(): void {
    this.config.onError?.();
    if (!this.config.behavior.errorFlash) return;
    this.container.classList.remove("mmt-flash");
    void this.container.offsetWidth; // restart the animation
    this.container.classList.add("mmt-flash");
  }

  private render(doc: string, cursor: Cursor, ev: Evaluation): void {
    const docLines = doc.split("\n");
    const mask = ghostMask({
      docLines,
      cursor,
      targetLines: this.targetLines,
      fadeHidden: this.fadeHidden,
      revealed: this.revealed,
      showShape: this.config.showShape,
    });
    this.ghost.render(mask);

    const decorations: monaco.editor.IModelDeltaDecoration[] = [];
    const line0 = this.typedStartLine;
    if (ev.status === "on-track" && ev.pendingAutoClose) {
      // auto-inserted closers wait invisibly; the ghost shows where they belong
      const end = this.model.getFullModelRange().getEndPosition();
      decorations.push({
        range: new monaco.Range(
          line0 + cursor.line,
          cursor.col + 1,
          end.lineNumber,
          end.column,
        ),
        options: { inlineClassName: "mmt-pending" },
      });
    }
    if (this.config.behavior.mistakeMode === "free") {
      for (const e of ev.errors) {
        decorations.push({
          range: new monaco.Range(
            line0 + e.line,
            e.startCol + 1,
            line0 + e.line,
            e.endCol + 1,
          ),
          options: { inlineClassName: "mmt-typed-error" },
        });
      }
    }
    if (this.config.appearance.typedFadeIn && cursor.col > 0) {
      // the character just typed fades in (a CSS animation on this one span)
      decorations.push({
        range: new monaco.Range(
          line0 + cursor.line,
          cursor.col,
          line0 + cursor.line,
          cursor.col + 1,
        ),
        options: { inlineClassName: "mmt-just-typed" },
      });
    }
    this.overlayDecorations.set(decorations);
    this.followCaret();
    // a bracket-match box around an invisible pending closer only confuses
    this.container.classList.toggle(
      "mmt-pending-close",
      ev.status === "on-track" && ev.pendingAutoClose !== "",
    );
    this.emit();
  }

  private finish(completed: boolean, mistakesLeft: number): void {
    this.status = completed ? "complete" : "submitted";
    this.result = {
      snippetId: this.config.snippet.id,
      contentHash: this.config.snippet.hash,
      completed,
      submittedWithMistakes: !completed,
      mistakesLeft,
      fadeLevel: this.config.fadeLevel,
      mistakeMode: this.config.behavior.mistakeMode,
      editorPresetId: this.config.editorPresetId,
      usedPrefill: this.config.usePrefill && this.config.snippet.prefill !== "",
      metrics: completed
        ? this.metrics.snapshot()
        : this.metrics.snapshot(
            this.charsTypedEffective(this.prev.evaluation.progressIndex),
          ),
      startedAt: this.startedAt ?? Date.now(),
      finishedAt: Date.now(),
      fadeSeed: this.config.fadeSeed,
    };
    this.editor.updateOptions({ readOnly: true });
    this.container.classList.add("mmt-done");
    this.emit();
    for (const fn of this.completionListeners) fn(this.result);
  }

  private emit(): void {
    if (this.listeners.size === 0) return;
    const state = this.liveState;
    for (const fn of this.listeners) fn(state);
  }

  private recordLatency(t0: number): void {
    this.latency.push(performance.now() - t0);
    if (this.latency.length > 5000) this.latency.shift();
  }
}
