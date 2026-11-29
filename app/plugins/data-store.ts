/**
 * data/ on disk (§8): history.jsonl (append-only), user.json (atomic
 * rewrite), backups/YYYY-MM-DD/ (one copy per day, newest 14 kept).
 * Node-only; used by data-plugin.ts and unit-tested with temp folders.
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  appendFileSync,
  closeSync,
  openSync,
  readSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { migrateAttempt, migrateUser } from "../src/data/migrations.ts";
import {
  mergeAttempts,
  mergeUser,
  type ImportMode,
} from "../src/data/transfer.ts";
import {
  defaultUser,
  type AttemptRecord,
  type UserState,
} from "../src/data/schema.ts";
import {
  migrateQuestionAttempt,
  type QuestionAttempt,
} from "../src/data/question-schema.ts";

export const KEEP_BACKUPS = 14;
const DAY_DIR = /^\d{4}-\d{2}-\d{2}$/;

/** Write via a temp file and rename, so a crash never leaves half a file. */
export function atomicWrite(file: string, text: string): void {
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, file);
}

function localDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export class DataStore {
  private ids: Set<string> | null = null;
  private questionIds: Set<string> | null = null;

  constructor(
    readonly dir: string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  get historyFile(): string {
    return path.join(this.dir, "history.jsonl");
  }

  get userFile(): string {
    return path.join(this.dir, "user.json");
  }

  /** question track attempts (S3), apart from the typing history */
  get questionHistoryFile(): string {
    return path.join(this.dir, "question-history.jsonl");
  }

  get backupsDir(): string {
    return path.join(this.dir, "backups");
  }

  private ensureDir(): void {
    mkdirSync(this.dir, { recursive: true });
  }

  readUser(): UserState {
    if (!existsSync(this.userFile)) return defaultUser();
    return migrateUser(
      JSON.parse(readFileSync(this.userFile, "utf8")) as unknown,
    );
  }

  writeUser(raw: unknown): UserState {
    const user = migrateUser(raw);
    this.ensureDir();
    this.backupIfDue();
    this.keepUnreadableUser();
    atomicWrite(this.userFile, `${JSON.stringify(user, null, 2)}\n`);
    return user;
  }

  /** Before replacing a user.json that doesn't parse, keep a copy of it. */
  private keepUnreadableUser(): void {
    if (!existsSync(this.userFile)) return;
    try {
      migrateUser(JSON.parse(readFileSync(this.userFile, "utf8")) as unknown);
    } catch {
      mkdirSync(this.backupsDir, { recursive: true });
      const stamp = this.now().toISOString().replace(/[:.]/g, "-");
      copyFileSync(
        this.userFile,
        path.join(this.backupsDir, `unreadable-user-${stamp}.json`),
      );
    }
  }

  private endsWithNewline(file: string): boolean {
    if (!existsSync(file)) return true;
    const size = statSync(file).size;
    if (size === 0) return true;
    const fd = openSync(file, "r");
    try {
      const b = Buffer.alloc(1);
      readSync(fd, b, 0, 1, size - 1);
      return b[0] === 0x0a;
    } finally {
      closeSync(fd);
    }
  }

  /** All attempts, oldest first; unreadable lines are skipped and counted. */
  readAttempts(): { attempts: AttemptRecord[]; skipped: number } {
    if (!existsSync(this.historyFile)) return { attempts: [], skipped: 0 };
    const attempts: AttemptRecord[] = [];
    let skipped = 0;
    for (const line of readFileSync(this.historyFile, "utf8").split("\n")) {
      if (line.trim() === "") continue;
      try {
        attempts.push(migrateAttempt(JSON.parse(line) as unknown));
      } catch {
        skipped++;
      }
    }
    return { attempts, skipped };
  }

  /** All question attempts, oldest first; unreadable lines are skipped and counted. */
  readQuestionAttempts(): { attempts: QuestionAttempt[]; skipped: number } {
    if (!existsSync(this.questionHistoryFile))
      return { attempts: [], skipped: 0 };
    const attempts: QuestionAttempt[] = [];
    let skipped = 0;
    for (const line of readFileSync(this.questionHistoryFile, "utf8").split(
      "\n",
    )) {
      if (line.trim() === "") continue;
      try {
        attempts.push(migrateQuestionAttempt(JSON.parse(line) as unknown));
      } catch {
        skipped++;
      }
    }
    return { attempts, skipped };
  }

  /** Appends one question attempt (an id already stored is skipped). */
  appendQuestionAttempt(raw: unknown): {
    attempt: QuestionAttempt;
    duplicate: boolean;
  } {
    const attempt = migrateQuestionAttempt(raw);
    if (!this.questionIds)
      this.questionIds = new Set(
        this.readQuestionAttempts().attempts.map((a) => a.id),
      );
    if (this.questionIds.has(attempt.id)) return { attempt, duplicate: true };
    this.ensureDir();
    this.backupIfDue();
    const sep = this.endsWithNewline(this.questionHistoryFile) ? "" : "\n";
    appendFileSync(
      this.questionHistoryFile,
      `${sep}${JSON.stringify(attempt)}\n`,
    );
    this.questionIds.add(attempt.id);
    return { attempt, duplicate: false };
  }

  /** Appends one attempt; an id already stored (a re-sent queue entry) is skipped. */
  appendAttempt(raw: unknown): { attempt: AttemptRecord; duplicate: boolean } {
    const attempt = migrateAttempt(raw);
    if (!this.ids)
      this.ids = new Set(this.readAttempts().attempts.map((a) => a.id));
    if (this.ids.has(attempt.id)) return { attempt, duplicate: true };
    this.ensureDir();
    this.backupIfDue();
    // a last line cut short (crash, hand edit) must not swallow this one
    const sep = this.endsWithNewline(this.historyFile) ? "" : "\n";
    appendFileSync(this.historyFile, `${sep}${JSON.stringify(attempt)}\n`);
    this.ids.add(attempt.id);
    return { attempt, duplicate: false };
  }

  /**
   * Import an export (§7.4): merge into what is there, or replace it. The
   * current files are copied to backups/import-<time>/ first (never pruned).
   */
  importData(
    mode: ImportMode,
    rawUser: unknown,
    rawAttempts: readonly unknown[],
    rawQuestionAttempts: readonly unknown[] = [],
  ): { attempts: number; added: number } {
    const user = migrateUser(rawUser);
    const incoming = rawAttempts.map((a) => migrateAttempt(a));
    const incomingQuestions = rawQuestionAttempts.map((a) =>
      migrateQuestionAttempt(a),
    );
    this.ensureDir();
    this.backupBeforeImport();
    const current = this.readAttempts().attempts;
    const next =
      mode === "replace"
        ? mergeAttempts([], incoming)
        : mergeAttempts(current, incoming);
    atomicWrite(
      this.historyFile,
      next
        .map(
          (a) => `${JSON.stringify(a)}
`,
        )
        .join(""),
    );
    this.ids = new Set(next.map((a) => a.id));
    // question track attempts: merged the same way (replace: only when the
    // import carries some, so an older export doesn't wipe them)
    if (incomingQuestions.length || mode === "replace") {
      const curQ =
        mode === "replace" ? [] : this.readQuestionAttempts().attempts;
      const seen = new Set(curQ.map((a) => a.id));
      const nextQ = [
        ...curQ,
        ...incomingQuestions.filter((a) => !seen.has(a.id)),
      ].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
      if (nextQ.length || existsSync(this.questionHistoryFile))
        atomicWrite(
          this.questionHistoryFile,
          nextQ.map((a) => `${JSON.stringify(a)}\n`).join(""),
        );
      this.questionIds = new Set(nextQ.map((a) => a.id));
    }
    const nextUser =
      mode === "replace" ? user : mergeUser(this.readUser(), user);
    atomicWrite(
      this.userFile,
      `${JSON.stringify(nextUser, null, 2)}
`,
    );
    return {
      attempts: next.length,
      added: mode === "replace" ? next.length : next.length - current.length,
    };
  }

  private backupBeforeImport(): void {
    const files = [
      this.historyFile,
      this.userFile,
      this.questionHistoryFile,
    ].filter((f) => existsSync(f));
    if (files.length === 0) return;
    const stamp = this.now().toISOString().replace(/[:.]/g, "-");
    const target = path.join(this.backupsDir, `import-${stamp}`);
    mkdirSync(target, { recursive: true });
    for (const f of files) copyFileSync(f, path.join(target, path.basename(f)));
  }

  /** Before the first write of a day, copy data/ into backups/<day>/; keep the newest 14. */
  backupIfDue(): void {
    const day = localDay(this.now());
    const target = path.join(this.backupsDir, day);
    if (existsSync(target)) return;
    const files = [
      this.historyFile,
      this.userFile,
      this.questionHistoryFile,
    ].filter((f) => existsSync(f));
    if (files.length === 0) return;
    mkdirSync(target, { recursive: true });
    for (const f of files) copyFileSync(f, path.join(target, path.basename(f)));
    const days = readdirSync(this.backupsDir)
      .filter((d) => DAY_DIR.test(d))
      .sort();
    for (const old of days.slice(0, Math.max(0, days.length - KEEP_BACKUPS))) {
      rmSync(path.join(this.backupsDir, old), { recursive: true, force: true });
    }
  }
}
