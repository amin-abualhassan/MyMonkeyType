/**
 * P2-6 Interview mode's time cap: counts down from the first key and ends
 * the attempt as it is when the time is up. Writes its own text (no React
 * render per tick).
 */
import { useEffect, useRef } from "react";
import { activeSession } from "./active-session.ts";

const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function AttemptCap({ seconds }: { seconds: number }) {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const t = setInterval(() => {
      const s = activeSession();
      const since = s?.typingSince ?? null;
      const left =
        since === null
          ? seconds
          : Math.max(0, seconds - (Date.now() - since) / 1000);
      if (el.current) el.current.textContent = clock(Math.ceil(left));
      if (since !== null && left <= 0) s?.timeUp();
    }, 250);
    return () => clearInterval(t);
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
