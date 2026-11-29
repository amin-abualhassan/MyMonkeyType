import { describe, expect, it } from "vitest";
import { inlineSpans, promptParts } from "./prompt-parts.ts";

describe("prompt parts (D2.2)", () => {
  it("a plain one-line prompt is one paragraph", () => {
    expect(promptParts("Reverse the list.")).toEqual([
      { kind: "text", spans: [{ text: "Reverse the list.", code: false }] },
    ]);
  });

  it("inline backticks become code spans; an unpaired one stays text", () => {
    expect(inlineSpans("Reverse `s` with `[::-1]`.")).toEqual([
      { text: "Reverse ", code: false },
      { text: "s", code: true },
      { text: " with ", code: false },
      { text: "[::-1]", code: true },
      { text: ".", code: false },
    ]);
    expect(inlineSpans("a ` b")).toEqual([{ text: "a ` b", code: false }]);
  });

  it("a fenced block is code, dedented, between paragraphs", () => {
    const parts = promptParts(
      "What does this evaluate to?\n```python\nnums = [3, 1]\n  nums.sort()\n```\nAnswer as a literal.",
    );
    expect(parts).toEqual([
      {
        kind: "text",
        spans: [{ text: "What does this evaluate to?", code: false }],
      },
      { kind: "code", text: "nums = [3, 1]\n  nums.sort()" },
      { kind: "text", spans: [{ text: "Answer as a literal.", code: false }] },
    ]);
  });

  it("lines of one paragraph join; a blank line splits paragraphs", () => {
    const parts = promptParts("one\ntwo\n\nthree");
    expect(
      parts.map((p) => (p.kind === "text" ? p.spans[0]!.text : "")),
    ).toEqual(["one two", "three"]);
  });

  it("an unclosed fence is left as text", () => {
    expect(promptParts("see ```python\nx")[0]!.kind).toBe("text");
  });
});
