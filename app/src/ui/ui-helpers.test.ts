import { describe, expect, it } from "vitest";
import { fuzzyFilter, fuzzyScore } from "./fuzzy.ts";
import {
  ACTIONS,
  bindingsFrom,
  checkBinding,
  comboFromEvent,
  defaultBindings,
  normalizeCombo,
} from "./shortcuts.ts";

describe("shortcuts", () => {
  it("defaults are the §6.3 table", () => {
    expect(defaultBindings()).toEqual({
      palette: "Ctrl+Shift+P",
      pause: "Escape",
      restart: "Alt+R",
      next: "Alt+N",
      hint: "Ctrl+;",
      submit: "Ctrl+Enter",
      setup: "Alt+P",
      star: "Alt+S",
      flag: "Alt+F",
    });
  });

  it("normalises combos", () => {
    expect(normalizeCombo("shift+ctrl+p")).toBe("Ctrl+Shift+P");
    expect(normalizeCombo("esc")).toBe("Escape");
    expect(normalizeCombo("Alt + r")).toBe("Alt+R");
    expect(normalizeCombo("ctrl+;")).toBe("Ctrl+;");
    expect(normalizeCombo("Ctrl++")).toBe("Ctrl++");
    expect(normalizeCombo("f2")).toBe("F2");
    expect(() => normalizeCombo("Ctrl+")).toThrow();
  });

  it("reads combos from key events by physical key", () => {
    const ev = (key: string, code: string, m: Partial<KeyboardEvent> = {}) =>
      comboFromEvent({
        key,
        code,
        ctrlKey: false,
        altKey: false,
        shiftKey: false,
        metaKey: false,
        ...m,
      });
    expect(ev("®", "KeyR", { altKey: true })).toBe("Alt+R");
    expect(ev("P", "KeyP", { ctrlKey: true, shiftKey: true })).toBe(
      "Ctrl+Shift+P",
    );
    expect(ev("Escape", "Escape")).toBe("Escape");
    expect(ev(";", "Semicolon", { ctrlKey: true })).toBe("Ctrl+;");
    expect(ev("Shift", "ShiftLeft", { shiftKey: true })).toBeNull();
  });

  it("rejects editor keys, plain characters and duplicates", () => {
    const b = defaultBindings();
    expect(checkBinding(b, "hint", "Tab")).toEqual({
      ok: false,
      reason: "Tab is needed by the editor",
    });
    expect(checkBinding(b, "hint", "Enter").ok).toBe(false);
    expect(checkBinding(b, "hint", "Ctrl+Z").ok).toBe(false);
    expect(checkBinding(b, "hint", "Ctrl+Backspace").ok).toBe(false);
    expect(checkBinding(b, "hint", "Shift+ArrowLeft").ok).toBe(false);
    expect(checkBinding(b, "hint", "K")).toMatchObject({
      ok: false,
      reason: expect.stringContaining("type a character"),
    });
    expect(checkBinding(b, "hint", "Alt+R")).toEqual({
      ok: false,
      reason: `Alt+R is already "${ACTIONS.restart.label}"`,
    });
    expect(checkBinding(b, "hint", "ctrl+h")).toEqual({
      ok: true,
      combo: "Ctrl+H",
    });
    expect(checkBinding(b, "restart", "Alt+R")).toEqual({
      ok: true,
      combo: "Alt+R",
    });
    expect(checkBinding(b, "pause", "F2")).toEqual({ ok: true, combo: "F2" });
  });

  it("overrides apply on top of defaults", () => {
    expect(bindingsFrom({ hint: "ctrl+h", bogus: "x" }).hint).toBe("Ctrl+H");
    expect(bindingsFrom(undefined)).toEqual(defaultBindings());
  });
});

describe("fuzzy", () => {
  it("matches in order, prefers word starts and substrings", () => {
    expect(fuzzyScore("tm", "theme: monokai")).not.toBeNull();
    expect(fuzzyScore("xyz", "theme")).toBeNull();
    const items = [
      "Switch editor preset: Plain",
      "Theme: serika dark",
      "Go to stats",
      "Practise: Trapping Rain Water",
    ];
    expect(fuzzyFilter("trap", items, (x) => x)[0]).toBe(
      "Practise: Trapping Rain Water",
    );
    expect(fuzzyFilter("stats", items, (x) => x)[0]).toBe("Go to stats");
    expect(fuzzyFilter("", items, (x) => x)).toEqual(items);
    expect(fuzzyFilter("srk", items, (x) => x)).toEqual(["Theme: serika dark"]);
  });
});
