/**
 * `content/_inbox/misses.md` on disk (Phase 2.5, D5): read, append, delete.
 * The content folder is the server's (MMT_CONTENT_DIR in tests), so the
 * E2E suite writes to its scratch copy, never to the repo's content/.
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  appendMiss,
  cleanText,
  MISSES_FILE,
  newMiss,
  parseMisses,
  removeMiss,
  type MissEntry,
} from "../src/data/misses.ts";
import { atomicWrite } from "./data-store.ts";

const MAX_TEXT = 500;

export class MissesStore {
  readonly file: string;

  constructor(contentDir: string) {
    this.file = path.join(contentDir, ...MISSES_FILE.split("/"));
  }

  private read(): string {
    return existsSync(this.file) ? readFileSync(this.file, "utf8") : "";
  }

  list(): MissEntry[] {
    return parseMisses(this.read());
  }

  add(text: unknown, context: unknown, now = Date.now()): MissEntry {
    if (typeof text !== "string" || cleanText(text) === "")
      throw new Error("a miss needs some text");
    const t = cleanText(text).slice(0, MAX_TEXT);
    const ctx = typeof context === "string" ? context.trim() : "";
    const current = this.read();
    const entry = newMiss(t, ctx, now, parseMisses(current));
    mkdirSync(path.dirname(this.file), { recursive: true });
    atomicWrite(this.file, appendMiss(current, entry));
    return entry;
  }

  remove(id: unknown): boolean {
    if (typeof id !== "string" || id === "") throw new Error("no id");
    const current = this.read();
    if (!parseMisses(current).some((e) => e.id === id)) return false;
    atomicWrite(this.file, removeMiss(current, id));
    return true;
  }
}
