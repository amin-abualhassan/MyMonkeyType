/**
 * Selecting a range of code lines by dragging (P2-2 "Select lines…" and the
 * library's "Practise selection"): press on a line, drag over others, let
 * go. Shift+click extends from the last press.
 */
import { useEffect, useRef, useState, type MouseEvent } from "react";

export type LineRange = { first: number; last: number };

export function useLineSelect(enabled: boolean) {
  const [range, setRange] = useState<LineRange | null>(null);
  const anchor = useRef<number | null>(null);
  const dragging = useRef(false);

  useEffect(() => {
    const up = () => {
      dragging.current = false;
    };
    window.addEventListener("mouseup", up);
    return () => window.removeEventListener("mouseup", up);
  }, []);

  const span = (a: number, b: number): LineRange => ({
    first: Math.min(a, b),
    last: Math.max(a, b),
  });

  /** Props for the element of line i. */
  const lineProps = (i: number) =>
    enabled
      ? {
          "data-line": i,
          "data-selected":
            range && i >= range.first && i <= range.last ? "1" : undefined,
          onMouseDown: (e: MouseEvent) => {
            e.preventDefault();
            if (e.shiftKey && anchor.current !== null) {
              setRange(span(anchor.current, i));
              return;
            }
            anchor.current = i;
            dragging.current = true;
            setRange({ first: i, last: i });
          },
          onMouseEnter: () => {
            if (dragging.current && anchor.current !== null)
              setRange(span(anchor.current, i));
          },
        }
      : {};

  return { range, setRange, lineProps };
}
