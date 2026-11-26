import type { Plugin } from "vite";
import { API_PATHS } from "../src/data/api-paths.ts";

export type DataPluginOptions = {
  /** Folder holding history.jsonl, user.json and backups/. */
  dataDir: string;
};

/** Marker the start script checks, so it never mistakes another app on 4545 for us. */
export const HEALTH_APP_ID = "mymonkeytype";

/**
 * Local API under /api/ (dev server only). M0: health check only; the
 * history and user-state endpoints arrive in M3.
 */
export function dataPlugin(options: DataPluginOptions): Plugin {
  return {
    name: "mmt-data",
    configureServer(server) {
      server.middlewares.use(API_PATHS.health, (_req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.end(
          JSON.stringify({
            ok: true,
            app: HEALTH_APP_ID,
            dataDir: options.dataDir,
          }),
        );
      });
    },
  };
}
