/**
 * M2 behaviour: strict and free modes with injected errors, hints, fade
 * levels, the idle/blur timer, blocked features and the read-only prefill.
 */
import { expect, test, type Page } from "@playwright/test";
import {
  loadSnippets,
  openSnippet,
  perform,
  plan,
  sessionInfo,
  typeSnippet,
} from "./typing.ts";

const snippets = loadSnippets();
const byId = (id: string) => snippets.find((s) => s.id === id)!;
const DIJKSTRA = byId("algo.graph.dijkstra");
const TRAP = byId("lc.trapping-rain-water");

type Live = { elapsedMs: number; errors: number; hints: number };
const live = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { __mmt: { session: { liveState: Live } } }).__mmt
        .session.liveState,
  );

/** Underlay lines (by text) and whether any of their text is faded/revealed. */
async function ghostLines(page: Page) {
  return page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        ".mmt-ghost-underlay .view-line",
      ),
    ]
      .sort(
        (a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top,
      )
      .map((l) => ({
        text: (l.textContent ?? "").replace(/\s/g, " "),
        hidden: l.querySelector(".mmt-ghost-hidden") !== null,
        shape: l.querySelector(".mmt-ghost-shape") !== null,
        revealed: [...l.querySelectorAll(".mmt-ghost-revealed")]
          .map((e) => e.textContent ?? "")
          .join("")
          .replace(/\s/g, " "),
      })),
  );
}

test.describe("strict mode", () => {
  test("a wrong key is reverted and counted; the right key then continues", async ({
    page,
  }) => {
    await openSnippet(page, { id: DIJKSTRA.id, preset: "leetcode" });
    await page.keyboard.type("def dijkstrx");
    let info = await sessionInfo(page);
    expect(info.doc).toBe("def dijkstr");
    expect(info.errors).toBe(1);
    await page.keyboard.type("a(");
    info = await sessionInfo(page);
    expect(info.doc).toBe("def dijkstra()");
    expect(info.errors).toBe(1);
  });

  test("a wrong closer typed over an auto-closed bracket doesn't leave you stuck", async ({
    page,
  }) => {
    // found in the real-Chrome acceptance run: "]" typed too early over the
    // auto-inserted "]" was reverted, the "]" stopped counting as
    // auto-inserted, and the right "]" later inserted a second one: stuck
    for (const preset of ["leetcode", "vscode"] as const) {
      await openSnippet(page, { id: "gotcha.grid-aliasing", preset });
      await page.keyboard.type("grid = [[0] * cols for _ in range(rows)]");
      await page.keyboard.press("Enter");
      await page.keyboard.type("grid[0][");
      await page.keyboard.type("]");
      let info = await sessionInfo(page);
      expect(info.errors, preset).toBe(1);
      await page.keyboard.type("0] = 1");
      info = await sessionInfo(page);
      expect(info.errors, `${preset}: ${info.doc}`).toBe(1);
      expect(info.complete, `${preset}: ${info.doc}`).toBe(true);
    }
  });

  test("Enter before the line is finished is reverted", async ({ page }) => {
    await openSnippet(page, { id: DIJKSTRA.id, preset: "leetcode" });
    await page.keyboard.type("def dijkstra");
    await page.keyboard.press("Enter");
    const info = await sessionInfo(page);
    expect(info.doc).toBe("def dijkstra");
    expect(info.errors).toBe(1);
  });

  test("a whole snippet with one injected error completes at <100% accuracy", async ({
    page,
  }) => {
    await openSnippet(page, { id: DIJKSTRA.id, preset: "leetcode" });
    const plans = plan(DIJKSTRA, "leetcode");
    await perform(
      page,
      plans.slice(0, 6).flatMap((p) => p.actions),
    );
    await page.keyboard.type("§");
    expect((await sessionInfo(page)).errors).toBe(1);
    await perform(
      page,
      plans.slice(6).flatMap((p) => p.actions),
    );
    const info = await sessionInfo(page);
    expect(info.complete).toBe(true);
    expect(info.errors).toBe(1);
    expect(info.accuracy).toBeLessThan(1);
  });

  test("typing else: one level too deep is fine: the editor dedents it", async ({
    page,
  }) => {
    await openSnippet(page, { id: TRAP.id, preset: "leetcode" });
    const plans = plan(TRAP, "leetcode");
    const elseLine = plans.findIndex(
      (p) => TRAP.target.split("\n")[p.line]!.trim() === "else:",
    );
    // same keys, minus the Backspace that would dedent before typing `else:`
    const patched = plans.map((p, i) =>
      i === elseLine
        ? {
            ...p,
            actions: p.actions.filter(
              (a) => !(a.kind === "key" && a.key === "Backspace"),
            ),
          }
        : p,
    );
    expect(patched[elseLine]!.actions.length).toBeLessThan(
      plans[elseLine]!.actions.length,
    );
    const info = await typeSnippet(page, patched);
    expect(info.complete).toBe(true);
    expect(info.errors).toBe(0);
  });

  test("undo goes back to an earlier prefix and typing continues", async ({
    page,
  }) => {
    await openSnippet(page, { id: DIJKSTRA.id, preset: "leetcode" });
    await page.keyboard.type("def dijkstra(n: int");
    await page.keyboard.press("Control+z");
    const after = await sessionInfo(page);
    expect(DIJKSTRA.target.startsWith(after.doc.replace(/\)$/, ""))).toBe(true);
    expect(after.evalStatus).toBe("on-track");
  });
});

test.describe("free mode", () => {
  test("a wrong key stays, is underlined and counted; fixing it completes", async ({
    page,
  }) => {
    await openSnippet(page, {
      id: DIJKSTRA.id,
      preset: "leetcode",
      mode: "free",
    });
    await page.keyboard.type("def dijkstrx");
    let info = await sessionInfo(page);
    expect(info.doc).toBe("def dijkstrx");
    expect(info.errors).toBe(1);
    await expect(page.locator(".mmt-overlay .mmt-typed-error")).toHaveText("x");
    await page.keyboard.press("Backspace");
    await expect(page.locator(".mmt-overlay .mmt-typed-error")).toHaveCount(0);
    const plans = plan(DIJKSTRA, "leetcode");
    // retype the first line from "a(" on, then the rest
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    expect((await sessionInfo(page)).doc).toBe("");
    info = await typeSnippet(page, plans, { baselineErrors: 1 });
    expect(info.complete).toBe(true);
    expect(info.errors).toBe(1);
    expect(info.accuracy).toBeLessThan(1);
  });

  test("Ctrl+Enter submits with mistakes", async ({ page }) => {
    await openSnippet(page, {
      id: DIJKSTRA.id,
      preset: "leetcode",
      mode: "free",
    });
    await page.keyboard.type("def dijkstrx(");
    await page.keyboard.press("Control+Enter");
    await expect(page.getByTestId("result-status")).toContainText("submitted");
  });
});

test.describe("hints", () => {
  test("Ctrl+; reveals the next token, twice in a row the rest of the line", async ({
    page,
  }) => {
    await openSnippet(page, { id: DIJKSTRA.id, preset: "leetcode", fade: 3 });
    await page.keyboard.type("def ");
    const revealed = async () => (await ghostLines(page))[0]!.revealed;
    await page.keyboard.press("Control+;");
    await expect.poll(revealed).toBe("dijkstra");
    expect((await live(page)).hints).toBe(1);
    await page.keyboard.press("Control+;");
    await expect.poll(revealed).toBe(DIJKSTRA.target.split("\n")[0]!.slice(4));
    expect((await live(page)).hints).toBe(2);
    expect((await sessionInfo(page)).doc).toBe("def ");
  });
});

test.describe("fade levels", () => {
  const visibleOutline = (t: string) =>
    /^(?:def|class|for|while|if|elif|else|try|except|finally|with|return)\b/.test(
      t.trim(),
    );

  test("level 0 hides nothing", async ({ page }) => {
    await openSnippet(page, { id: DIJKSTRA.id, preset: "leetcode", fade: 0 });
    expect((await ghostLines(page)).some((l) => l.hidden)).toBe(false);
  });

  test("level 1 hides about 35% of the non-trivial lines, never the first", async ({
    page,
  }) => {
    await openSnippet(page, { id: DIJKSTRA.id, preset: "leetcode", fade: 1 });
    const lines = (await ghostLines(page)).filter((l) => l.text.trim() !== "");
    expect(lines[0]!.hidden).toBe(false);
    const hidden = lines.filter((l) => l.hidden).length;
    expect(hidden).toBeGreaterThanOrEqual(
      Math.floor((lines.length - 1) * 0.25),
    );
    expect(hidden).toBeLessThanOrEqual(Math.ceil((lines.length - 1) * 0.45));
  });

  test("level 2 shows only the outline", async ({ page }) => {
    await openSnippet(page, { id: DIJKSTRA.id, preset: "leetcode", fade: 2 });
    for (const l of (await ghostLines(page)).filter(
      (x) => x.text.trim() !== "",
    )) {
      expect(l.hidden, l.text).toBe(!visibleOutline(l.text));
    }
  });

  test("level 3 hides everything and shows the prompt; shapes as bars", async ({
    page,
  }) => {
    await openSnippet(page, {
      id: DIJKSTRA.id,
      preset: "leetcode",
      fade: 3,
      extra: { shape: "1" },
    });
    await expect(page.getByTestId("prompt-panel")).toContainText(
      "shortest distance",
    );
    const lines = (await ghostLines(page)).filter((l) => l.text.trim() !== "");
    expect(lines.every((l) => l.shape)).toBe(true);
  });

  test("a snippet can still be typed at fade 3", async ({ page }) => {
    await openSnippet(page, { id: DIJKSTRA.id, preset: "leetcode", fade: 3 });
    const info = await typeSnippet(page, plan(DIJKSTRA, "leetcode"));
    expect(info.complete).toBe(true);
  });
});

test("the timer pauses while the window is blurred", async ({ page }) => {
  await openSnippet(page, { id: DIJKSTRA.id, preset: "leetcode" });
  await page.keyboard.type("de");
  await page.waitForTimeout(600);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.waitForTimeout(1500);
  await page.keyboard.type("f");
  await page.keyboard.type(" ");
  const ms = (await live(page)).elapsedMs;
  expect(ms).toBeGreaterThan(400);
  expect(ms).toBeLessThan(1300);
});

test.describe("blocked features", () => {
  test("paste and drop insert nothing", async ({ page }) => {
    await openSnippet(page, { id: DIJKSTRA.id, preset: "leetcode" });
    await page.keyboard.type("def ");
    const inserted = await page.evaluate(() => {
      const target = document.activeElement!;
      const data = new DataTransfer();
      data.setData("text/plain", "dijkstra(");
      target.dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData: data,
          bubbles: true,
          cancelable: true,
        }),
      );
      target.dispatchEvent(
        new DragEvent("drop", {
          dataTransfer: data,
          bubbles: true,
          cancelable: true,
        }),
      );
      return true;
    });
    expect(inserted).toBe(true);
    expect((await sessionInfo(page)).doc).toBe("def ");
  });

  test("F1 opens nothing, there is no context menu and no suggest widget", async ({
    page,
  }) => {
    await openSnippet(page, { id: DIJKSTRA.id, preset: "leetcode" });
    await page.keyboard.press("F1");
    await page
      .locator(".mmt-overlay .monaco-editor")
      .click({ button: "right" });
    await page.keyboard.type(
      "def dijkstra(n: int, edges: list[tuple[int, int, int]], src: int) -> list[float]:",
    );
    await page.keyboard.press("Enter");
    await page.keyboard.type("adj = defaultdict(list)");
    await page.keyboard.press("Enter");
    await page.keyboard.type("for u, v, w in ed");
    await page.waitForTimeout(400);
    await expect(page.locator(".quick-input-widget:visible")).toHaveCount(0);
    await expect(
      page.locator(".context-view:visible .monaco-menu"),
    ).toHaveCount(0);
    await expect(page.locator(".suggest-widget.visible")).toHaveCount(0);
    expect((await sessionInfo(page)).errors).toBe(0);
  });
});

test.describe("prefill", () => {
  test("the prefill is read-only", async ({ page }) => {
    await openSnippet(page, { id: TRAP.id, preset: "leetcode" });
    await page.keyboard.press("Control+Home");
    await page.keyboard.type("x");
    await page.keyboard.press("Control+End");
    await page.keyboard.press("Home");
    await page.keyboard.press("Home");
    await page.keyboard.press("Backspace");
    const text = await page.evaluate(() =>
      (
        window as unknown as {
          __mmt: { session: { editor: { getValue(): string } } };
        }
      ).__mmt.session.editor.getValue(),
    );
    expect(text.startsWith(`${TRAP.prefill}\n`)).toBe(true);
    expect((await sessionInfo(page)).errors).toBe(0);
  });

  test("with prefill off you type the signature too", async ({ page }) => {
    await openSnippet(page, {
      id: TRAP.id,
      preset: "leetcode",
      prefill: false,
    });
    const info = await typeSnippet(page, plan(TRAP, "leetcode", false));
    expect(info.complete).toBe(true);
    expect(info.target.startsWith("class Solution:")).toBe(true);
  });
});
