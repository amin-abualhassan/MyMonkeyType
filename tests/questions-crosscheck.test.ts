/**
 * Question track S2.1 / S9: the TS concept parser (app) and the Python one
 * (validator) agree on every concept file and on every malformed fixture:
 * same normalised concept, same error lines, same messages.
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
import { loadVocab } from "../app/src/content/indexer.ts";
import {
  listConceptFiles,
  parseConceptFile,
} from "../app/src/content/questions.ts";
import { MALFORMED, VALID } from "./fixtures/questions.ts";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const contentDir = path.join(repoRoot, "content");

/** the YAML libraries word their own errors differently: compare "not valid YAML" only */
const yamlless = (m: string) =>
  m.startsWith("not valid YAML") ? "not valid YAML" : m;

type Dump = Record<
  string,
  { concept: unknown; errorLines: number[]; errors: string[] }
>;

function pythonDump(dir: string): Dump {
  const proc = spawnSync(
    "node",
    [
      path.join(repoRoot, "tools/run_python.mjs"),
      path.join(repoRoot, "tools/validate_snippets.py"),
      "--dump-questions",
      "--content-dir",
      dir,
    ],
    { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
  );
  if (proc.status !== 0)
    throw new Error(`validator --dump-questions failed: ${proc.stderr}`);
  const dump = JSON.parse(proc.stdout) as Dump;
  for (const d of Object.values(dump)) d.errors = d.errors.map(yamlless);
  return dump;
}

function tsDump(dir: string): Dump {
  const vocab = loadVocab(dir);
  return Object.fromEntries(
    listConceptFiles(dir).map((rel) => {
      const r = parseConceptFile(
        readFileSync(path.join(dir, rel), "utf8"),
        rel,
        vocab,
      );
      return [
        rel,
        {
          concept: r.concept,
          errorLines: [...new Set(r.errors.map((e) => e.line))].sort(
            (a, b) => a - b,
          ),
          errors: r.errors.map((e) => yamlless(e.message)),
        },
      ];
    }),
  );
}

describe("concept files: TS and Python parsers agree", () => {
  it("on every file under content/questions/", () => {
    const ts = tsDump(contentDir);
    const py = pythonDump(contentDir);
    expect(Object.keys(ts).length).toBeGreaterThan(0);
    expect(Object.keys(py).sort()).toEqual(Object.keys(ts).sort());
    for (const rel of Object.keys(ts)) expect(py[rel], rel).toEqual(ts[rel]);
    // and every real file is valid
    for (const [rel, d] of Object.entries(ts))
      expect(d.errors, rel).toEqual([]);
  }, 120_000);

  const tmp = mkdtempSync(path.join(os.tmpdir(), "mmt-questions-"));
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));

  it("on the valid fixture and every malformed one, each failing for its own reason", () => {
    copyFileSync(
      path.join(contentDir, "_vocab.yaml"),
      path.join(tmp, "_vocab.yaml"),
    );
    const dir = path.join(tmp, "questions", "fx");
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "valid.yaml"), VALID);
    for (const [name, [text]] of Object.entries(MALFORMED))
      writeFileSync(path.join(dir, `${name}.yaml`), text);
    const ts = tsDump(tmp);
    const py = pythonDump(tmp);
    expect(ts["questions/fx/valid.yaml"]!.errors).toEqual([]);
    expect(ts["questions/fx/valid.yaml"]!.concept).not.toBeNull();
    for (const [name, [, message]] of Object.entries(MALFORMED)) {
      const rel = `questions/fx/${name}.yaml`;
      expect(ts[rel]!.concept, name).toBeNull();
      expect(ts[rel]!.errors.join("\n"), name).toContain(message);
    }
    for (const rel of Object.keys(ts)) expect(py[rel], rel).toEqual(ts[rel]);
  }, 120_000);
});
