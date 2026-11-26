import { describe, expect, it } from "vitest";
import { defaultUser, type AttemptRecord } from "./schema.ts";
import {
  makeBundle,
  mergeAttempts,
  mergeUser,
  parseBundle,
} from "./transfer.ts";

const attempt = (id: string, finishedAt: string): AttemptRecord => ({
  v: 1,
  id,
  snippetId: "s",
  contentHash: "h",
  sessionId: null,
  startedAt: finishedAt,
  finishedAt,
  completed: true,
  submittedWithMistakes: false,
  mistakesLeft: 0,
  fadeLevel: 0,
  fadeSeed: 1,
  mistakeMode: "strict",
  editorPresetId: "leetcode",
  usedPrefill: true,
  activeMs: 1000,
  effectiveChars: 10,
  cpm: 100,
  wpm: 20,
  keystrokes: 10,
  contentKeystrokes: 10,
  correctKeystrokes: 10,
  accuracy: 1,
  backspaces: 0,
  pasteAttempts: 0,
  errors: [],
  hesitations: [],
  hints: [],
  timePerLine: [],
});

describe("data transfer", () => {
  it("round-trips a bundle", () => {
    const user = { ...defaultUser(), stars: ["a"] };
    const atts = [attempt("attempt-1", "2026-11-01T10:00:00Z")];
    const parsed = parseBundle(JSON.stringify(makeBundle(user, atts)));
    expect(parsed).toEqual({ user, attempts: atts, skipped: 0 });
  });

  it("refuses files that aren't an export, and skips unreadable attempts", () => {
    expect(() => parseBundle("{")).toThrow("not a JSON file");
    expect(() => parseBundle('{"a":1}')).toThrow("not a MyMonkeyType data export");
    const b = makeBundle(defaultUser(), [attempt("attempt-1", "2026-11-01T10:00:00Z")]);
    const text = JSON.stringify({ ...b, attempts: [...b.attempts, { id: "x" }] });
    expect(parseBundle(text).skipped).toBe(1);
    expect(() =>
      parseBundle(JSON.stringify({ ...b, user: { v: 1 } })),
    ).toThrow("user data is invalid");
  });

  it("merge keeps your settings, unites marks, adds presets you lack", () => {
    const mine = {
      ...defaultUser(),
      stars: ["a"],
      settings: { x: 1 },
      presets: {
        editor: [{ id: "my-a", name: "A" }],
        appearance: [],
        practice: [],
      },
    };
    const theirs = {
      ...defaultUser(),
      stars: ["b", "a"],
      hidden: ["h"],
      settings: { x: 2 },
      presets: {
        editor: [
          { id: "my-a", name: "A other" },
          { id: "my-b", name: "B" },
        ],
        appearance: [],
        practice: [],
      },
    };
    const m = mergeUser(mine, theirs);
    expect(m.stars).toEqual(["a", "b"]);
    expect(m.hidden).toEqual(["h"]);
    expect(m.settings).toEqual({ x: 1 });
    expect(m.presets.editor).toEqual([
      { id: "my-a", name: "A" },
      { id: "my-b", name: "B" },
    ]);
  });

  it("merging history adds only new ids, oldest first", () => {
    const a = attempt("attempt-a", "2026-11-02T10:00:00Z");
    const b = attempt("attempt-b", "2026-11-01T10:00:00Z");
    expect(mergeAttempts([a], [a, b]).map((x) => x.id)).toEqual([
      "attempt-b",
      "attempt-a",
    ]);
  });
});
