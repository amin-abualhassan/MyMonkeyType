/**
 * Data export and import (§7.4): one JSON bundle with user.json and the
 * whole history. Import either merges (history de-duplicated by attempt id;
 * stars, flags and hidden united; presets you don't have added; your
 * settings kept) or replaces everything (the server backs up first). Pure;
 * shared by the app and the data plugin.
 */
import { migrateAttempt, migrateUser } from "./migrations.ts";
import type { AttemptRecord, UserState } from "./schema.ts";

export const BUNDLE_MARK = "mymonkeytype-data";

export type DataBundle = {
  mymonkeytype: typeof BUNDLE_MARK;
  v: 1;
  exportedAt: string;
  user: UserState;
  attempts: AttemptRecord[];
};

export type ImportMode = "merge" | "replace";

export function makeBundle(
  user: UserState,
  attempts: readonly AttemptRecord[],
  now = new Date(),
): DataBundle {
  return {
    mymonkeytype: BUNDLE_MARK,
    v: 1,
    exportedAt: now.toISOString(),
    user,
    attempts: [...attempts],
  };
}

export type ParsedBundle = {
  user: UserState;
  attempts: AttemptRecord[];
  /** attempts that couldn't be read (skipped) */
  skipped: number;
};

/** Reads an exported bundle; throws with a readable message when it isn't one. */
export function parseBundle(text: string): ParsedBundle {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("not a JSON file");
  }
  const b = raw as Partial<DataBundle> | null;
  if (!b || typeof b !== "object" || b.mymonkeytype !== BUNDLE_MARK) {
    throw new Error("not a MyMonkeyType data export");
  }
  if (!Array.isArray(b.attempts)) throw new Error("the export has no history");
  let user: UserState;
  try {
    user = migrateUser(b.user);
  } catch (e) {
    throw new Error(
      `the export's user data is invalid: ${(e as Error).message}`,
      { cause: e },
    );
  }
  const attempts: AttemptRecord[] = [];
  let skipped = 0;
  for (const a of b.attempts) {
    try {
      attempts.push(migrateAttempt(a));
    } catch {
      skipped++;
    }
  }
  return { user, attempts, skipped };
}

const union = (a: readonly string[], b: readonly string[]) => [
  ...new Set([...a, ...b]),
];

function mergePresets(cur: unknown[], add: unknown[]): unknown[] {
  const ids = new Set(cur.map((p) => (p as { id?: string }).id));
  return [...cur, ...add.filter((p) => !ids.has((p as { id?: string }).id))];
}

/** Merge: your settings and defaults stay; marks are united; presets you lack are added. */
export function mergeUser(current: UserState, incoming: UserState): UserState {
  return {
    ...current,
    stars: union(current.stars, incoming.stars),
    flags: union(current.flags, incoming.flags),
    hidden: union(current.hidden, incoming.hidden),
    presets: {
      editor: mergePresets(current.presets.editor, incoming.presets.editor),
      appearance: mergePresets(
        current.presets.appearance,
        incoming.presets.appearance,
      ),
      practice: mergePresets(
        current.presets.practice,
        incoming.presets.practice,
      ),
    },
  };
}

/** History after a merge: everything you had, plus attempts with new ids, oldest first. */
export function mergeAttempts(
  current: readonly AttemptRecord[],
  incoming: readonly AttemptRecord[],
): AttemptRecord[] {
  const ids = new Set(current.map((a) => a.id));
  const added = incoming.filter((a) => !ids.has(a.id));
  return [...current, ...added].sort((a, b) =>
    a.finishedAt.localeCompare(b.finishedAt),
  );
}
