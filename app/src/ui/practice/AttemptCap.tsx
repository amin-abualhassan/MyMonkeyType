/**
 * P2-6 Interview mode's time cap: counts down from the moment the problem
 * is shown (reading time counts, as in a real interview), visibly from the
 * start, and ends the attempt as it is when the time is up. The pause menu
 * stops the clock. Writes its own text (no React render per tick); mount it
 * once per attempt (keyed by the attempt).
 */
import { useEffect, useRef } from "react";
import { useUi } from "../app-state.ts";
import { activeSession } from "./active-session.ts";

const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function AttemptCap({
  seconds,
  onTimeUp,
}: {
  seconds: number;
  /** solve from blank (S5): what happens at zero (default: the typing session ends) */
  onTimeUp?: () => void;
}) {
  const el = useRef<HTMLSpanElement>(null);
  const up = useRef(onTimeUp);
  useEffect(() => {
    up.current = onTimeUp;
  });
  useEffect(() => {
    // the problem is on screen from now
    const shown = performance.now();
    let pausedMs = 0;
    let pausedAt: number | null = null;
    let over = false;
    // the clock stops the moment the pause menu opens, and goes on when it closes
    const onPause = (paused: boolean) => {
      const now = performance.now();
      if (paused && pausedAt === null) pausedAt = now;
      if (!paused && pausedAt !== null) {
        pausedMs += now - pausedAt;
        pausedAt = null;
      }
    };
    onPause(useUi.getState().paused);
    const unsub = useUi.subscribe((st, prev) => {
      if (st.paused !== prev.paused) onPause(st.paused);
    });
    const tick = () => {
      const now = performance.now();
      const used = (pausedAt ?? now) - shown - pausedMs;
      const left = Math.max(0, seconds - used / 1000);
      if (el.current) el.current.textContent = clock(Math.ceil(left));
      if (left <= 0 && !over) {
        over = true;
        if (up.current) up.current();
        else activeSession()?.timeUp();
      }
    };
    tick();
    const t = setInterval(tick, 250);
    return () => {
      clearInterval(t);
      unsub();
    };
  }, [seconds]);
  return (
    <p className="mb-2 font-code text-xs text-sub">
      time cap{" "}
      <span ref={el} data-testid="attempt-cap" className="text-main">
        {clock(seconds)}
      </span>
    </p>
  );
}
