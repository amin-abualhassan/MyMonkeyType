/**
 * The ghost layer: a read-only Monaco instance with the full target,
 * behind the transparent editor you type in, with identical layout options
 * and synced scrolling. Decorations hide the typed part and faded lines.
 */
import type { LineRuns } from "../engine/ghost.ts";
import { monaco } from "./monaco-setup.ts";
import { underlayOptions, type EditorAppearance } from "./monaco-options.ts";

type Editor = monaco.editor.IStandaloneCodeEditor;

/** Chosen by the M2 spike (docs/ARCHITECTURE.md "Ghost layer"). */
export class UnderlayGhost {
  readonly editor: Editor;
  private readonly host: HTMLElement;
  private readonly disposables: monaco.IDisposable[] = [];
  private lineDecorations: string[][] = [];
  private lineKeys: string[] = [];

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
      // Monaco clamps scrollLeft to the widths of lines rendered so far: once
      // the ghost renders a longer line, apply the overlay scroll again
      this.editor.onDidContentSizeChange(() => this.syncScroll()),
    );
  }

  /** The whole layout text (locked text + gap targets); every line starts hidden. */
  setText(text: string): void {
    this.editor.setValue(text);
    this.editor.getModel()!.setEOL(monaco.editor.EndOfLineSequence.LF);
    this.lineDecorations = [];
    this.lineKeys = [];
  }

  /**
   * A different text mid-attempt (D2.4: another accepted answer, or a quote
   * style the typing chose): old decorations go, every line is drawn again.
   */
  replaceText(text: string): void {
    this.editor.getModel()!.deltaDecorations(this.lineDecorations.flat(), []);
    this.setText(text);
  }

  /** Applies the engine's runs; only lines whose runs changed are touched. */
  renderRuns(lines: readonly LineRuns[]): void {
    const changed: number[] = [];
    const oldIds: string[] = [];
    const fresh: monaco.editor.IModelDeltaDecoration[] = [];
    const counts: number[] = [];
    lines.forEach((l, i) => {
      if (this.lineKeys[i] === l.key) return;
      this.lineKeys[i] = l.key;
      changed.push(i);
      oldIds.push(...(this.lineDecorations[i] ?? []));
      for (const r of l.runs) {
        fresh.push({
          range: new monaco.Range(i + 1, r.from + 1, i + 1, r.to + 1),
          options: { inlineClassName: `mmt-ghost-${r.cls}` },
        });
      }
      counts.push(l.runs.length);
    });
    if (changed.length > 0) {
      const ids = this.editor.getModel()!.deltaDecorations(oldIds, fresh);
      let at = 0;
      changed.forEach((line, k) => {
        this.lineDecorations[line] = ids.slice(at, at + counts[k]!);
        at += counts[k]!;
      });
    }
    this.syncScroll();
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
