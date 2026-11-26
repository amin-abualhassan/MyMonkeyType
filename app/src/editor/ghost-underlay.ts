/**
 * Ghost layer option 1: a read-only Monaco instance with the full target,
 * behind the transparent editor you type in, with identical layout options
 * and synced scrolling. Decorations hide the typed part and faded lines.
 */
import { maskKey, type LineMask } from "../engine/ghost.ts";
import { indentOf } from "../engine/text.ts";
import type { Cursor } from "../engine/evaluate.ts";
import type { GhostLayer } from "./ghost-layer.ts";
import { monaco } from "./monaco-setup.ts";
import { underlayOptions, type EditorAppearance } from "./monaco-options.ts";

type Editor = monaco.editor.IStandaloneCodeEditor;

export class UnderlayGhost implements GhostLayer {
  readonly kind = "underlay" as const;
  readonly editor: Editor;
  private readonly host: HTMLElement;
  private readonly disposables: monaco.IDisposable[] = [];
  private lineDecorations: string[][] = [];
  private lineKeys: string[] = [];
  private targetLines: readonly string[] = [];
  private firstTargetLine = 1;
  private paddingZone: string | null = null;
  private paddingLines = -1;

  constructor(
    container: HTMLElement,
    private readonly overlay: Editor,
    appearance: EditorAppearance,
  ) {
    this.host = document.createElement("div");
    this.host.className = "mmt-ghost-underlay";
    container.prepend(this.host);
    this.editor = monaco.editor.create(this.host, underlayOptions(appearance));
    this.disposables.push(
      overlay.onDidScrollChange((e) => {
        if (e.scrollTopChanged || e.scrollLeftChanged) this.syncScroll();
      }),
      overlay.onDidLayoutChange(() => this.syncScroll()),
    );
  }

  setTarget(
    editorText: string,
    targetLines: readonly string[],
    firstTargetLine: number,
  ): void {
    this.targetLines = targetLines;
    this.firstTargetLine = firstTargetLine;
    this.editor.setValue(editorText);
    this.editor.getModel()!.setEOL(monaco.editor.EndOfLineSequence.LF);
    this.lineDecorations = [];
    this.lineKeys = [];
    // prefill lines: the editor above shows the real text
    if (firstTargetLine > 1) {
      this.editor.createDecorationsCollection([
        {
          range: new monaco.Range(
            1,
            1,
            firstTargetLine - 1,
            Number.MAX_SAFE_INTEGER,
          ),
          options: { inlineClassName: "mmt-ghost-typed" },
        },
      ]);
    }
  }

  private decorationsFor(
    m: LineMask,
    i: number,
  ): monaco.editor.IModelDeltaDecoration[] {
    const line = this.firstTargetLine + i;
    const text = this.targetLines[i] ?? "";
    const out: monaco.editor.IModelDeltaDecoration[] = [];
    const span = (from: number, to: number, cls: string) => {
      if (to > from) {
        out.push({
          range: new monaco.Range(line, from + 1, line, to + 1),
          options: { inlineClassName: cls },
        });
      }
    };
    span(0, m.typedCols, "mmt-ghost-typed");
    if (m.faded) {
      const start = Math.max(m.typedCols, indentOf(text));
      const cls = m.shape ? "mmt-ghost-shape" : "mmt-ghost-hidden";
      let at = start;
      for (const [rs, re] of m.revealed) {
        if (re <= at) continue;
        span(at, Math.max(at, rs), cls);
        span(Math.max(at, rs), re, "mmt-ghost-revealed");
        at = re;
      }
      span(at, text.length, cls);
    } else {
      for (const [rs, re] of m.revealed)
        span(Math.max(rs, m.typedCols), re, "mmt-ghost-revealed");
    }
    return out;
  }

  render(
    mask: readonly LineMask[],
    _cursor: Cursor,
    docLineCount: number,
  ): void {
    // only lines whose mask changed (usually just the cursor line), in one call
    const changed: number[] = [];
    const oldIds: string[] = [];
    const fresh: monaco.editor.IModelDeltaDecoration[] = [];
    const counts: number[] = [];
    mask.forEach((m, i) => {
      const key = maskKey(m);
      if (this.lineKeys[i] === key) return;
      this.lineKeys[i] = key;
      changed.push(i);
      oldIds.push(...(this.lineDecorations[i] ?? []));
      const decs = this.decorationsFor(m, i);
      counts.push(decs.length);
      fresh.push(...decs);
    });
    if (changed.length > 0) {
      const ids = this.editor.getModel()!.deltaDecorations(oldIds, fresh);
      let at = 0;
      changed.forEach((line, k) => {
        this.lineDecorations[line] = ids.slice(at, at + counts[k]!);
        at += counts[k]!;
      });
    }
    this.padOverlay(docLineCount);
    this.syncScroll();
  }

  /**
   * Gives the overlay the same scroll height as the target, with an empty
   * view zone after its last line, so you can scroll to the end of the ghost.
   */
  private padOverlay(docLineCount: number): void {
    const overlayLines = this.firstTargetLine - 1 + docLineCount;
    const missing = Math.max(
      0,
      this.editor.getModel()!.getLineCount() - overlayLines,
    );
    if (missing === this.paddingLines) return;
    this.paddingLines = missing;
    const lineHeight = this.overlay.getOption(
      monaco.editor.EditorOption.lineHeight,
    );
    this.overlay.changeViewZones((acc) => {
      if (this.paddingZone) acc.removeZone(this.paddingZone);
      this.paddingZone = null;
      if (missing > 0) {
        this.paddingZone = acc.addZone({
          afterLineNumber: Number.MAX_SAFE_INTEGER,
          heightInPx: missing * lineHeight,
          domNode: document.createElement("div"),
          suppressMouseDown: true,
        });
      }
    });
  }

  private syncScroll(): void {
    this.editor.setScrollPosition(
      {
        scrollTop: this.overlay.getScrollTop(),
        scrollLeft: this.overlay.getScrollLeft(),
      },
      monaco.editor.ScrollType.Immediate,
    );
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
    this.editor.dispose();
    this.host.remove();
  }
}
