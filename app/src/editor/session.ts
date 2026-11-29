/**
 * One attempt at one snippet: the Monaco editor you type in, the ghost layer,
 * and the engine deciding after every change whether you're on track.
 *
 * The document is a locked-range layout (P2-1.1): read-only text with
 * editable gaps. Phase 1's prefill is one locked range before one gap; chunks
 * lock everything outside some lines; cloze locks everything but the blanks.
 * Edits that touch locked text are reverted and never counted.
 *
 * Strict mode reverts an off-track edit with the inverse edit (no undo stop,
 * so it nets out inside the same undo group). Free mode keeps it and
 * underlines the wrong range. Errors are counted when made.
 */
import {
  adaptQuotes,
  gapQuoteSwaps,
  pickAlternative,
  type QuoteSwap,
} from "../engine/alternatives.ts";
import type { Cursor, Evaluation } from "../engine/evaluate.ts";
import type { FadeLevel } from "../engine/fade.ts";
import {
  fadeMask,
  hiddenShare,
  type ColRanges,
  type FadeStyle,
} from "../engine/fade-styles.ts";
import { gapTypedCols, layoutRuns } from "../engine/ghost.ts";
import {
  nextTokenRange,
  restOfLineRange,
  type TargetRange,
} from "../engine/hints.ts";
import {
  atLineStart,
  combineGaps,
  docErrors,
  effectiveGapChars,
  evaluateGapIn,
  gapAt,
  gapContext,
  gapCursor,
  gapTarget,
  initialDoc,
  mapRanges,
  prefillLayout,
  recordedPos,
  type DocRange,
  type GapState,
  type LayoutEvaluation,
  type LockedLayout,
  type TextChange,
} from "../engine/locked.ts";
import { MetricsRecorder, type AttemptMetrics } from "../engine/metrics.ts";
import { indentOf, lineStarts } from "../engine/text.ts";
import { lexPython, type ApiVocab } from "../engine/tokens.ts";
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
// after monaco-setup: these rules tie with Monaco's on specificity, so they
// must be injected after Monaco's CSS
import "./editor.css";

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
  /** P2-1.1: locked ranges; absent = Phase 1 (the prefill, if shown, locked before the target) */
  layout?: LockedLayout;
  /** P2-1.3: fade style (default "lines", Phase 1's levels) */
  fadeStyle?: FadeStyle;
  /** blocks style: which block is hidden */
  blockIndex?: number;
  /** stdlib vocabulary for token classification (fade styles) */
  api?: ApiVocab;
  /** P2-3: the gaps are cloze blanks, drawn as placeholders */
  cloze?: { showLength: boolean };
  /** D2.4: other accepted answers (the snippet's alternatives; whole-snippet layouts only) */
  alternatives?: readonly string[];
  /** D2.4: a string literal may be typed with either quote style */
  quoteSwap?: boolean;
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

/** Per gap (cloze blank, chunk): what happened in it. */
export type GapResult = {
  target: string;
  /** what was in the gap at its first mistake (else the answer) */
  firstTry: string;
  errors: number;
  hints: number;
  /** no mistake and no hint */
  correctFirstTry: boolean;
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
  /** P2-1.3 */
  fadeStyle: FadeStyle;
  /** share of the typed characters the fade hid (0..1) */
  hiddenShare: number;
  /** per gap, when the layout has locked text between or after gaps */
  gaps: GapResult[] | null;
  /** D2.5: ms from the snippet being shown to the first typed character (only while the editor had focus) */
  firstKeyMs: number | null;
  /** D2.5: the longest single stretch away from the window during the attempt (0 = never left) */
  awayMs: number;
  /** D2.5: the whole answer was revealed (Ctrl+') */
  revealed: boolean;
  /** D2.4: which accepted answer was typed (0 = the canonical one) */
  alt: number;
};

type PendingChange = { inserted: string; undoRedo: boolean };

/** One accepted answer's layout and what the session derives from it once. */
type AltView = {
  layout: LockedLayout;
  textLines: string[];
  gapTargets: string[];
  /** per gap: literals that may take either quote (empty when the setting is off) */
  swaps: QuoteSwap[][];
  hiddenCols: ColRanges[];
  share: number;
};

/** The evaluation of a document: the alternative it fits, per gap. */
type Evaluated = {
  alt: number;
  states: GapState[];
  /** each gap's target, quote style adapted to what is typed */
  targets: string[];
};

/** mapRanges over several content events in order (edited gaps united). */
function mapEvents(
  ranges: readonly DocRange[],
  events: readonly (readonly TextChange[])[],
): { ranges: DocRange[]; edited: number[] } | null {
  let out: DocRange[] = ranges.map((r) => ({ ...r }));
  const edited = new Set<number>();
  for (const ev of events) {
    const m = mapRanges(out, ev);
    if (!m) return null;
    out = m.ranges;
    for (const k of m.edited) edited.add(k);
  }
  return { ranges: out, edited: [...edited].sort((x, y) => x - y) };
}

/** closing characters the editor types over (typeOverClosing) */
const CLOSERS = new Set([")", "]", "}", '"', "'"]);
const MODIFIER_KEYS = new Set([
  "Shift",
  "Control",
  "Alt",
  "Meta",
  "CapsLock",
  "AltGraph",
]);

type GapStat = {
  errors: number;
  hints: number;
  /** the gap's text at its first mistake, grown while more is typed wrong (free mode) */
  firstTry: string | null;
  tryOpen: boolean;
};

export class TypingSession {
  readonly editor: monaco.editor.IStandaloneCodeEditor;
  readonly ghost: UnderlayGhost;
  readonly latency: number[] = [];
  /** ms from a gap completing to the caret landing in the next one (smoothness tests) */
  readonly gapJumps: number[] = [];
  /** D2.4: the canonical answer first, then the accepted alternatives */
  private readonly alts: AltView[];
  private readonly model: monaco.editor.ITextModel;
  private readonly overlayHost: HTMLElement;
  /** string literals of each gap's target, per alternative (lexed on first use) */
  private readonly stringSpans = new Map<
    string,
    { start: number; end: number }[]
  >();
  /** more than Phase 1's shape: locked text after a gap, or several gaps */
  private readonly lockedMode: boolean;
  private readonly metrics: MetricsRecorder;
  private readonly overlayDecorations: monaco.editor.IEditorDecorationsCollection;
  private readonly disposables: (() => void)[] = [];
  private readonly listeners = new Set<(s: LiveState) => void>();
  private readonly completionListeners = new Set<(r: AttemptResult) => void>();
  private readonly gapStats: GapStat[];
  private prev: {
    text: string;
    selections: monaco.Selection[];
    ranges: DocRange[];
    states: GapState[];
    layoutEval: LayoutEvaluation;
    /** the accepted answer in use, its gap targets (quotes adapted) and text lines */
    alt: number;
    targets: string[];
    textLines: string[];
  };
  /** the text lines the ghost holds now */
  private ghostLines: string[];
  private effKey = "";
  private effLinesCache: string[] = [];
  /** D2.5: time to the first key, counted only while the editor has focus */
  private focusedMs = 0;
  private focusSince: number | null = null;
  /** the last key down (the first key that types stamps firstKeyMs with it) */
  private lastKeyAt: number | null = null;
  /** window blurred since (review finding: time spent in another window) */
  private awaySince: number | null = null;
  private awayMaxMs = 0;
  private firstKeyMs: number | null = null;
  private revealedAll = false;
  private pending: PendingChange | null = null;
  /** the content events since the last evaluation, each with its own changes */
  private pendingChanges: TextChange[][] = [];
  private reverting = false;
  private moving = false;
  /** hint reveals, in the text of the alternative they were made in */
  private revealed: (TargetRange & { alt: number })[] = [];
  private lastHint: { progress: number; kind: "token" | "line" } | null = null;
  private status: SessionStatus = "ready";
  private result: AttemptResult | null = null;
  private startedAt: number | null = null;
  /** the typed text, kept after dispose (results screen, tests) */
  private finalDoc: string | null = null;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  /** where followCaret last sent the view (a glide may still be under way) */
  private wantedScrollTop = 0;
  /** the gap the caret was last in (the caret is kept inside gaps) */
  private activeGap = 0;
  private zones = new Map<number, { id: string; lines: number }>();
  private atGapEnd: monaco.editor.IContextKey<boolean> | null = null;
  private canGoBack: monaco.editor.IContextKey<boolean> | null = null;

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
    const layout =
      config.layout ??
      prefillLayout(snippet.prefill, snippet.target, showPrefill);
    // D2.4: alternatives share the locked text (the setup) and differ in
    // what is typed; chunk and cloze layouts have none
    const layouts = [layout];
    if (!config.layout) {
      for (const a of config.alternatives ?? [])
        layouts.push(prefillLayout(snippet.prefill, a, showPrefill));
    }
    this.alts = layouts.map((l) => this.makeView(l));
    this.ghostLines = this.alts[0]!.textLines;
    this.lockedMode =
      layout.gaps.length > 1 ||
      (layout.gaps[0] !== undefined && layout.gaps[0].end < layout.text.length);
    this.gapStats = layout.gaps.map(() => ({
      errors: 0,
      hints: 0,
      firstTry: null,
      tryOpen: false,
    }));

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
    container.classList.toggle("mmt-cloze", Boolean(config.cloze));
    container.classList.add("mmt-idle");
    host.append(container);
    this.container = container;
    this.overlayHost = document.createElement("div");
    this.overlayHost.className = "mmt-overlay";
    container.append(this.overlayHost);

    const start = initialDoc(layout);
    this.editor = monaco.editor.create(this.overlayHost, {
      ...overlayOptions(behavior, appearance),
      value: start.doc,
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
    this.ghost.setText(layout.text);

    this.metrics = new MetricsRecorder({
      effectiveChars: effectiveGapChars(layout),
      targetLines: Math.max(
        1,
        ...this.alts.map((v) => v.textLines.length - v.layout.originLine),
      ),
      idleMs: config.idleMs,
      hesitationMs: config.hesitationMs,
    });

    const first = this.model.getPositionAt(start.ranges[0]?.end ?? 0);
    this.editor.setPosition(first);
    forceTokenization(this.model, first.lineNumber);
    const ev = this.evaluateAll(start.doc, start.ranges);
    this.prev = {
      text: start.doc,
      selections: this.editor.getSelections() ?? [],
      ranges: start.ranges,
      states: ev.states,
      layoutEval: combineGaps(
        this.alts[ev.alt]!.layout,
        ev.states,
        this.cursorGapOf(start.ranges),
      ),
      alt: ev.alt,
      targets: ev.targets,
      textLines: this.effLines(ev),
    };

    this.installHandlers();
    this.render();
    if (this.lockedMode) {
      // a chunk deep in a long snippet: show it, with the lines above as context
      this.editor.revealPositionInCenterIfOutsideViewport(first);
    }
    this.editor.focus();
    // D2.5: the clock to the first key runs while the editor has focus
    if (this.editor.hasTextFocus()) this.focusSince = performance.now();
  }

  /** What the session derives once per accepted answer. */
  private makeView(layout: LockedLayout): AltView {
    const gapTargets = layout.gaps.map((_, k) => gapTarget(layout, k));
    const textLines = layout.text.split("\n");
    const hiddenCols = this.computeHidden(layout, textLines, gapTargets);
    return {
      layout,
      textLines,
      gapTargets,
      swaps: this.config.quoteSwap
        ? gapQuoteSwaps(layout)
        : layout.gaps.map(() => []),
      hiddenCols,
      share: this.computeShare(layout, textLines, hiddenCols),
    };
  }

  /** The alternative in use (the canonical answer until the typing says otherwise). */
  get layout(): LockedLayout {
    return this.view.layout;
  }

  private get view(): AltView {
    return this.alts[this.prev?.alt ?? 0]!;
  }

  /** Gap targets of the answer in use, quote style adapted to the typing. */
  private get gapTargets(): readonly string[] {
    return this.prev?.targets ?? this.alts[0]!.gapTargets;
  }

  private get textLines(): readonly string[] {
    return this.prev?.textLines ?? this.alts[0]!.textLines;
  }

  private get hiddenCols(): readonly ColRanges[] {
    return this.view.hiddenCols;
  }

  /** The layout text with the adapted gap targets (same length), as lines. */
  private effLines(ev: Evaluated): string[] {
    const v = this.alts[ev.alt]!;
    if (ev.targets.every((t, k) => t === v.gapTargets[k])) return v.textLines;
    const key = `${ev.alt}\u0001${ev.targets.join("\u0001")}`;
    if (key !== this.effKey) {
      let text = v.layout.text;
      v.layout.gaps.forEach((g, k) => {
        text = text.slice(0, g.start) + ev.targets[k]! + text.slice(g.end);
      });
      this.effKey = key;
      this.effLinesCache = text.split("\n");
    }
    return this.effLinesCache;
  }

  // ---- public API ----------------------------------------------------------

  get liveState(): LiveState {
    const m = this.metrics.snapshot();
    const elapsed = this.result
      ? m.activeMs
      : this.metrics.elapsed(performance.now());
    const total = this.totalGapChars();
    return {
      status: this.status,
      onTrack: this.prev.layoutEval.status !== "off-track",
      progress: total ? this.prev.layoutEval.progress / total : 1,
      elapsedMs: elapsed,
      cpm: elapsed > 0 ? (this.typedEffective() / elapsed) * 60000 : 0,
      accuracy: m.accuracy,
      errors: m.errors.length,
      hints: m.hints.length,
    };
  }

  /** Phase 1: the one gap's evaluation; with locked ranges, the combined one. */
  get evaluation(): Evaluation {
    if (!this.lockedMode) return this.prev.states[0]!.evaluation;
    const le = this.prev.layoutEval;
    const k = Math.max(0, le.cursorGap);
    return {
      status: le.status,
      progressIndex: le.progress,
      errors: this.allErrors(),
      pendingAutoClose: this.prev.states[k]?.evaluation.pendingAutoClose ?? "",
    };
  }

  /** P2-1.1: per-gap state (tests, results). */
  get gapStates(): readonly GapState[] {
    return this.prev.states;
  }

  /** P2-1.1: where each gap sits in the document now. */
  get gapRanges(): readonly DocRange[] {
    return this.prev.ranges;
  }

  get gapTargetTexts(): readonly string[] {
    return this.gapTargets;
  }

  get attempt(): AttemptResult | null {
    return this.result;
  }

  /** Phase 1: the typed text (after the prefill); with locked ranges, the whole document. */
  get docText(): string {
    return this.finalDoc ?? this.docOf(this.model.getValue());
  }

  get targetText(): string {
    return this.lockedMode ? this.textLines.join("\n") : this.gapTargets[0]!;
  }

  /** The unit being typed (a sprint item's own id, not the sprint's). */
  get snippetId(): string {
    return this.config.snippet.id;
  }

  /** D2.4: which accepted answer the typing follows (0 = canonical). */
  get altIndex(): number {
    return this.prev.alt;
  }

  /** D2.5: the whole answer was revealed. */
  get revealedAnswer(): boolean {
    return this.revealedAll;
  }

  subscribe(fn: (s: LiveState) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  onComplete(fn: (r: AttemptResult) => void): () => void {
    this.completionListeners.add(fn);
    return () => this.completionListeners.delete(fn);
  }

  /** Reveal the next token of the current gap; a second press in a row reveals the rest of the line. */
  hint(): void {
    if (this.result) return;
    const k = this.currentGap();
    const g = this.layout.gaps[k];
    if (!g) return;
    const p = this.prev.states[k]!.evaluation.progressIndex;
    const at = g.start + p;
    const again =
      this.lastHint?.progress === at && this.lastHint.kind === "token";
    const kind =
      again || this.config.behavior.hintReveals === "line" ? "line" : "token";
    const target = this.gapTargets[k]!;
    const range =
      kind === "line" ? restOfLineRange(target, p) : nextTokenRange(target, p);
    if (!range) return;
    this.revealed.push({
      alt: this.prev.alt,
      start: g.start + range.start,
      end: g.start + range.end,
    });
    this.lastHint = { progress: at, kind };
    const pos = recordedPos(this.layout, g.start + range.start);
    this.metrics.hint({ line: pos.line, col: pos.col, kind });
    this.gapStats[k]!.hints++;
    this.render();
  }

  /**
   * D2.5 "reveal answer" (Ctrl+'): the whole answer shows. The attempt goes
   * on (you may type it) but is rated Again and never counts as clean.
   */
  reveal(): void {
    if (this.result || this.revealedAll) return;
    this.revealedAll = true;
    this.render();
  }

  /** Free mode Ctrl+Enter: score the attempt as it is. */
  submit(): void {
    // free mode only, and only once something is typed (the Ctrl+Enter key
    // itself already started the clock, so status can't tell)
    if (
      this.result ||
      this.config.behavior.mistakeMode !== "free" ||
      this.prev.ranges.every(
        (r) => this.prev.text.slice(r.start, r.end).trim() === "",
      )
    )
      return;
    // everything after the correct prefix is still wrong or missing
    const remaining = Math.max(
      0,
      this.totalGapChars() - this.prev.layoutEval.progress,
    );
    this.finish(
      false,
      this.prev.layoutEval.status === "complete" ? 0 : remaining,
    );
  }

  /**
   * P2-6 time cap: the attempt ends as it is (not completed), in any mode,
   * even when nothing was typed (the time ran out while reading).
   */
  timeUp(): void {
    if (this.result) return;
    const remaining = Math.max(
      0,
      this.totalGapChars() - this.prev.layoutEval.progress,
    );
    if (this.prev.layoutEval.status === "complete") this.finish(true, 0);
    else this.finish(false, remaining);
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

  /** Fade masks per gap, mapped onto the layout's lines (none for cloze). */
  private computeHidden(
    layout: LockedLayout,
    textLines: readonly string[],
    gapTargets: readonly string[],
  ): ColRanges[] {
    const out: ColRanges[] = textLines.map(() => []);
    if (this.config.cloze) return out;
    const starts = lineStarts(textLines);
    layout.gaps.forEach((g, k) => {
      const mask = fadeMask(gapTargets[k]!, this.config.fadeStyle ?? "lines", {
        level: this.config.fadeLevel,
        seed: this.config.fadeSeed,
        blockIndex: this.config.blockIndex ?? 0,
        ...(this.config.api ? { api: this.config.api } : {}),
      });
      const line0 = layout.text.slice(0, g.start).split("\n").length - 1;
      const base = g.start - starts[line0]!;
      mask.forEach((ranges, j) => {
        const shift = j === 0 ? base : 0;
        for (const [a, b] of ranges)
          out[line0 + j]?.push([a + shift, b + shift]);
      });
    });
    return out;
  }

  private computeShare(
    layout: LockedLayout,
    textLines: readonly string[],
    hiddenCols: readonly ColRanges[],
  ): number {
    if (this.config.cloze) return 0;
    let hidden = 0;
    let total = 0;
    const starts = lineStarts(textLines);
    layout.gaps.forEach((g) => {
      const t = layout.text.slice(g.start, g.end);
      const line0 = layout.text.slice(0, g.start).split("\n").length - 1;
      const base = g.start - starts[line0]!;
      const mask = t
        .split("\n")
        .map((_, j) =>
          (hiddenCols[line0 + j] ?? []).map(
            ([a, b]) =>
              [a - (j === 0 ? base : 0), b - (j === 0 ? base : 0)] as [
                number,
                number,
              ],
          ),
        );
      const chars = t.replace(/\s/g, "").length;
      total += chars;
      hidden += hiddenShare(t, mask) * chars;
    });
    return total === 0 ? 0 : hidden / total;
  }

  private totalGapChars(): number {
    return this.gapTargets.reduce((n, t) => n + t.length, 0);
  }

  /** Effective characters typed correctly so far (CPM). */
  private typedEffective(): number {
    let n = 0;
    this.layout.gaps.forEach((g, k) => {
      const st = this.prev.states[k]!;
      const t = this.gapTargets[k]!;
      const upTo = st.complete ? t.length : st.evaluation.progressIndex;
      const typed = t.slice(0, upTo).split("\n");
      typed.forEach((l, i) => {
        const lineStart = i > 0 || atLineStart(this.layout.text, g.start);
        n += l.length - (lineStart ? indentOf(l) : 0);
      });
      n += typed.length - 1;
    });
    return n;
  }

  /** The document text the way Phase 1 exposed it (typed part only), or all of it. */
  private docOf(text: string): string {
    if (this.lockedMode) return text;
    const r = this.prev?.ranges[0];
    return r ? text.slice(r.start) : text;
  }

  private cursorOffset(): number {
    const pos = this.editor.getPosition() ?? new monaco.Position(1, 1);
    return this.model.getOffsetAt(pos);
  }

  private cursorGapOf(ranges: readonly DocRange[]): number {
    return gapAt(ranges, this.cursorOffset());
  }

  /** The gap hints and key positions refer to: the caret's, else the one it was last in. */
  private currentGap(): number {
    const k = this.prev.layoutEval.cursorGap;
    return k >= 0 ? k : Math.min(this.activeGap, this.layout.gaps.length - 1);
  }

  /** Phase 1: the caret is clamped into the gap; with locked ranges, other gaps count to their end. */
  private caretFor(k: number, ranges: readonly DocRange[]): number {
    const r = ranges[k]!;
    const at = this.cursorOffset();
    if (at >= r.start && at <= r.end) return at;
    if (!this.lockedMode) return at < r.start ? r.start : r.end;
    return r.end;
  }

  /** See processChange: removes an auto-inserted closer the target doesn't want there. */
  private dropUnwantedCloser(
    text: string,
    mapped: { ranges: DocRange[]; edited: number[] },
    inserted: string,
  ): { text: string; mapped: { ranges: DocRange[]; edited: number[] } } | null {
    if (inserted !== "()" && inserted !== "[]" && inserted !== "{}")
      return null;
    const at = this.cursorOffset();
    if (text[at - 1] !== inserted[0] || text[at] !== inserted[1]) return null;
    const k = gapAt(mapped.ranges, at);
    if (k < 0) return null;
    const text2 = text.slice(0, at) + text.slice(at + 1);
    const m2 = mapRanges(mapped.ranges, [{ offset: at, length: 1, text: "" }]);
    if (!m2) return null;
    const res = this.evaluateAll(text2, m2.ranges);
    const without = res.states[k]!.evaluation;
    if (without.status === "off-track") return null;
    // the closer is what the target wants right here: keep it (overtype)
    const target = res.targets[k]!;
    if (target[without.progressIndex] === inserted[1]) return null;
    // drop it when it makes the key wrong, or when the opener sits inside a
    // string literal (there the closer, if any, is typed by hand later; left
    // in place it would be pushed along and end up in the wrong spot)
    const withCloser = this.evaluateAll(text, mapped.ranges).states[k]!
      .evaluation;
    if (
      withCloser.status !== "off-track" &&
      !this.inTargetString(res.alt, k, without.progressIndex - 1)
    )
      return null;
    const sel = this.editor.getSelections();
    this.reverting = true;
    try {
      this.editor.executeEdits(
        "mmt-autoclose",
        [
          {
            range: monaco.Range.fromPositions(
              this.model.getPositionAt(at),
              this.model.getPositionAt(at + 1),
            ),
            text: "",
          },
        ],
        sel ?? undefined,
      );
      if (sel) this.editor.setSelections(sel);
    } finally {
      this.reverting = false;
    }
    return {
      text: text2,
      mapped: { ranges: m2.ranges, edited: mapped.edited },
    };
  }

  /** Is character i of gap k's target (of alternative `alt`) inside a string literal (not its quotes)? */
  private inTargetString(alt: number, k: number, i: number): boolean {
    const key = `${alt}:${k}`;
    let spans = this.stringSpans.get(key);
    if (!spans) {
      spans = lexPython(this.alts[alt]!.gapTargets[k]!).filter(
        (t) => t.kind === "string",
      );
      this.stringSpans.set(key, spans);
    }
    return spans.some((t) => t.start < i && i < t.end - 1);
  }

  /** One alternative's evaluation of the document (quote style adapted per gap). */
  private evaluateAlt(
    a: number,
    text: string,
    ranges: readonly DocRange[],
  ): Evaluated {
    const v = this.alts[a]!;
    const targets = v.gapTargets.map((t, k) => {
      const sw = v.swaps[k]!;
      if (sw.length === 0) return t;
      const r = ranges[k]!;
      return adaptQuotes(t, sw, text.slice(r.start, r.end));
    });
    const states = v.layout.gaps.map((_, k) =>
      evaluateGapIn(
        v.layout,
        k,
        text,
        ranges,
        this.caretFor(k, ranges),
        this.profile,
        targets[k],
      ),
    );
    return { alt: a, states, targets };
  }

  /**
   * D2.4: the document against every accepted answer. The first complete one
   * wins, else the first still on track; when none fits, the one in use stays
   * (mistakes are read against it).
   */
  private evaluateAll(text: string, ranges: readonly DocRange[]): Evaluated {
    if (this.alts.length === 1) return this.evaluateAlt(0, text, ranges);
    const all = this.alts.map((_, a) => this.evaluateAlt(a, text, ranges));
    const pick = pickAlternative(
      all.map((e) => combineGaps(this.alts[e.alt]!.layout, e.states, -1)),
      this.prev?.alt ?? 0,
    );
    return all[pick]!;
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
    const lines = this.textLines.length;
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
        this.pendingChanges.push(
          e.changes.map((c) => ({
            offset: c.rangeOffset,
            length: c.rangeLength,
            text: c.text,
          })),
        );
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
      ed.onDidChangeCursorSelection((e) => {
        if (this.pending || this.reverting || this.result) return;
        const was = this.prev.states.map((st) => st.complete);
        // locked layouts keep the caret in a gap; above a whole snippet only
        // a click is put back (content gate finding: the keys after a click
        // in a tall setup were dropped). Keyboard moves into a prefill stay,
        // and keys typed there are dropped as before (Phase 1, read-only)
        const clamp =
          this.lockedMode ||
          (e.source === "mouse" && this.layout.gaps[0]!.start > 0);
        if (clamp && !this.moving && this.keepCaretInGap()) {
          this.afterCaretMove(was);
          return;
        }
        this.prev.selections = ed.getSelections() ?? [];
        this.reevaluate();
        this.render();
        if (!this.moving) this.afterCaretMove(was);
      }),
    );

    sub(
      ed.onKeyDown((e) => {
        if (MODIFIER_KEYS.has(e.browserEvent.key) || this.result) return;
        this.recordKeyDown(e.browserEvent.key);
        this.typeCloserIntoGap(e);
      }),
    );

    sub(
      ed.onDidBlurEditorText(() => {
        this.metrics.blur(performance.now());
        this.pauseFirstKeyClock();
      }),
    );
    sub(
      ed.onDidFocusEditorText(() => {
        if (this.firstKeyMs === null && this.focusSince === null)
          this.focusSince = performance.now();
      }),
    );
    const onWindowBlur = () => {
      const now = performance.now();
      this.metrics.blur(now);
      this.pauseFirstKeyClock(now);
      if (!this.result) this.awaySince ??= now;
    };
    const onWindowFocus = () => this.endAway(performance.now());
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("focus", onWindowFocus);
    this.disposables.push(() => {
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("focus", onWindowFocus);
    });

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

    if (this.lockedMode && this.layout.gaps.length > 1) {
      // P2-1.1 navigation: Tab at the end of a completed gap jumps to the
      // next one (else Tab indents as usual); Shift+Tab goes back one gap
      this.atGapEnd = ed.createContextKey("mmtAtGapEnd", false);
      this.canGoBack = ed.createContextKey("mmtGapBack", false);
      ed.addCommand(
        monaco.KeyCode.Tab,
        () => this.jumpFrom(this.currentGap(), 1),
        "mmtAtGapEnd",
      );
      ed.addCommand(
        monaco.KeyMod.Shift | monaco.KeyCode.Tab,
        () => this.jumpFrom(this.currentGap(), -1),
        "mmtGapBack",
      );
    }
  }

  /** Every key: hesitation and timing metrics, and the first key starts the attempt. */
  private recordKeyDown(key: string): void {
    const k = this.currentGap();
    const g = this.layout.gaps[k];
    const p = this.prev.states[k]?.evaluation.progressIndex ?? 0;
    const at = recordedPos(this.layout, (g?.start ?? 0) + p);
    const now = performance.now();
    this.metrics.key(now, at.line, at.col);
    this.markActive();
    this.endAway(now);
    this.lastKeyAt = now;
    if (this.status === "ready") {
      this.status = "typing";
      this.startedAt = Date.now();
    }
    if (key === "Backspace") this.metrics.backspace();
  }

  /**
   * D2.5 (review finding): the first key that types stops the clock to the
   * first key; an arrow key, Escape or a shortcut does not.
   */
  private stampFirstKey(fallback: number): void {
    if (this.firstKeyMs !== null) return;
    this.pauseFirstKeyClock(this.lastKeyAt ?? fallback);
    this.firstKeyMs = Math.round(this.focusedMs);
  }

  /** Back in the window: the stretch away counts if it is the longest. */
  private endAway(now: number): void {
    if (this.awaySince === null) return;
    this.awayMaxMs = Math.max(this.awayMaxMs, now - this.awaySince);
    this.awaySince = null;
  }

  /** D2.5: the time to the first key only counts while the editor has focus. */
  private pauseFirstKeyClock(now = performance.now()): void {
    if (this.firstKeyMs !== null || this.focusSince === null) return;
    this.focusedMs += now - this.focusSince;
    this.focusSince = null;
  }

  /**
   * The editor types over any closing bracket or quote (typeOverClosing).
   * At the end of a gap the next character is locked text: typing over it
   * would skip it and lose the key, so the closer goes into the gap instead
   * (content gate finding: a blank "(v, w)" before a locked ")").
   */
  private typeCloserIntoGap(e: monaco.IKeyboardEvent): boolean {
    const key = e.browserEvent.key;
    if (!this.lockedMode || !CLOSERS.has(key)) return false;
    if (e.ctrlKey || e.altKey || e.metaKey) return false;
    const sel = this.editor.getSelection();
    if (!sel || !sel.isEmpty()) return false;
    const at = this.cursorOffset();
    const k = gapAt(this.prev.ranges, at);
    if (k < 0 || this.prev.ranges[k]!.end !== at) return false;
    if (this.model.getValue()[at] !== key) return false;
    e.preventDefault();
    e.stopPropagation();
    const pos = this.model.getPositionAt(at);
    const after = new monaco.Selection(
      pos.lineNumber,
      pos.column + 1,
      pos.lineNumber,
      pos.column + 1,
    );
    this.editor.executeEdits(
      "mmt-type",
      [{ range: monaco.Range.fromPositions(pos, pos), text: key }],
      [after],
    );
    this.editor.setSelection(after);
    return true;
  }

  /** Locked text can't hold the caret: put it back in the gap it was in. */
  private keepCaretInGap(): boolean {
    const sel = this.editor.getSelection();
    if (!sel || !sel.isEmpty()) return false;
    const at = this.cursorOffset();
    const k = gapAt(this.prev.ranges, at);
    if (k >= 0) {
      this.activeGap = k;
      return false;
    }
    const r = this.prev.ranges[this.activeGap] ?? this.prev.ranges[0]!;
    // a click in the setup or prefill above a whole snippet (content gate
    // finding: the keys after it were dropped) goes where typing goes on
    this.moveCaret(this.lockedMode && at < r.start ? r.start : r.end);
    return true;
  }

  private moveCaret(offset: number): void {
    this.moving = true;
    try {
      const pos = this.model.getPositionAt(offset);
      this.editor.setPosition(pos);
      this.editor.revealPosition(pos);
    } finally {
      this.moving = false;
    }
    this.prev.selections = this.editor.getSelections() ?? [];
    this.reevaluate();
    this.render();
  }

  /** The next (dir 1) or previous (dir -1) gap; forward skips completed gaps. */
  private jumpFrom(k: number, dir: 1 | -1): void {
    const n = this.layout.gaps.length;
    let j = -1;
    if (dir === -1) j = k - 1;
    else {
      for (let step = 1; step < n; step++) {
        const c = (k + step) % n;
        if (!this.prev.states[c]!.complete) {
          j = c;
          break;
        }
      }
    }
    if (j < 0 || j >= n) return;
    this.activeGap = j;
    this.moveCaret(this.prev.ranges[j]!.end);
  }

  /**
   * Moving the caret past auto-inserted closers (End, an arrow key, Tab
   * away) can complete a gap with no edit: finish the attempt when that
   * completes the layout, else jump on as typing would (review finding).
   */
  private afterCaretMove(was: readonly boolean[]): void {
    if (this.result) return;
    if (this.prev.layoutEval.status === "complete") {
      this.finish(true, 0);
      return;
    }
    if (!this.lockedMode) return;
    const at = this.cursorOffset();
    const k = this.prev.states.findIndex(
      (st, i) => st.complete && !was[i] && this.prev.ranges[i]!.end === at,
    );
    if (k >= 0) this.jumpFrom(k, 1);
  }

  private reevaluate(): void {
    const ev = this.evaluateAll(this.prev.text, this.prev.ranges);
    this.prev.states = ev.states;
    this.prev.alt = ev.alt;
    this.prev.targets = ev.targets;
    this.prev.textLines = this.effLines(ev);
    this.prev.layoutEval = combineGaps(
      this.layout,
      ev.states,
      this.cursorGapOf(this.prev.ranges),
    );
    if (this.prev.layoutEval.cursorGap >= 0)
      this.activeGap = this.prev.layoutEval.cursorGap;
  }

  private processChange(): void {
    const change = this.pending;
    const changes = this.pendingChanges;
    this.pending = null;
    this.pendingChanges = [];
    if (!change || this.result) return;
    const t0 = performance.now();
    if (!change.undoRedo) this.stampFirstKey(t0);
    // keep tokens up to the cursor so the next Enter applies the indent rules
    forceTokenization(this.model, this.editor.getPosition()?.lineNumber ?? 1);
    let text = this.model.getValue();

    // locked text is read-only; in strict mode so are completed gaps
    // event by event: a second event (an auto-inserted closing quote, say)
    // has offsets in the document the first one left (content gate finding)
    let mapped = mapEvents(this.prev.ranges, changes);
    if (
      !mapped ||
      (this.lockedMode &&
        this.config.behavior.mistakeMode === "strict" &&
        mapped.edited.some((k) => this.prev.states[k]!.complete))
    ) {
      this.revert(text);
      this.recordLatency(t0);
      return;
    }

    // an opener typed right before a closing quote or bracket: the editor
    // auto-closes it there (as VS Code does), and if the target wants no
    // closer, that closer alone would make the right key count as wrong
    // (and strict mode reject it). Drop the closer instead.
    if (!change.undoRedo && change.inserted.length === 2) {
      const fixed = this.dropUnwantedCloser(text, mapped, change.inserted);
      if (fixed) {
        text = fixed.text;
        mapped = fixed.mapped;
      }
    }

    const res = this.evaluateAll(text, mapped.ranges);
    const states = res.states;
    const cursorGap = gapAt(mapped.ranges, this.cursorOffset());
    const k = mapped.edited[0] ?? Math.max(0, cursorGap);
    const before = this.prev.states[k]!.evaluation;
    const ev = states[k]!.evaluation;
    const gapText = () =>
      text.slice(mapped.ranges[k]!.start, mapped.ranges[k]!.end);
    // free mode: the first try is what you typed before you started fixing it
    const stat0 = this.gapStats[k]!;
    if (stat0.tryOpen) {
      if (change.inserted.length > 0 && ev.status === "off-track")
        stat0.firstTry = gapText();
      else stat0.tryOpen = false;
    }

    // free mode: a mistake counts once, when it is made; keys typed while the
    // code is already off track are neither right nor wrong (§4.3)
    const alreadyOff =
      this.config.behavior.mistakeMode === "free" &&
      before.status === "off-track";
    if (change.inserted.length > 0 && !change.undoRedo && alreadyOff) {
      this.config.onKey?.();
    } else if (change.inserted.length > 0 && !change.undoRedo) {
      const correct = ev.status !== "off-track";
      this.metrics.content(correct);
      this.config.onKey?.();
      if (!correct) {
        const p = before.progressIndex;
        const g = this.layout.gaps[k]!;
        const at = recordedPos(this.layout, g.start + p);
        const expected = this.gapTargets[k]![p] ?? "";
        this.metrics.error(performance.now(), {
          line: at.line,
          col: at.col,
          expected: expected === "\n" ? "⏎" : expected,
          typed: change.inserted,
        });
        const stat = this.gapStats[k]!;
        stat.errors++;
        if (stat.firstTry === null) {
          stat.firstTry = gapText();
          stat.tryOpen = this.config.behavior.mistakeMode === "free";
        }
        this.signalError();
        if (this.config.behavior.mistakeMode === "strict") {
          this.revert(text);
          this.emit();
          this.recordLatency(t0);
          return;
        }
      }
    }

    const wasComplete = this.prev.states[k]!.complete;
    this.prev = {
      text,
      selections: this.editor.getSelections() ?? [],
      ranges: mapped.ranges,
      states,
      layoutEval: combineGaps(this.alts[res.alt]!.layout, states, cursorGap),
      alt: res.alt,
      targets: res.targets,
      textLines: this.effLines(res),
    };
    if (cursorGap >= 0) this.activeGap = cursorGap;
    this.render();
    if (this.prev.layoutEval.status === "complete") this.finish(true, 0);
    else if (
      this.lockedMode &&
      states[k]!.complete &&
      !wasComplete &&
      this.cursorOffset() === mapped.ranges[k]!.end
    ) {
      // P2-1.1: a completed gap sends the caret to the next one
      const tj = performance.now();
      this.jumpFrom(k, 1);
      this.gapJumps.push(performance.now() - tj);
    }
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

  /** Free-mode error ranges of every gap, in document lines. */
  private allErrors() {
    return this.prev.states.flatMap((st, k) =>
      docErrors(this.prev.text, this.prev.ranges[k]!, st.evaluation.errors),
    );
  }

  /** Per text line: columns the editor above draws (Phase 1's typed rule, per gap). */
  private typedCols(): number[] {
    const cols = this.textLines.map(() => 0);
    const starts = lineStarts(this.textLines);
    const text = this.prev.text;
    this.layout.gaps.forEach((g, k) => {
      const r = this.prev.ranges[k]!;
      const docLines = text.slice(r.start, r.end).split("\n");
      const cursor: Cursor = gapCursor(
        text,
        r,
        this.caretFor(k, this.prev.ranges),
      );
      const targetLines = this.gapTargets[k]!.split("\n");
      const line0 = this.layout.text.slice(0, g.start).split("\n").length - 1;
      const base = g.start - starts[line0]!;
      gapTypedCols(docLines, cursor, targetLines).forEach((c, j) => {
        cols[line0 + j] = (j === 0 ? base : 0) + c;
      });
    });
    return cols;
  }

  /** Hint reveals in the answer in use; everything typed once the answer is revealed. */
  private revealedRanges(): TargetRange[] {
    if (this.revealedAll) return this.layout.gaps.map((g) => ({ ...g }));
    return this.revealed.filter((r) => r.alt === this.prev.alt);
  }

  private render(): void {
    // D2.4: the ghost follows the answer in use (and the quote style typed)
    if (this.prev.textLines !== this.ghostLines) {
      this.ghost.replaceText(this.prev.textLines.join("\n"));
      this.ghostLines = this.prev.textLines;
    }
    this.ghost.renderRuns(
      layoutRuns({
        textLines: this.textLines,
        gaps: this.layout.gaps,
        typedCols: this.typedCols(),
        hidden: this.hiddenCols,
        revealed: this.revealedRanges(),
        showShape: this.config.showShape,
        blanks: Boolean(this.config.cloze),
      }),
    );

    const decorations: monaco.editor.IModelDeltaDecoration[] = [];
    const text = this.prev.text;
    const k = this.prev.layoutEval.cursorGap;
    const pos = this.editor.getPosition() ?? new monaco.Position(1, 1);
    const cev = k >= 0 ? this.prev.states[k]!.evaluation : null;
    const pendingClose =
      cev !== null && cev.status === "on-track" && cev.pendingAutoClose !== "";
    if (pendingClose) {
      // auto-inserted closers wait invisibly; the ghost shows where they belong
      const end = this.model.getPositionAt(this.prev.ranges[k]!.end);
      decorations.push({
        range: new monaco.Range(
          pos.lineNumber,
          pos.column,
          end.lineNumber,
          end.column,
        ),
        options: { inlineClassName: "mmt-pending" },
      });
    }
    if (this.config.behavior.mistakeMode === "free") {
      for (const e of this.allErrors()) {
        decorations.push({
          range: new monaco.Range(
            e.line + 1,
            e.startCol + 1,
            e.line + 1,
            e.endCol + 1,
          ),
          options: { inlineClassName: "mmt-typed-error" },
        });
      }
    }
    if (this.config.appearance.typedFadeIn && pos.column > 1) {
      // the character just typed fades in (a CSS animation on this one span)
      decorations.push({
        range: new monaco.Range(
          pos.lineNumber,
          pos.column - 1,
          pos.lineNumber,
          pos.column,
        ),
        options: { inlineClassName: "mmt-just-typed" },
      });
    }
    if (this.lockedMode) decorations.push(...this.placeholders(text));
    this.overlayDecorations.set(decorations);
    if (this.lockedMode) {
      this.layoutZones(text);
      this.updateNavigationKeys();
    }
    this.followCaret();
    // a bracket-match box around an invisible pending closer only confuses
    this.container.classList.toggle("mmt-pending-close", pendingClose);
    this.emit();
  }

  /**
   * Locked text after a gap stays where it belongs: the untyped rest of a
   * gap's last line is padded with injected text (a cloze blank's placeholder:
   * underscores sized to the answer, hint reveals in place).
   */
  private placeholders(text: string): monaco.editor.IModelDeltaDecoration[] {
    const out: monaco.editor.IModelDeltaDecoration[] = [];
    const cloze = this.config.cloze;
    this.layout.gaps.forEach((g, k) => {
      const ctx = gapContext(this.layout, k, text, this.prev.ranges);
      if (!ctx.endsMidLine && !cloze) return;
      const r = this.prev.ranges[k]!;
      const docLines = text.slice(r.start, r.end).split("\n");
      const tLines = this.gapTargets[k]!.split("\n");
      if (docLines.length !== tLines.length) return;
      const last = tLines.length - 1;
      const typedLen = docLines[last]!.length;
      const restFrom = typedLen;
      const lineOffset = this.gapTargets[k]!.length - tLines[last]!.length;
      let content = "";
      const revealed = this.revealedRanges();
      for (let c = restFrom; c < tLines[last]!.length; c++) {
        const off = g.start + lineOffset + c;
        const shown = revealed.some((rv) => off >= rv.start && off < rv.end);
        content += shown ? tLines[last]![c]! : cloze ? "_" : " ";
      }
      if (cloze && !cloze.showLength && !this.prev.states[k]!.complete)
        content = content.replace(/_+/g, "…");
      if (content === "") return;
      const at = this.model.getPositionAt(r.end);
      out.push({
        range: new monaco.Range(
          at.lineNumber,
          at.column,
          at.lineNumber,
          at.column,
        ),
        options: {
          after: {
            content,
            inlineClassName: cloze ? "mmt-blank" : "mmt-pad",
          },
          showIfCollapsed: true,
        },
      });
    });
    return out;
  }

  /** Lines a gap still lacks are held open below it (view zones), so locked lines after it stay in place. */
  private layoutZones(text: string): void {
    const want = new Map<number, { after: number; lines: number }>();
    this.layout.gaps.forEach((_, k) => {
      const r = this.prev.ranges[k]!;
      const ctx = gapContext(this.layout, k, text, this.prev.ranges);
      if (!ctx.followedByLocked) return;
      const docLines = text.slice(r.start, r.end).split("\n").length;
      const tLines = this.gapTargets[k]!.split("\n").length;
      const missing = tLines - docLines;
      if (missing > 0) {
        want.set(k, {
          after: this.model.getPositionAt(r.end).lineNumber,
          lines: missing,
        });
      }
    });
    const lineHeight = this.config.appearance.lineHeight;
    const same =
      want.size === this.zones.size &&
      [...want].every(([k, w]) => this.zones.get(k)?.lines === w.lines);
    if (same) return;
    this.editor.changeViewZones((acc) => {
      for (const z of this.zones.values()) acc.removeZone(z.id);
      this.zones.clear();
      for (const [k, w] of want) {
        const id = acc.addZone({
          afterLineNumber: w.after,
          heightInPx: w.lines * lineHeight,
          domNode: document.createElement("div"),
        });
        this.zones.set(k, { id, lines: w.lines });
      }
    });
  }

  private updateNavigationKeys(): void {
    const k = this.prev.layoutEval.cursorGap;
    const r = k >= 0 ? this.prev.ranges[k] : undefined;
    const sel = this.editor.getSelection();
    this.atGapEnd?.set(
      Boolean(
        r &&
        sel?.isEmpty() &&
        this.cursorOffset() === r.end &&
        this.prev.states[k]!.complete,
      ),
    );
    this.canGoBack?.set(this.currentGap() > 0);
  }

  private finish(completed: boolean, mistakesLeft: number): void {
    this.status = completed ? "complete" : "submitted";
    const text = this.prev.text;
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
      // the answer typed counts (D2.4: an alternative has its own length)
      metrics: completed
        ? this.metrics.snapshot(effectiveGapChars(this.layout))
        : this.metrics.snapshot(this.typedEffective()),
      startedAt: this.startedAt ?? Date.now(),
      finishedAt: Date.now(),
      fadeSeed: this.config.fadeSeed,
      fadeStyle: this.config.fadeStyle ?? "lines",
      hiddenShare: this.view.share,
      gaps: this.lockedMode
        ? this.layout.gaps.map((_, k) => {
            const s = this.gapStats[k]!;
            const r = this.prev.ranges[k]!;
            return {
              target: this.gapTargets[k]!,
              firstTry: s.firstTry ?? text.slice(r.start, r.end),
              errors: s.errors,
              hints: s.hints,
              correctFirstTry: s.errors === 0 && s.hints === 0,
            };
          })
        : null,
      firstKeyMs: this.firstKeyMs,
      awayMs: Math.round(this.awayMaxMs),
      revealed: this.revealedAll,
      alt: this.prev.alt,
    };
    this.editor.updateOptions({ readOnly: true });
    this.container.classList.add("mmt-done");
    this.emit();
    const result = this.result;
    for (const fn of this.completionListeners) fn(result);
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
