/**
 * The grader's worker pool (question track S1.1, S9 "Runner"): real Python
 * workers running tools/grader/runner.py.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GraderPool } from "./grader-pool.ts";

const write = (
  answer: string,
  spec: Record<string, unknown> = { expect: "6" },
) => ({
  kind: "grade",
  question: { type: "write", setup: "", answer: "6", ...spec },
  answer,
});

describe("grader pool", () => {
  let pool: GraderPool;

  beforeAll(async () => {
    pool = new GraderPool({ timeoutMs: 1500 }).start();
    expect(await pool.ready(20_000)).toBe(true);
  }, 30_000);

  afterAll(() => pool.stop());

  it("grades a job and reports health", async () => {
    const v = await pool.run(write("2 * 3"));
    expect(v.ok).toBe(true);
    expect(v.kind).toBe("pass");
    const h = pool.health();
    expect(h.ok).toBe(true);
    expect(h.workers).toHaveLength(2);
    expect(h.python).toBeTruthy();
  });

  it("runs every job in a fresh namespace", async () => {
    await pool.run(write("leak = 6\nleak"));
    const v = await pool.run(write("leak"));
    expect(v.kind).toBe("exception");
    expect(v.reason).toContain("NameError");
  });

  it("an answer can't change how later answers are graded (review)", async () => {
    // patching a module the next question uses
    const patched = await pool.run(
      write("import heapq\nheapq.heappush = lambda h, x: h.append(x)\n6"),
    );
    expect(patched.ok).toBe(true);
    const std = "for x in (5, 1, 8):\n    heapq.heappush(h, -x)\ntop = -h[0]";
    const heap = {
      kind: "grade",
      question: {
        type: "write",
        setup: "import heapq\nh = []\n",
        answer: std,
        expect: "8",
      },
      answer: std,
    };
    // both workers: whichever took the patch must grade clean now
    const runs = await Promise.all([pool.run(heap), pool.run(heap)]);
    expect(runs.map((r) => r.ok)).toEqual([true, true]);
    // the grader itself is out of reach
    const hidden = await pool.run(write("import grader\n6"));
    expect(hidden.kind).toBe("exception");
    expect(hidden.reason).toContain("ModuleNotFoundError");
    // a KeyboardInterrupt is an answer's exception, not a crash
    const ki = await pool.run(write("raise KeyboardInterrupt"));
    expect(ki.kind).toBe("exception");
    expect(ki.reason).toContain("KeyboardInterrupt");
    expect(ki.reason).not.toContain("crashed");
  });

  it("retires a worker whose answer left a thread running", async () => {
    expect(await pool.ready(10_000)).toBe(true);
    const before = pool.pids();
    const v = await pool.run(
      write(
        "import threading, time\nthreading.Thread(target=lambda: time.sleep(30), daemon=True).start()\n6",
      ),
    );
    expect(v.ok).toBe(true);
    expect(await pool.ready(10_000)).toBe(true);
    const after = pool.pids();
    expect(after.filter((p) => before.includes(p))).toHaveLength(1);
    expect(pool.health().recycled).toBeGreaterThanOrEqual(1);
    expect((await pool.run(write("6"))).ok).toBe(true);
  });

  it("times out an infinite loop, kills and respawns its worker, and the other worker keeps serving", async () => {
    const before = pool.pids();
    const started = Date.now();
    const [stuck, quick] = await Promise.all([
      pool.run(write("while True:\n    pass\n")),
      // queued behind nothing: the second warm worker takes it at once
      new Promise<Awaited<ReturnType<GraderPool["run"]>>>((r) =>
        setTimeout(() => void pool.run(write("6")).then(r), 50),
      ),
    ]);
    expect(stuck.kind).toBe("timeout");
    expect(stuck.reason).toBe("Timed out (infinite loop?)");
    expect(quick.ok).toBe(true);
    expect(Date.now() - started).toBeLessThan(4000);
    expect(await pool.ready(10_000)).toBe(true);
    const after = pool.pids();
    expect(after).toHaveLength(2);
    expect(after.filter((p) => !before.includes(p))).toHaveLength(1);
    expect(pool.counts.timeouts).toBeGreaterThanOrEqual(1);
    // the replacement grades too
    const again = await Promise.all([
      pool.run(write("6")),
      pool.run(write("6")),
    ]);
    expect(again.every((v) => v.ok)).toBe(true);
  }, 20_000);

  it("recovers from a worker crash", async () => {
    const restarts = pool.counts.restarts;
    const v = await pool.run(write("import os\nos._exit(3)"));
    expect(v.ok).toBe(false);
    expect(v.reason).toContain("crashed");
    expect(await pool.ready(10_000)).toBe(true);
    expect(pool.counts.restarts).toBe(restarts + 1);
    expect((await pool.run(write("6"))).ok).toBe(true);
  }, 20_000);

  it("output written to the raw file descriptors can't break the protocol", async () => {
    const v = await pool.run(
      write(
        "import os, sys\nos.write(1, b'{\"id\": 999}\\n')\nsys.__stdout__.write('junk\\n')\n6",
      ),
    );
    expect(v.ok).toBe(true);
    expect((await pool.run(write("6"))).ok).toBe(true);
  });

  it("serves many concurrent jobs, each with its own answer", async () => {
    const jobs = Array.from({ length: 24 }, (_, i) =>
      pool.run(write(`${i} + 0`, { expect: String(i) })),
    );
    const results = await Promise.all(jobs);
    expect(results.every((v) => v.ok)).toBe(true);
  });

  it("meets the latency budget when warm: p95 under 250 ms per job", async () => {
    const times: number[] = [];
    for (let i = 0; i < 40; i++) {
      const t = performance.now();
      const v = await pool.run(
        write("from collections import Counter\nCounter('aab')['a'] * 3", {
          expect: "6",
        }),
      );
      times.push(performance.now() - t);
      expect(v.ok).toBe(true);
    }
    times.sort((a, b) => a - b);
    const p95 = times[Math.floor(times.length * 0.95)]!;
    expect(p95).toBeLessThan(250);
  }, 30_000);
});

describe("grader pool without Python", () => {
  it("answers jobs with a clear error instead of hanging", async () => {
    const pool = new GraderPool({
      python: "definitely-not-python-mmt",
    }).start();
    const v = await pool.run(write("6"));
    expect(v.ok).toBe(false);
    expect(v.kind).toBe("invalid");
    expect(pool.health().ok).toBe(false);
    pool.stop();
  }, 20_000);
});
