import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { migrateAttempt, migrateUser } from "../src/data/migrations.ts";
import { defaultUser, type AttemptRecord } from "../src/data/schema.ts";
import { DataStore, KEEP_BACKUPS } from "./data-store.ts";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
function tmp(): string {
  const d = mkdtempSync(path.join(os.tmpdir(), "mmt-data-"));
  dirs.push(d);
  return d;
}

function record(id: string, over: Partial<AttemptRecord> = {}): AttemptRecord {
  return {
    v: 1,
    id,
    snippetId: "algo.x",
    contentHash: "abc",
    sessionId: null,
    startedAt: "2026-11-26T10:00:00.000Z",
    finishedAt: "2026-11-26T10:01:00.000Z",
    completed: true,
    submittedWithMistakes: false,
    mistakesLeft: 0,
    fadeLevel: 0,
    fadeSeed: 3,
    mistakeMode: "strict",
    editorPresetId: "leetcode",
    usedPrefill: true,
    activeMs: 60_000,
    effectiveChars: 300,
    cpm: 300,
    wpm: 60,
    keystrokes: 320,
    contentKeystrokes: 300,
    correctKeystrokes: 297,
    accuracy: 0.99,
    backspaces: 3,
    pasteAttempts: 0,
    errors: [{ line: 1, col: 4, expected: "x", typed: "y", at: 1200 }],
    hesitations: [{ line: 2, col: 0, ms: 2500 }],
    hints: [],
    timePerLine: [1000, 2000],
    ...over,
  };
}

describe("migrations", () => {
  it("upgrades a pre-versioning attempt and validates it", () => {
    const { v: _v, sessionId: _s, ...old } = record("old-record-1");
    expect(migrateAttempt(old)).toEqual(record("old-record-1"));
  });
  it("rejects records from a newer app and broken ones", () => {
    expect(() => migrateAttempt({ ...record("future-1"), v: 99 })).toThrow(
      /newer/,
    );
    expect(() =>
      migrateAttempt({ ...record("broken-1"), cpm: "fast" }),
    ).toThrow();
    expect(() => migrateAttempt("nope")).toThrow();
  });
  it("fills a pre-versioning user.json with defaults", () => {
    expect(migrateUser({ stars: ["a"] })).toEqual({
      ...defaultUser(),
      stars: ["a"],
    });
  });
});

describe("DataStore", () => {
  it("appends attempts as JSON lines and reads them back", () => {
    const store = new DataStore(tmp());
    store.appendAttempt(record("attempt-0001"));
    store.appendAttempt(record("attempt-0002", { cpm: 350 }));
    const lines = readFileSync(store.historyFile, "utf8").trim().split("\n");
    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[1]!)).toMatchObject({
      id: "attempt-0002",
      cpm: 350,
      v: 1,
    });
    expect(store.readAttempts()).toEqual({
      attempts: [record("attempt-0001"), record("attempt-0002", { cpm: 350 })],
      skipped: 0,
    });
  });

  it("skips an attempt id it already stored (a re-sent offline entry)", () => {
    const dir = tmp();
    new DataStore(dir).appendAttempt(record("attempt-dupe"));
    const fresh = new DataStore(dir);
    expect(fresh.appendAttempt(record("attempt-dupe")).duplicate).toBe(true);
    expect(fresh.readAttempts().attempts).toHaveLength(1);
  });

  it("skips unreadable lines instead of failing", () => {
    const store = new DataStore(tmp());
    store.appendAttempt(record("attempt-good"));
    appendFileSync(store.historyFile, "{not json\n\n");
    expect(store.readAttempts()).toMatchObject({ skipped: 1 });
  });

  it("rejects an invalid attempt without writing", () => {
    const store = new DataStore(tmp());
    expect(() => store.appendAttempt({ id: "x" })).toThrow();
    expect(existsSync(store.historyFile)).toBe(false);
  });

  it("writes user.json atomically (no temp files left) and round-trips it", () => {
    const dir = tmp();
    const store = new DataStore(dir);
    expect(store.readUser()).toEqual(defaultUser());
    store.writeUser({ ...defaultUser(), stars: ["algo.x"] });
    store.writeUser({ ...defaultUser(), stars: ["algo.x", "ds.y"] });
    expect(new DataStore(dir).readUser().stars).toEqual(["algo.x", "ds.y"]);
    expect(readdirSync(dir).filter((f) => f.endsWith(".tmp"))).toEqual([]);
  });

  it("backs up data once per day before the first write, keeping the newest 14", () => {
    const dir = tmp();
    let day = new Date(2026, 10, 1, 12);
    const store = new DataStore(dir, () => day);
    store.appendAttempt(record("attempt-day0"));
    // nothing to back up before the very first write
    expect(existsSync(store.backupsDir)).toBe(false);
    for (let i = 1; i <= 20; i++) {
      day = new Date(2026, 10, 1 + i, 12);
      store.appendAttempt(record(`attempt-day${i}`));
      store.appendAttempt(record(`attempt-day${i}-b`));
    }
    const backups = readdirSync(store.backupsDir).sort();
    expect(backups).toHaveLength(KEEP_BACKUPS);
    expect(backups.at(-1)).toBe("2026-11-21");
    // the backup holds the state before that day's first write
    const lastBackup = readFileSync(
      path.join(store.backupsDir, "2026-11-21", "history.jsonl"),
      "utf8",
    );
    expect(lastBackup.trim().split("\n")).toHaveLength(1 + 19 * 2);
  });

  it("ignores foreign folders in backups/", () => {
    const dir = tmp();
    mkdirSync(path.join(dir, "backups", "keep-me"), { recursive: true });
    writeFileSync(path.join(dir, "user.json"), JSON.stringify(defaultUser()));
    new DataStore(dir).writeUser(defaultUser());
    expect(readdirSync(path.join(dir, "backups"))).toContain("keep-me");
  });
});

describe("import (§7.4)", () => {
  const at = new Date("2026-11-26T12:00:00Z");

  it("merges: new attempts added once, marks united, settings kept", () => {
    const dir = tmp();
    const store = new DataStore(dir, () => at);
    store.appendAttempt(record("attempt-mine"));
    store.writeUser({ ...defaultUser(), stars: ["a"], settings: { x: 1 } });
    const out = store.importData(
      "merge",
      { ...defaultUser(), stars: ["b"], settings: { x: 2 } },
      [record("attempt-mine"), record("attempt-theirs")],
    );
    expect(out).toEqual({ attempts: 2, added: 1 });
    expect(
      store
        .readAttempts()
        .attempts.map((a) => a.id)
        .sort(),
    ).toEqual(["attempt-mine", "attempt-theirs"]);
    expect(store.readUser().stars).toEqual(["a", "b"]);
    expect(store.readUser().settings).toEqual({ x: 1 });
    // the id set knows the imported attempts: re-sending one is a duplicate
    expect(store.appendAttempt(record("attempt-theirs")).duplicate).toBe(true);
  });

  it("replaces everything, after a backup of what was there", () => {
    const dir = tmp();
    const store = new DataStore(dir, () => at);
    store.appendAttempt(record("attempt-old"));
    const out = store.importData("replace", defaultUser(), [
      record("attempt-new"),
    ]);
    expect(out).toEqual({ attempts: 1, added: 1 });
    expect(store.readAttempts().attempts.map((a) => a.id)).toEqual([
      "attempt-new",
    ]);
    const backup = readdirSync(store.backupsDir).find((d) =>
      d.startsWith("import-"),
    )!;
    expect(
      readFileSync(
        path.join(store.backupsDir, backup, "history.jsonl"),
        "utf8",
      ),
    ).toContain("attempt-old");
  });

  it("rejects invalid records before writing anything", () => {
    const dir = tmp();
    const store = new DataStore(dir, () => at);
    store.appendAttempt(record("attempt-keep"));
    expect(() =>
      store.importData("replace", defaultUser(), [{ id: "broken" }]),
    ).toThrow();
    expect(store.readAttempts().attempts.map((a) => a.id)).toEqual([
      "attempt-keep",
    ]);
  });
});

describe("damaged files (review findings)", () => {
  it("an attempt appended after a cut-off last line is not lost", () => {
    const dir = tmp();
    const store = new DataStore(dir);
    store.appendAttempt(record("attempt-a"));
    // a crash mid-write leaves half a line and no final newline
    appendFileSync(store.historyFile, '{"v":1,"id":"half');
    store.appendAttempt(record("attempt-b"));
    const { attempts, skipped } = new DataStore(dir).readAttempts();
    expect(attempts.map((a) => a.id)).toEqual(["attempt-a", "attempt-b"]);
    expect(skipped).toBe(1);
  });

  it("a user.json that doesn't parse is copied aside before it is replaced", () => {
    const dir = tmp();
    const store = new DataStore(dir, () => new Date("2026-11-26T12:00:00Z"));
    writeFileSync(path.join(dir, "user.json"), '{"v": 1, "stars": [,]}');
    expect(() => store.readUser()).toThrow();
    store.writeUser(defaultUser());
    const kept = readdirSync(store.backupsDir).filter((f) =>
      f.startsWith("unreadable-user-"),
    );
    expect(kept).toHaveLength(1);
    expect(
      readFileSync(path.join(store.backupsDir, kept[0]!), "utf8"),
    ).toContain("[,]");
  });
});

describe("question attempts (question track S3)", () => {
  const qa = (id: string, at = "2026-11-29T10:00:00.000Z") => ({
    v: 1,
    track: "question",
    id,
    kind: "answer",
    conceptId: "py.heapq.max-heap",
    questionId: "py.heapq.max-heap.c1",
    type: "choice",
    startedAt: at,
    finishedAt: at,
    firstInputMs: 900,
    submitMs: 2400,
    answer: [2],
    ok: false,
    verdict: "wrong-answer",
    reason: "Looks at the stored negatives.",
    hints: 0,
    revealed: false,
    matchedStandard: null,
    wrongOptions: [2],
    phase: "review",
    sessionId: null,
  });

  it("are appended to their own file, a repeated id skipped, the typing history untouched", () => {
    const store = new DataStore(tmp());
    expect(store.appendQuestionAttempt(qa("q-attempt-1")).duplicate).toBe(
      false,
    );
    expect(store.appendQuestionAttempt(qa("q-attempt-1")).duplicate).toBe(true);
    expect(store.appendQuestionAttempt(qa("q-attempt-2")).duplicate).toBe(
      false,
    );
    expect(store.readQuestionAttempts().attempts.map((a) => a.id)).toEqual([
      "q-attempt-1",
      "q-attempt-2",
    ]);
    expect(existsSync(store.historyFile)).toBe(false);
    expect(() =>
      store.appendQuestionAttempt({ ...qa("q-attempt-3"), track: "typing" }),
    ).toThrow();
  });

  it("are backed up with the rest, and merged or replaced by an import", () => {
    const dir = tmp();
    const store = new DataStore(dir, () => new Date("2026-11-29T12:00:00"));
    store.appendAttempt(record("attempt-1"));
    store.appendQuestionAttempt(qa("q-attempt-1"));
    const later = new DataStore(dir, () => new Date("2026-11-30T12:00:00"));
    later.appendQuestionAttempt(qa("q-attempt-2", "2026-11-30T10:00:00.000Z"));
    expect(readdirSync(path.join(dir, "backups", "2026-11-30")).sort()).toEqual(
      ["history.jsonl", "question-history.jsonl"],
    );
    later.importData(
      "merge",
      defaultUser(),
      [],
      [qa("q-attempt-3", "2026-11-28T10:00:00.000Z"), qa("q-attempt-1")],
    );
    expect(later.readQuestionAttempts().attempts.map((a) => a.id)).toEqual([
      "q-attempt-3",
      "q-attempt-1",
      "q-attempt-2",
    ]);
    // an older export without question attempts leaves them alone on merge
    later.importData("merge", defaultUser(), [record("attempt-2")]);
    expect(later.readQuestionAttempts().attempts).toHaveLength(3);
    later.importData("replace", defaultUser(), [], [qa("q-attempt-9")]);
    expect(later.readQuestionAttempts().attempts.map((a) => a.id)).toEqual([
      "q-attempt-9",
    ]);
  });
});
