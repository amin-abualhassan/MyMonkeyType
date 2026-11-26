import { useEffect, useRef } from "react";
import type { LiveState } from "../../editor/session.ts";
import { fmt } from "../../practice/record.ts";
import { watchActiveSession } from "./active-session.ts";

/** At most this often (§6.5: live stats update ~10 times a second). */
export const LIVE_STATS_MS = 100;

const FIELDS = ["time", "cpm", "acc", "progress"] as const;
type Field = (typeof FIELDS)[number];

function text(field: Field, s: LiveState, compact: boolean): string {
  switch (field) {
    case "time":
      return fmt.time(s.elapsedMs);
    case "cpm":
      return `${fmt.cpm(s.cpm)} cpm`;
    case "acc":
      return `${fmt.pct(s.accuracy)} acc`;
    case "progress":
      return compact ? `${fmt.pct(s.progress)} done` : fmt.pct(s.progress);
  }
}

/**
 * Live timer, CPM, accuracy and progress. React renders this once per
 * attempt; while you type it reads the session every 100 ms (in an animation
 * frame) and writes the numbers straight into fixed-width spans, so typing
 * never re-renders React and the row never shifts.
 */
export function LiveStats({ variant }: { variant: "monkeytype" | "vscode" }) {
  const box = useRef<HTMLSpanElement>(null);
  const spans = useRef<Partial<Record<Field, HTMLSpanElement | null>>>({});
  const compact = variant === "vscode";

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    let frame = 0;
    const shown: Partial<Record<Field, string>> = {};
    const stop = () => {
      if (timer) clearInterval(timer);
      cancelAnimationFrame(frame);
      timer = null;
    };
    const unwatch = watchActiveSession((session) => {
      stop();
      if (!session) return;
      const paint = () => {
        const s = session.liveState;
        const el = box.current;
        if (!el) return;
        const on = s.status !== "ready";
        el.style.opacity = on ? "1" : "0";
        el.dataset["status"] = s.status;
        if (!on) return;
        for (const f of FIELDS) {
          const t = text(f, s, compact);
          const span = spans.current[f];
          if (span && shown[f] !== t) {
            span.textContent = t;
            shown[f] = t;
          }
        }
      };
      paint();
      timer = setInterval(() => {
        frame = requestAnimationFrame(paint);
      }, LIVE_STATS_MS);
    });
    return () => {
      unwatch();
      stop();
    };
  }, [compact]);

  // fixed widths (in characters of the monospace font): numbers never move the row
  const width: Record<Field, string> = compact
    ? { time: "7ch", cpm: "8ch", acc: "8ch", progress: "9ch" }
    : { time: "7ch", cpm: "8ch", acc: "8ch", progress: "4ch" };
  return (
    <span
      ref={box}
      data-testid="live-stats"
      className={`flex transition-opacity duration-150 ${compact ? "ml-auto gap-4" : "gap-6"}`}
      style={{ opacity: 0 }}
    >
      {FIELDS.map((f) => (
        <span
          key={f}
          ref={(el) => {
            spans.current[f] = el;
          }}
          data-testid={f === "time" ? "live-time" : `live-${f}`}
          className="inline-block whitespace-pre tabular-nums"
          style={{ width: width[f] }}
        />
      ))}
    </span>
  );
}
