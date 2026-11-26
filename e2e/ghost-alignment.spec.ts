/**
 * Ghost alignment (decided by the M2 spike, kept as a regression test): do
 * ghost characters line up pixel-for-pixel with the characters you type?
 * Measures real glyph boxes (DOM Ranges) after "typing" N correct characters,
 * for 3 fonts x 2 sizes (+ ligatures), scrolled down a 150-line snippet and
 * scrolled right along a line wider than the viewport.
 *
 * Every typed glyph must match the ghost glyph beneath it within 1px, and
 * every glyph (typed or ghost) must sit on one monospace grid within 1px.
 */
import { expect, test, type Page } from "@playwright/test";
import { openSnippet } from "./typing.ts";

type Glyph = { line: number; col: number; x: number; y: number; w: number };
type Measured = { typed: Glyph[]; ghost: Glyph[]; lineHeight: number };

const FONTS = ["JetBrains Mono", "Fira Code", "Source Code Pro"];
const SIZES = [14, 20];

async function typeAndMeasure(
  page: Page,
  upTo: { line: number; col: number },
): Promise<Measured> {
  return page.evaluate(async ({ line, col }) => {
    type Pos = { lineNumber: number; column: number };
    type Ed = {
      setValue(v: string): void;
      setPosition(p: Pos): void;
      revealPositionInCenter(p: Pos): void;
      getScrolledVisiblePosition(p: Pos): { top: number } | null;
      getVisibleRanges(): { startLineNumber: number; endLineNumber: number }[];
      getDomNode(): HTMLElement;
    };
    const s = (
      window as unknown as {
        __mmt: {
          session: { editor: Ed; ghost: { editor: Ed }; targetText: string };
        };
      }
    ).__mmt.session;
    const lines = s.targetText.split("\n");
    s.editor.setValue(
      [...lines.slice(0, line), lines[line]!.slice(0, col)].join("\n"),
    );
    const pos = { lineNumber: line + 1, column: col + 1 };
    s.editor.setPosition(pos);
    s.editor.revealPositionInCenter(pos);
    for (let i = 0; i < 6; i++)
      await new Promise((r) => requestAnimationFrame(r));
    // Monaco measures line widths for horizontal scrolling lazily (~200 ms)
    await new Promise((r) => setTimeout(r, 400));

    const glyphsOf = (ed: Ed): Glyph[] => {
      const root = ed.getDomNode();
      const rootTop = root.getBoundingClientRect().top;
      const viewLines = [
        ...root.querySelectorAll<HTMLElement>(".view-lines .view-line"),
      ];
      const out: Glyph[] = [];
      for (const range of ed.getVisibleRanges()) {
        for (let n = range.startLineNumber; n <= range.endLineNumber; n++) {
          const vp = ed.getScrolledVisiblePosition({
            lineNumber: n,
            column: 1,
          });
          if (!vp) continue;
          const el = viewLines.find(
            (v) =>
              Math.abs(v.getBoundingClientRect().top - rootTop - vp.top) < 2,
          );
          if (!el) continue;
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          let c = 0;
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const text = node.textContent ?? "";
            for (let k = 0; k < text.length; k++, c++) {
              if (text[k] === " " || text[k] === " ") continue;
              const r = document.createRange();
              r.setStart(node, k);
              r.setEnd(node, k + 1);
              const rect = r.getBoundingClientRect();
              if (rect.width === 0) continue;
              out.push({
                line: n,
                col: c,
                x: rect.left,
                y: rect.top,
                w: rect.width,
              });
            }
          }
        }
      }
      return out;
    };

    const a = s.editor.getScrolledVisiblePosition({
      lineNumber: line + 1,
      column: 1,
    });
    const b = s.editor.getScrolledVisiblePosition({
      lineNumber: line,
      column: 1,
    });
    return {
      typed: glyphsOf(s.editor),
      ghost: glyphsOf(s.ghost.editor),
      lineHeight: a && b ? a.top - b.top : 0,
    };
  }, upTo);
}

/** Every glyph on one monospace grid fitted to the typed glyphs. */
function gridErrors(m: Measured): string[] {
  if (m.typed.length < 50)
    return [`only ${m.typed.length} typed glyphs measured`];
  const a = m.typed.reduce((p, g) => (g.col < p.col ? g : p));
  const b = m.typed.reduce((p, g) => (g.col > p.col ? g : p));
  const cw = (b.x - a.x) / (b.col - a.col || 1);
  const x0 = a.x - a.col * cw;
  const y0 = a.y - a.line * m.lineHeight;
  const errors: string[] = [];
  for (const g of [...m.typed, ...m.ghost]) {
    const dx = g.x - (x0 + g.col * cw);
    const dy = g.y - (y0 + g.line * m.lineHeight);
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      errors.push(
        `${g.line}:${g.col} off grid by (${dx.toFixed(2)}, ${dy.toFixed(2)})`,
      );
    }
  }
  return errors;
}

/** The typed glyph and the ghost glyph under it share a box. */
function overlapErrors(m: Measured): string[] {
  const ghostAt = new Map(m.ghost.map((g) => [`${g.line}:${g.col}`, g]));
  const errors: string[] = [];
  let compared = 0;
  for (const t of m.typed) {
    const g = ghostAt.get(`${t.line}:${t.col}`);
    if (!g) continue;
    compared++;
    if (
      Math.abs(t.x - g.x) > 1 ||
      Math.abs(t.y - g.y) > 1 ||
      Math.abs(t.w - g.w) > 1
    ) {
      errors.push(
        `${t.line}:${t.col} typed (${t.x.toFixed(2)},${t.y.toFixed(2)}) ghost (${g.x.toFixed(2)},${g.y.toFixed(2)})`,
      );
    }
  }
  if (compared < 50) errors.push(`only ${compared} typed/ghost pairs compared`);
  return errors;
}

const SCENARIOS = [
  { name: "line 40", at: { line: 40, col: 10 } },
  { name: "scrolled to line 140", at: { line: 140, col: 20 } },
  { name: "end of the long line", at: { line: 2, col: 350 } },
];

const COMBOS = [
  ...FONTS.flatMap((font) =>
    SIZES.map((size) => ({ font, size, ligatures: false })),
  ),
  { font: "Fira Code", size: 20, ligatures: true },
];

for (const c of COMBOS) {
  test(`ghost alignment: ${c.font} ${c.size}px${c.ligatures ? " ligatures" : ""}`, async ({
    page,
  }) => {
    await openSnippet(page, {
      id: "e2e.long150",
      preset: "leetcode",
      mode: "free",
      extra: {
        font: c.font,
        size: String(c.size),
        lig: c.ligatures ? "1" : "0",
      },
    });
    const report: string[] = [];
    for (const sc of SCENARIOS) {
      const m = await typeAndMeasure(page, sc.at);
      const errs = [...gridErrors(m), ...overlapErrors(m)];
      report.push(
        `${sc.name}: typed ${m.typed.length}, ghost ${m.ghost.length}, errors ${errs.length}${errs.length ? ` e.g. ${errs.slice(0, 3).join("; ")}` : ""}`,
      );
    }
    console.log(
      `${c.font} ${c.size}${c.ligatures ? " lig" : ""}\n  ${report.join("\n  ")}`,
    );
    expect(
      report.filter((r) => !r.includes("errors 0")),
      report.join("\n"),
    ).toEqual([]);
  });
}
