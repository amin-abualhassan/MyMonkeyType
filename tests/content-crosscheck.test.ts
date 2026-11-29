/**
 * The TS parser (app) and the Python validator must agree on every file:
 * same units, same regions, same derived fields, same error lines.
 */
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { listSnippetFiles, loadVocab } from "../app/src/content/indexer.ts";
import { parseSnippetFile } from "../app/src/content/parser.ts";
import { BLANKS_FILES } from "./fixtures/blanks.ts";
import { DRILL_FILES } from "./fixtures/drills.ts";
import { MALFORMED } from "./fixtures/malformed.ts";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const contentDir = path.join(repoRoot, "content");

type Dump = Record<string, { units: unknown[]; errorLines: number[] }>;

function pythonDump(dir: string): Dump {
  const proc = spawnSync(
    "node",
    [
      path.join(repoRoot, "tools/run_python.mjs"),
      path.join(repoRoot, "tools/validate_snippets.py"),
      "--dump",
      "--content-dir",
      dir,
    ],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  if (proc.status !== 0)
    throw new Error(`validator --dump failed: ${proc.stderr}`);
  return JSON.parse(proc.stdout) as Dump;
}

function tsDump(dir: string): Dump {
  const vocab = loadVocab(dir);
  return Object.fromEntries(
    listSnippetFiles(dir).map((rel) => {
      const res = parseSnippetFile(
        readFileSync(path.join(dir, rel), "utf8"),
        rel,
        vocab,
      );
      return [
        rel,
        {
          units: res.units,
          errorLines: [...new Set(res.errors.map((e) => e.line))].sort(
            (a, b) => a - b,
          ),
        },
      ];
    }),
  );
}

const tmpDirs: string[] = [];
afterAll(() => {
  for (const d of tmpDirs) rmSync(d, { recursive: true, force: true });
});

describe("TS parser vs Python validator", () => {
  it("agree on every content file", { timeout: 60_000 }, () => {
    const py = pythonDump(contentDir);
    const ts = tsDump(contentDir);
    expect(Object.keys(py).length).toBeGreaterThan(0);
    expect(Object.keys(py).sort()).toEqual(Object.keys(ts).sort());
    for (const file of Object.keys(ts)) {
      expect(py[file], file).toEqual(ts[file]);
      expect(ts[file]!.errorLines, `${file} parses cleanly`).toEqual([]);
    }
  });

  it("agree on authored cloze blanks", { timeout: 60_000 }, () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "mmt-blanks-"));
    tmpDirs.push(dir);
    copyFileSync(
      path.join(contentDir, "_vocab.yaml"),
      path.join(dir, "_vocab.yaml"),
    );
    for (const [rel, text] of Object.entries(BLANKS_FILES)) {
      mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      writeFileSync(path.join(dir, rel), text);
    }
    const py = pythonDump(dir);
    const ts = tsDump(dir);
    expect(Object.keys(ts).sort()).toEqual(Object.keys(BLANKS_FILES).sort());
    for (const file of Object.keys(ts)) {
      expect(ts[file]!.errorLines, file).toEqual([]);
      expect(py[file], file).toEqual(ts[file]);
    }
  });

  it("agree on drill files (Phase 2.5)", { timeout: 60_000 }, () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "mmt-drills-"));
    tmpDirs.push(dir);
    copyFileSync(
      path.join(contentDir, "_vocab.yaml"),
      path.join(dir, "_vocab.yaml"),
    );
    for (const [rel, text] of Object.entries(DRILL_FILES)) {
      mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      writeFileSync(path.join(dir, rel), text);
    }
    const py = pythonDump(dir);
    const ts = tsDump(dir);
    expect(Object.keys(ts).sort()).toEqual(Object.keys(DRILL_FILES).sort());
    for (const file of Object.keys(ts)) {
      expect(ts[file]!.errorLines, file).toEqual([]);
      expect(ts[file]!.units.length, file).toBeGreaterThan(0);
      expect(py[file], file).toEqual(ts[file]);
    }
  });

  it(
    "agree on the error lines of every malformed fixture",
    { timeout: 60_000 },
    () => {
      const dir = mkdtempSync(path.join(os.tmpdir(), "mmt-malformed-"));
      tmpDirs.push(dir);
      copyFileSync(
        path.join(contentDir, "_vocab.yaml"),
        path.join(dir, "_vocab.yaml"),
      );
      // one sub-folder per case so files never clash
      MALFORMED.forEach((c, i) => {
        const rel = c.file.includes("/")
          ? c.file.replace("/", `/case${i}_`)
          : `case${i}_${c.file}`;
        mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
        writeFileSync(path.join(dir, rel), c.text);
      });
      const py = pythonDump(dir);
      const ts = tsDump(dir);
      expect(Object.keys(py).length).toBe(MALFORMED.length);
      for (const file of Object.keys(ts)) {
        expect(
          ts[file]!.errorLines.length,
          `${file} is rejected`,
        ).toBeGreaterThan(0);
        expect(py[file]!.errorLines, file).toEqual(ts[file]!.errorLines);
        expect(py[file]!.units).toEqual([]);
      }
    },
  );
});
