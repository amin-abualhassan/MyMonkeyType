/**
 * Schema migrations for stored records. Each record carries `v`; a migration
 * upgrades version n to n+1. Add a step here (and a test) whenever a stored
 * shape changes; never edit old data in place by hand.
 */
import {
  ATTEMPT_VERSION,
  attemptSchema,
  defaultUser,
  USER_VERSION,
  userSchema,
  type AttemptRecord,
  type UserState,
} from "./schema.ts";

type Raw = Record<string, unknown>;
type Step = (r: Raw) => Raw;

/** ATTEMPT_STEPS[n] upgrades an attempt from version n to n+1. */
const ATTEMPT_STEPS: Record<number, Step> = {
  // 0 -> 1: records written before versioning had no `v` and no sessionId
  0: (r) => ({ ...r, v: 1, sessionId: r["sessionId"] ?? null }),
};

/** USER_STEPS[n] upgrades user.json from version n to n+1. */
const USER_STEPS: Record<number, Step> = {
  0: (r) => ({ ...defaultUser(), ...r, v: 1 }),
};

function upgrade(raw: unknown, target: number, steps: Record<number, Step>): Raw {
  if (!raw || typeof raw !== "object") throw new Error("record is not an object");
  let r = raw as Raw;
  let v = typeof r["v"] === "number" ? r["v"] : 0;
  if (v > target) throw new Error(`record version ${v} is newer than this app (${target})`);
  while (v < target) {
    const step = steps[v];
    if (!step) throw new Error(`no migration from version ${v}`);
    r = step(r);
    v++;
  }
  return r;
}

export function migrateAttempt(raw: unknown): AttemptRecord {
  return attemptSchema.parse(upgrade(raw, ATTEMPT_VERSION, ATTEMPT_STEPS));
}

export function migrateUser(raw: unknown): UserState {
  return userSchema.parse(upgrade(raw, USER_VERSION, USER_STEPS));
}
