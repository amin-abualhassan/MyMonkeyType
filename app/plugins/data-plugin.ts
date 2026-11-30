import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";
import { API_PATHS } from "../src/data/api-paths.ts";
import { DataStore } from "./data-store.ts";
import { MissesStore } from "./misses-store.ts";
import { refuseForeign } from "./request-guard.ts";

export type DataPluginOptions = {
  /** Folder holding history.jsonl, user.json and backups/. */
  dataDir: string;
  /** content/ (Phase 2.5: the misses inbox lives in content/_inbox/) */
  contentDir?: string;
  /** extra fields for /api/health (the grader's workers) */
  health?: () => Record<string, unknown>;
};

/** Marker the start script checks, so it never mistakes another app on 4545 for us. */
export const HEALTH_APP_ID = "mymonkeytype";

const MAX_BODY = 5 * 1024 * 1024;
/** a whole history (tens of thousands of attempts) */
const IMPORT_MAX_BODY = 200 * 1024 * 1024;

function readBody(req: IncomingMessage, max = MAX_BODY): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > max) reject(new Error("body too large"));
      else chunks.push(c);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown);
      } catch {
        reject(new Error("body is not JSON"));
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

type Handler = (
  req: IncomingMessage,
  res: ServerResponse,
) => Promise<void> | void;

function route(handlers: Partial<Record<string, Handler>>): Handler {
  return async (req, res) => {
    const handler = handlers[req.method ?? "GET"];
    if (!handler)
      return send(res, 405, { error: `method ${req.method} not allowed` });
    if (req.method !== "GET" && req.method !== "HEAD") {
      const refused = refuseForeign(req);
      if (refused) return send(res, refused.status, { error: refused.error });
    }
    try {
      await handler(req, res);
    } catch (e) {
      send(res, 400, { error: (e as Error).message });
    }
  };
}

/** Local API under /api/ (dev server only, §8). */
export function dataPlugin(options: DataPluginOptions): Plugin {
  const store = new DataStore(options.dataDir);
  const misses = options.contentDir
    ? new MissesStore(options.contentDir)
    : null;
  return {
    name: "mmt-data",
    configureServer(server) {
      server.middlewares.use(
        API_PATHS.health,
        route({
          GET: (_req, res) =>
            send(res, 200, {
              ok: true,
              app: HEALTH_APP_ID,
              dataDir: options.dataDir,
              ...(options.health ? options.health() : {}),
            }),
        }),
      );
      server.middlewares.use(
        API_PATHS.user,
        route({
          GET: (_req, res) => send(res, 200, store.readUser()),
          PUT: async (req, res) =>
            send(res, 200, store.writeUser(await readBody(req))),
        }),
      );
      server.middlewares.use(
        API_PATHS.attempts,
        route({
          GET: (_req, res) => send(res, 200, store.readAttempts()),
          POST: async (req, res) => {
            const { attempt, duplicate } = store.appendAttempt(
              await readBody(req),
            );
            send(res, duplicate ? 200 : 201, { id: attempt.id, duplicate });
          },
        }),
      );
      server.middlewares.use(
        API_PATHS.questionAttempts,
        route({
          GET: (_req, res) => send(res, 200, store.readQuestionAttempts()),
          POST: async (req, res) => {
            const { attempt, duplicate } = store.appendQuestionAttempt(
              await readBody(req),
            );
            send(res, duplicate ? 200 : 201, { id: attempt.id, duplicate });
          },
        }),
      );
      if (misses) {
        server.middlewares.use(
          API_PATHS.misses,
          route({
            GET: (_req, res) => send(res, 200, { entries: misses.list() }),
            POST: async (req, res) => {
              const body = (await readBody(req)) as {
                text?: unknown;
                context?: unknown;
              };
              send(res, 201, { entry: misses.add(body.text, body.context) });
            },
            DELETE: (req, res) => {
              const id = new URL(req.url ?? "", "http://x").searchParams.get(
                "id",
              );
              send(res, misses.remove(id) ? 200 : 404, { id });
            },
          }),
        );
      }
      server.middlewares.use(
        API_PATHS.dataImport,
        route({
          POST: async (req, res) => {
            const body = (await readBody(req, IMPORT_MAX_BODY)) as {
              mode?: unknown;
              user?: unknown;
              attempts?: unknown;
              questionAttempts?: unknown;
            };
            if (body.mode !== "merge" && body.mode !== "replace")
              throw new Error("mode must be merge or replace");
            if (!Array.isArray(body.attempts))
              throw new Error("attempts must be a list");
            send(
              res,
              200,
              store.importData(
                body.mode,
                body.user,
                body.attempts,
                Array.isArray(body.questionAttempts)
                  ? body.questionAttempts
                  : [],
              ),
            );
          },
        }),
      );
    },
  };
}
