import path from "node:path";
import type { Plugin, ViteDevServer } from "vite";
import { buildIndex, clientIndex } from "../src/content/indexer.ts";
import type { ServerContentIndex } from "../src/content/types.ts";

export const VIRTUAL_ID = "virtual:snippets";
const RESOLVED_ID = `\0${VIRTUAL_ID}`;
/** HMR event carrying a fresh ContentIndex (see src/content/store.ts). */
export const CONTENT_EVENT = "mmt:content";

export type ContentPluginOptions = { contentDir: string };

/**
 * Serves the snippet index as `virtual:snippets` and keeps it live: any
 * change under content/ rebuilds the index and pushes it to open pages
 * without a reload. Broken files become "content problems", never crashes.
 */
export function contentPlugin({ contentDir }: ContentPluginOptions): Plugin & {
  /** the server's index (question grading specs included) */
  getIndex: () => ServerContentIndex;
} {
  const dir = path.resolve(contentDir);
  let index: ServerContentIndex = buildIndex(dir);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const isContent = (file: string) => {
    const rel = path.relative(dir, path.resolve(file));
    return (
      !rel.startsWith("..") &&
      !path.isAbsolute(rel) &&
      /\.(py|ya?ml)$/.test(rel)
    );
  };

  const refresh = (server: ViteDevServer) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      index = buildIndex(dir);
      const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
      if (mod) server.moduleGraph.invalidateModule(mod);
      server.ws.send({
        type: "custom",
        event: CONTENT_EVENT,
        data: clientIndex(index),
      });
    }, 60);
  };

  return {
    name: "mmt-content",
    getIndex: () => index,
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined;
      return `export default ${JSON.stringify(clientIndex(index))};`;
    },
    configureServer(server) {
      server.watcher.add(dir);
      for (const event of ["add", "change", "unlink"] as const) {
        server.watcher.on(event, (file) => {
          if (isContent(file)) refresh(server);
        });
      }
    },
  };
}
