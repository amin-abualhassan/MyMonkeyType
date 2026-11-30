/**
 * The grader behind the dev server (question track S1): /api/health reports
 * its warm workers, /api/solve runs a snippet's tests on the server (the
 * client never sees them), /api/answer refuses unknown questions.
 */
import { expect, test } from "@playwright/test";

const BODY = [
  "        seen = set()",
  "        for num in nums:",
  "            if num in seen:",
  "                return True",
  "            seen.add(num)",
  "        return False",
].join("\n");

test("health reports two warm grader workers", async ({ request }) => {
  await expect
    .poll(async () => {
      const h = (await (await request.get("/api/health")).json()) as {
        grader?: { ok: boolean; workers: { state: string }[] };
      };
      return h.grader?.workers.filter((w) => w.state === "idle").length ?? 0;
    })
    .toBe(2);
});

test("solve from blank: the snippet's tests decide, and say which failed", async ({
  request,
}) => {
  const ok = await request.post("/api/solve", {
    data: { snippetId: "lc.contains-duplicate", body: BODY },
  });
  expect(ok.status()).toBe(200);
  const pass = (await ok.json()) as { ok: boolean; reason: string };
  expect(pass.ok, pass.reason).toBe(true);

  // a different correct solution passes too
  const other = await request.post("/api/solve", {
    data: {
      snippetId: "lc.contains-duplicate",
      body: "        return len(set(nums)) != len(nums)",
    },
  });
  expect(((await other.json()) as { ok: boolean }).ok).toBe(true);

  const bad = await request.post("/api/solve", {
    data: { snippetId: "lc.contains-duplicate", body: "        return False" },
  });
  const fail = (await bad.json()) as {
    ok: boolean;
    kind: string;
    reason: string;
  };
  expect(fail.ok).toBe(false);
  expect(fail.kind).toBe("test-failed");
  expect(fail.reason).toMatch(/^test_\w+ failed: /);
  expect(fail.reason).toContain("expected True");
});

test("a re-solve variant also runs its canonical problem's tests", async ({
  request,
}) => {
  const res = await request.post("/api/solve", {
    data: {
      snippetId: "lc.contains-duplicate.resolve-one-line",
      body: "        return len(set(nums)) != len(nums)",
    },
  });
  const v = (await res.json()) as { ok: boolean; reason: string };
  expect(v.ok, v.reason).toBe(true);
});

test("an infinite loop times out without blocking the next answer", async ({
  request,
}) => {
  const [stuck, next] = await Promise.all([
    request.post("/api/solve", {
      data: {
        snippetId: "lc.contains-duplicate",
        body: "        while True:\n            pass",
      },
    }),
    new Promise<Awaited<ReturnType<typeof request.post>>>((r) =>
      setTimeout(
        () =>
          void request
            .post("/api/solve", {
              data: { snippetId: "lc.contains-duplicate", body: BODY },
            })
            .then(r),
        100,
      ),
    ),
  ]);
  expect(((await next.json()) as { ok: boolean }).ok).toBe(true);
  const v = (await stuck.json()) as { kind: string; reason: string };
  expect(v.kind).toBe("timeout");
  expect(v.reason).toBe("Timed out (infinite loop?)");
});

test("unknown questions and snippets are refused", async ({ request }) => {
  const a = await request.post("/api/answer", {
    data: { questionId: "no.such.question", answer: "1" },
  });
  expect(a.status()).toBe(404);
  const s = await request.post("/api/solve", {
    data: { snippetId: "no.such", body: "x" },
  });
  expect(s.status()).toBe(404);
  const g = await request.get("/api/answer");
  expect(g.status()).toBe(405);
});

test("answers from other sites, and bodies sent without a preflight, are refused", async ({
  request,
}) => {
  const body = JSON.stringify({
    questionId: "py.heapq.max-heap.p1",
    answer: "-8",
  });
  // what a foreign page can send without a CORS preflight
  const plain = await request.post("/api/answer", {
    headers: { "Content-Type": "text/plain" },
    data: body,
  });
  expect(plain.status()).toBe(415);
  const foreign = await request.post("/api/answer", {
    headers: {
      "Content-Type": "application/json",
      Origin: "https://elsewhere.example",
      "Sec-Fetch-Site": "cross-site",
    },
    data: body,
  });
  expect(foreign.status()).toBe(403);
  const write = await request.post("/api/attempts", {
    headers: { "Content-Type": "text/plain" },
    data: "{}",
  });
  expect(write.status()).toBe(415);
  // the app's own request still works
  const own = await request.post("/api/answer", {
    data: { questionId: "py.heapq.max-heap.p1", answer: "-8" },
  });
  expect(((await own.json()) as { ok: boolean }).ok).toBe(true);
});
