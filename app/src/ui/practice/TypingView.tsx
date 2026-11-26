import { useEffect, useEffectEvent, useRef, useState } from "react";
import { devHandle } from "../../dev/handle.ts";
import { activeSession, setActiveSession } from "./active-session.ts";
import {
  TypingSession,
  type AttemptResult,
  type LiveState,
  type SessionConfig,
} from "../../editor/session.ts";

type Props = {
  config: SessionConfig;
  /** changes to this key start a fresh attempt */
  attemptKey: string;
  heightPx: number;
  onLive?: (s: LiveState) => void;
  onComplete?: (r: AttemptResult) => void;
};

/** Hosts one TypingSession (Monaco + ghost) for the lifetime of an attempt. */
export function TypingView({
  config,
  attemptKey,
  heightPx,
  onLive,
  onComplete,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const start = useEffectEvent((el: HTMLElement) =>
    TypingSession.create(el, config),
  );
  const live = useEffectEvent((s: LiveState) => onLive?.(s));
  const complete = useEffectEvent((r: AttemptResult) => onComplete?.(r));

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let session: TypingSession | null = null;
    let cancelled = false;
    const offs: (() => void)[] = [];
    start(el)
      .then((s) => {
        if (cancelled) {
          s.dispose();
          return;
        }
        session = s;
        devHandle.session = s;
        devHandle.sessionCount++;
        devHandle.readyMs = performance.now();
        setActiveSession(s);
        offs.push(s.subscribe((st) => live(st)));
        offs.push(s.onComplete((r) => complete(r)));
        live(s.liveState);
      })
      .catch((e: unknown) => setError(String(e)));
    return () => {
      cancelled = true;
      for (const off of offs) off();
      if (session) {
        if (activeSession() === session) setActiveSession(null);
        // a finished session stays reachable for the results screen and tests
        if (devHandle.session === session && !session.attempt)
          devHandle.session = null;
        session.dispose();
      }
    };
  }, [attemptKey]);

  if (error) return <p className="text-error">editor failed: {error}</p>;
  return (
    <div
      ref={host}
      data-testid="typing-editor"
      className="w-full"
      style={{ height: heightPx }}
    />
  );
}
