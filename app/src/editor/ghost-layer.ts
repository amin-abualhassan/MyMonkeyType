import type { LineMask } from "../engine/ghost.ts";
import type { Cursor } from "../engine/evaluate.ts";

/** What the typing session asks of a ghost layer (the M2 spike compares two). */
export interface GhostLayer {
  readonly kind: "underlay" | "inline";
  /**
   * @param editorText prefill lines (if shown) followed by the target
   * @param firstTargetLine 1-based editor line of the first target line
   */
  setTarget(
    editorText: string,
    targetLines: readonly string[],
    firstTargetLine: number,
  ): void;
  /** Called after every change with the engine's mask and the typed-region cursor. */
  render(mask: readonly LineMask[], cursor: Cursor, docLineCount: number): void;
  dispose(): void;
}
