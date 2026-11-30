/**
 * The grader's worker pool (question track, S1.1): warm Python processes
 * running tools/grader/runner.py, fed JSON lines. Node side only.
 *
 * - Jobs queue and go to the first idle, ready worker.
 * - A job past its time limit is answered "Timed out (infinite loop?)"; its
 *   worker is killed and a new one started, while the other warm worker
 *   serves the next job, so nothing waits behind a stuck answer.
 * - A worker that exits (a crash, `os._exit` in graded code) is started
 *   again; the job it was running is answered with the crash.
 * - `health()` reports the workers for /api/health.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findPython } from "./python-path.ts";

export type GraderVerdict = {
  ok: boolean;
  kind: string;
  reason: string;
  detail?: string;
  stdout?: string;
  stderr?: string;
  expected?: string;
  correctOptions?: number[];
  wrongPicked?: number[];
  whys?: Record<string, string>;
  matchedStandard?: boolean | null;
  blank?: number;
  time?: boolean;
  space?: boolean;
  /** time the worker spent on the job */
  ms?: number;
  [k: string]: unknown;
};

export type PoolOptions = {
  /** interpreter path (default: findPython()) */
  python?: string | null;
  /** worker script (default: tools/grader/runner.py) */
  script?: string;
  workers?: number;
  /** default per-job limit (ms) */
  timeoutMs?: number;
  log?: (msg: string) => void;
};

type Job = {
  id: number;
  payload: unknown;
  timeoutMs: number;
  resolve: (v: GraderVerdict) => void;
  queuedAt: number;
};

/** killing: past its time limit, waiting for its exit (then replaced) */
type WorkerState = "starting" | "idle" | "busy" | "killing" | "dead";

type Worker = {
  n: number;
  proc: ChildProcessWithoutNullStreams;
  state: WorkerState;
  job: Job | null;
  timer: ReturnType<typeof setTimeout> | null;
  buf: string;
  startedAt: number;
  python: string;
};

const here = path.dirname(fileURLToPath(import.meta.url));
export const RUNNER_SCRIPT = path.resolve(here, "../../tools/grader/runner.py");
export const DEFAULT_TIMEOUT_MS = 3000;

const timeoutVerdict = (): GraderVerdict => ({
  ok: false,
  kind: "timeout",
  reason: "Timed out (infinite loop?)",
});

export class GraderPool {
  private workers: Worker[] = [];
  private queue: Job[] = [];
  private nextId = 1;
  private stopped = false;
  private python: string | null;
  private readonly script: string;
  private readonly size: number;
  readonly timeoutMs: number;
  private readonly log: (msg: string) => void;
  /** quick deaths in a row (a worker that dies before its ready line) */
  private quickDeaths = 0;
  private broken: string | null = null;
  readonly counts = {
    jobs: 0,
    timeouts: 0,
    crashes: 0,
    restarts: 0,
    recycled: 0,
  };
  /** job durations seen by callers (ms), newest last, for health */
  private recent: number[] = [];

  constructor(opts: PoolOptions = {}) {
    this.python = opts.python === undefined ? null : opts.python;
    this.script = opts.script ?? RUNNER_SCRIPT;
    this.size = opts.workers ?? 2;
    this.timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.log = opts.log ?? (() => undefined);
  }

  /** Starts the workers (finds Python on first use). */
  start(): this {
    if (this.python === null) this.python = findPython();
    if (this.python === null) {
      this.broken = "Python 3.11+ not found (install it, then restart the app)";
      return this;
    }
    for (let i = 0; i < this.size; i++) this.workers.push(this.spawn(i));
    return this;
  }

  private spawn(n: number): Worker {
    const python = this.python!;
    const proc = spawn(python, ["-I", "-X", "utf8", "-B", this.script], {
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: true,
      env: { ...process.env, PYTHONUTF8: "1", PYTHONDONTWRITEBYTECODE: "1" },
    });
    const w: Worker = {
      n,
      proc,
      state: "starting",
      job: null,
      timer: null,
      buf: "",
      startedAt: Date.now(),
      python,
    };
    proc.stdout.setEncoding("utf8");
    proc.stdout.on("data", (chunk: string) => this.onData(w, chunk));
    proc.stderr.setEncoding("utf8");
    proc.stderr.on("data", (chunk: string) =>
      this.log(`[grader ${n}] ${chunk.trim()}`),
    );
    proc.on("exit", (code) => this.onExit(w, code));
    proc.on("error", (err) => {
      this.log(`[grader ${n}] ${err.message}`);
      this.onExit(w, null);
    });
    proc.stdin.on("error", () => undefined);
    return w;
  }

  private onData(w: Worker, chunk: string): void {
    w.buf += chunk;
    let nl: number;
    while ((nl = w.buf.indexOf("\n")) >= 0) {
      const line = w.buf.slice(0, nl).trim();
      w.buf = w.buf.slice(nl + 1);
      if (!line) continue;
      let msg: {
        ready?: boolean;
        id?: number;
        result?: GraderVerdict;
        recycle?: boolean;
      };
      try {
        msg = JSON.parse(line) as typeof msg;
      } catch {
        this.log(`[grader ${w.n}] unreadable line: ${line.slice(0, 200)}`);
        continue;
      }
      if (msg.ready) {
        if (w.state === "starting") {
          w.state = "idle";
          this.quickDeaths = 0;
          this.pump();
        }
        continue;
      }
      const job = w.job;
      if (!job || msg.id !== job.id || !msg.result) continue;
      // the answer left a thread running: retire this worker (no new job
      // reaches it) and let onExit start a fresh one
      if (msg.recycle) {
        w.state = "killing";
        this.counts.recycled++;
        w.proc.kill();
      }
      this.finish(w, msg.result);
    }
  }

  private finish(w: Worker, result: GraderVerdict): void {
    const job = w.job;
    if (!job) return;
    if (w.timer) clearTimeout(w.timer);
    w.timer = null;
    w.job = null;
    if (w.state === "busy") w.state = "idle";
    this.recent.push(Date.now() - job.queuedAt);
    if (this.recent.length > 200) this.recent.shift();
    job.resolve(result);
    this.pump();
  }

  private onExit(w: Worker, code: number | null): void {
    if (w.state === "dead") return;
    const wasStarting = w.state === "starting";
    w.state = "dead";
    if (w.timer) clearTimeout(w.timer);
    const job = w.job;
    w.job = null;
    if (job) {
      this.counts.crashes++;
      job.resolve({
        ok: false,
        kind: "exception",
        reason: `The code crashed the Python process (exit code ${code ?? "?"}).`,
      });
    }
    if (this.stopped) return;
    if (wasStarting) this.quickDeaths++;
    if (this.quickDeaths >= 6) {
      this.broken =
        "the grader's Python keeps exiting at start (see the server log)";
      for (const j of this.queue.splice(0)) j.resolve(this.unavailable());
      return;
    }
    this.counts.restarts++;
    const i = this.workers.indexOf(w);
    const delay = this.quickDeaths > 1 ? 200 * this.quickDeaths : 0;
    setTimeout(() => {
      if (this.stopped) return;
      const next = this.spawn(w.n);
      if (i >= 0) this.workers[i] = next;
      else this.workers.push(next);
    }, delay);
    this.pump();
  }

  private unavailable(): GraderVerdict {
    return {
      ok: false,
      kind: "invalid",
      reason: `The grader is not available: ${this.broken ?? "not started"}.`,
    };
  }

  private pump(): void {
    while (this.queue.length) {
      const w = this.workers.find((x) => x.state === "idle");
      if (!w) return;
      const job = this.queue.shift()!;
      w.state = "busy";
      w.job = job;
      w.timer = setTimeout(() => this.timeout(w, job), job.timeoutMs);
      w.proc.stdin.write(
        `${JSON.stringify({ id: job.id, job: job.payload })}\n`,
      );
    }
  }

  private timeout(w: Worker, job: Job): void {
    if (w.job !== job) return;
    this.counts.timeouts++;
    w.job = null;
    w.timer = null;
    w.state = "killing";
    job.resolve(timeoutVerdict());
    // the worker is stuck in the answer: replace it (onExit restarts it)
    w.proc.kill();
    this.pump();
  }

  /** Runs one job; always resolves (timeouts and crashes are verdicts). */
  run(payload: unknown, timeoutMs = this.timeoutMs): Promise<GraderVerdict> {
    if (this.broken || this.stopped || this.workers.length === 0)
      return Promise.resolve(this.unavailable());
    this.counts.jobs++;
    return new Promise((resolve) => {
      this.queue.push({
        id: this.nextId++,
        payload,
        timeoutMs,
        resolve,
        queuedAt: Date.now(),
      });
      this.pump();
    });
  }

  /** Resolves once every worker has said it is ready (or after maxMs). */
  async ready(maxMs = 10_000): Promise<boolean> {
    const until = Date.now() + maxMs;
    while (Date.now() < until) {
      if (this.broken) return false;
      if (
        this.workers.length &&
        this.workers.every((w) => w.state === "idle" || w.state === "busy")
      )
        return true;
      await new Promise((r) => setTimeout(r, 20));
    }
    return false;
  }

  health() {
    const sorted = [...this.recent].sort((a, b) => a - b);
    const p95 = sorted.length
      ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]!
      : null;
    return {
      ok: this.broken === null && this.workers.some((w) => w.state !== "dead"),
      python: this.python,
      error: this.broken,
      timeoutMs: this.timeoutMs,
      workers: this.workers.map((w) => ({
        pid: w.proc.pid ?? null,
        state: w.state,
      })),
      ...this.counts,
      p95Ms: p95,
    };
  }

  /** pids of the live workers (tests) */
  pids(): number[] {
    return this.workers
      .filter((w) => w.state !== "dead")
      .map((w) => w.proc.pid ?? -1);
  }

  stop(): void {
    this.stopped = true;
    for (const w of this.workers) {
      if (w.timer) clearTimeout(w.timer);
      if (w.state !== "dead") w.proc.kill();
      w.state = "dead";
    }
    for (const j of this.queue.splice(0)) j.resolve(this.unavailable());
  }
}
