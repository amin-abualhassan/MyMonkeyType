/**
 * Ghost layer option 2 (M2 spike prototype): injected text after the cursor
 * on the cursor line, plus a view zone with the remaining target lines.
 * Minimal on purpose: no fade, no pending closers.
 */
import type { LineMask } from "../engine/ghost.ts";
import type { Cursor } from "../engine/evaluate.ts";
import type { GhostLayer } from "./ghost-layer.ts";
import { monaco } from "./monaco-setup.ts";

type Editor = monaco.editor.IStandaloneCodeEditor;

export class InlineGhost implements GhostLayer {
  readonly kind = "inline" as const;
  private targetLines: readonly string[] = [];
  private firstTargetLine = 1;
  private readonly decorations: monaco.editor.IEditorDecorationsCollection;
  private zone: string | null = null;

  constructor(private readonly overlay: Editor) {
    this.decorations = overlay.createDecorationsCollection();
  }

  setTarget(
    _editorText: string,
    targetLines: readonly string[],
    firstTargetLine: number,
  ): void {
    this.targetLines = targetLines;
    this.firstTargetLine = firstTargetLine;
  }

  render(
    mask: readonly LineMask[],
    cursor: Cursor,
    docLineCount: number,
  ): void {
    const line = this.firstTargetLine + cursor.line;
    const rest = (this.targetLines[cursor.line] ?? "").slice(
      mask[cursor.line]?.typedCols ?? 0,
    );
    this.decorations.set(
      rest
        ? [
            {
              range: new monaco.Range(
                line,
                cursor.col + 1,
                line,
                cursor.col + 1,
              ),
              options: {
                after: { content: rest, inlineClassName: "mmt-ghost-inline" },
              },
            },
          ]
        : [],
    );
    const below = this.targetLines.slice(docLineCount);
    const lineHeight = this.overlay.getOption(
      monaco.editor.EditorOption.lineHeight,
    );
    const fontInfo = this.overlay.getOption(
      monaco.editor.EditorOption.fontInfo,
    );
    this.overlay.changeViewZones((acc) => {
      if (this.zone) acc.removeZone(this.zone);
      this.zone = null;
      if (below.length === 0) return;
      const dom = document.createElement("div");
      dom.className = "mmt-ghost-zone";
      dom.style.fontFamily = fontInfo.fontFamily;
      dom.style.fontSize = `${fontInfo.fontSize}px`;
      dom.style.lineHeight = `${lineHeight}px`;
      for (const text of below) {
        const row = document.createElement("div");
        row.className = "mmt-ghost-zone-line";
        row.textContent = text;
        dom.append(row);
      }
      this.zone = acc.addZone({
        afterLineNumber: this.firstTargetLine - 1 + docLineCount,
        heightInPx: below.length * lineHeight,
        domNode: dom,
        suppressMouseDown: true,
      });
    });
  }

  dispose(): void {
    this.decorations.clear();
    this.overlay.changeViewZones((acc) => {
      if (this.zone) acc.removeZone(this.zone);
    });
  }
}
