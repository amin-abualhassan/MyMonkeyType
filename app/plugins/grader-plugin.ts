/**
 * Question track routes (S1.2, S5), dev server only:
 *
 * - `POST /api/answer {questionId, answer}`: the server looks the question
 *   up in its own content index (grading specs included), runs the grader
 *   and returns the verdict. The client never sends a grading spec.
 * - `POST /api/solve {snippetId, body}`: a solution written from blank, run
 *   against the snippet file's `test_*` functions (and its canonical
 *   problem's, for a re-solve variant), plus its `requires` / `forbids`.
 *   The tests stay on the server.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";
import { API_PATHS } from "../src/data/api-paths.ts";
import type { ServerContentIndex } from "../src/content/types.ts";
import { GraderPool, type GraderVerdict } from "./grader-pool.ts";
import { refuseForeign } from "./request-guard.ts";

export type GraderPluginOptions = {
  contentDir: string;
  getIndex: () => ServerContentIndex;
  /** per-answer time limit (ms; default 3000, env MMT_GRADER_TIMEOUT_MS) */
  timeoutMs?: number;
  /** per-solution limit (ms; default 10000, env MMT_SOLVE_TIMEOUT_MS): a problem's tests take longer */
  solveTimeoutMs?: number;
};

const MAX_BODY = 256 * 1024;
/** S3: the answer recorded with an attempt is capped; so is what is graded */
export const MAX_CODE = 64 * 1024;

function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY) reject(new Error("body too large"));
      else chunks.push(c);
    });
    req.on("end", () => {
      try {
        const v = JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
        if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error();
        resolve(v as Record<string, unknown>);
      } catch {
        reject(new Error("body is not a JSON object"));
      }
    });
    req.on("error", reject);
  });
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

const envMs = (name: string): number | undefined => {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : undefined;
};

export type AnswerResult = GraderVerdict & { questionId: string };

export function graderPlugin(
  opts: GraderPluginOptions,
): Plugin & { pool: GraderPool } {
  const pool = new GraderPool({
    timeoutMs: opts.timeoutMs ?? envMs("MMT_GRADER_TIMEOUT_MS") ?? 3000,
    log: (m) => console.warn(m),
  });
  const solveTimeoutMs =
    opts.solveTimeoutMs ?? envMs("MMT_SOLVE_TIMEOUT_MS") ?? 10_000;

  const question = (id: string) => {
    for (const c of opts.getIndex().concepts ?? []) {
      if (!id.startsWith(`${c.id}.`)) continue;
      const q = c.questions.find((x) => x.id === id);
      if (q) return q;
    }
    return null;
  };

  const answer = async (req: IncomingMessage, res: ServerResponse) => {
    const body = await readJson(req);
    const id = body["questionId"];
    if (typeof id !== "string")
      return send(res, 400, { error: "questionId must be a string" });
    const q = question(id);
    if (!q) return send(res, 404, { error: `unknown question '${id}'` });
    const given = body["answer"];
    if (typeof given === "string" && given.length > MAX_CODE)
      return send(res, 400, { error: "answer too long" });
    const verdict = await pool.run({
      kind: "grade",
      question: q,
      answer: given ?? null,
    });
    send(res, 200, { ...verdict, questionId: id });
  };

  const solve = async (req: IncomingMessage, res: ServerResponse) => {
    const body = await readJson(req);
    const id = body["snippetId"];
    const code = body["body"];
    if (typeof id !== "string" || typeof code !== "string")
      return send(res, 400, { error: "snippetId and body must be strings" });
    if (code.length > MAX_CODE)
      return send(res, 400, { error: "body too long" });
    const index = opts.getIndex();
    const unit = index.snippets.find((s) => s.id === id);
    if (!unit || unit.itemId !== null)
      return send(res, 404, { error: `no single-unit snippet '${id}'` });
    const source = readFileSync(path.join(opts.contentDir, unit.file), "utf8");
    const editor = unit.hasPrefill ? `${unit.prefill}\n${code}` : code;
    let canonical: string | null = null;
    if (unit.drillType === "resolve" && unit.variantOf) {
      const main = index.snippets.find((s) => s.id === unit.variantOf);
      if (main)
        canonical = readFileSync(path.join(opts.contentDir, main.file), "utf8");
    }
    const verdict = await pool.run(
      {
        kind: "solve",
        source,
        editor,
        body: code,
        canonical,
        requires: unit.requires ?? [],
        forbids: unit.forbids ?? [],
      },
      solveTimeoutMs,
    );
    send(res, 200, { ...verdict, snippetId: id });
  };

  const handle =
    (fn: (req: IncomingMessage, res: ServerResponse) => Promise<void>) =>
    async (req: IncomingMessage, res: ServerResponse) => {
      if (req.method !== "POST")
        return send(res, 405, { error: `method ${req.method} not allowed` });
      const refused = refuseForeign(req);
      if (refused) return send(res, refused.status, { error: refused.error });
      try {
        await fn(req, res);
      } catch (e) {
        send(res, 400, { error: (e as Error).message });
      }
    };

  return {
    name: "mmt-grader",
    pool,
    configureServer(server) {
      pool.start();
      server.httpServer?.once("close", () => pool.stop());
      process.once("exit", () => pool.stop());
      server.middlewares.use(API_PATHS.answer, handle(answer));
      server.middlewares.use(API_PATHS.solve, handle(solve));
    },
  };
}
