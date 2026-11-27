import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { blockedWordsIn, pathWords } from "../tools/blocked-words.ts";
import { ROUTES } from "../app/src/ui/routes.ts";
import { API_PATHS } from "../app/src/data/api-paths.ts";
import { buildIndex } from "../app/src/content/indexer.ts";

/**
 * Paths allowed to contain a blocked word anyway. Starts empty: adding an
 * entry needs a reason next to it, and a real-Chrome check with an ad blocker.
 */
const ALLOWLIST: string[] = [];

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
/** everything in the repo that can end up in a URL or be served */
const SKIP = new Set([
  "node_modules",
  ".git",
  ".tmp",
  "test-results",
  "playwright-report",
  // .claude/worktrees: gitignored scratch checkouts of this repo (subagents)
  "worktrees",
]);

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name)) return [];
    const full = path.join(dir, entry.name);
    const rel = path.relative(repoRoot, full).split(path.sep).join("/");
    return entry.isDirectory() ? [rel, ...walk(full)] : [rel];
  });
}

describe("blocked-word matcher", () => {
  it.each([
    ["app/src/integrations/ads/index.ts", ["ads"]],
    ["src/adsBanner.tsx", ["ads", "banner"]],
    ["/tracking/pixel.gif", ["tracking", "pixel"]],
    ["sentry-init.js", ["sentry"]],
    ["Analytics.ts", ["analytics"]],
  ])("flags %s", (value, words) => {
    expect(blockedWordsIn(value)).toEqual(words);
  });

  it.each([
    "app/src/theme/extra/trackday.css",
    "loads.ts",
    "address.ts",
    "/api/health",
  ])("allows %s", (value) => {
    expect(blockedWordsIn(value)).toEqual([]);
  });

  it("splits camelCase and punctuation", () => {
    expect(pathWords("ui/CommandPalette.tsx")).toEqual([
      "ui",
      "command",
      "palette",
      "tsx",
    ]);
  });
});

describe("path guard", () => {
  it("no file or folder in the repo contains a blocked word", () => {
    const offenders = walk(repoRoot)
      .filter((p) => !ALLOWLIST.includes(p))
      .map((p) => ({ path: p, words: blockedWordsIn(p) }))
      .filter((o) => o.words.length > 0);
    expect(offenders).toEqual([]);
  });

  it("no snippet id contains a blocked word (ids go into URLs)", () => {
    const ids = buildIndex(path.join(repoRoot, "content")).snippets.map(
      (s) => s.id,
    );
    expect(ids.length).toBeGreaterThan(100);
    expect(ids.filter((id) => blockedWordsIn(id).length > 0)).toEqual([]);
  });

  it("no route or API path contains a blocked word", () => {
    const paths = [...Object.values(ROUTES), ...Object.values(API_PATHS)];
    expect(paths.flatMap((p) => blockedWordsIn(p))).toEqual([]);
  });
});
