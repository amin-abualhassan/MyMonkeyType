/**
 * The VS Code themes (§6.2): Dark+, Light+, Monokai and High Contrast, as
 * palettes (so the whole app can use them like any Monkeytype theme) plus
 * their own token colours for "VS Code" syntax colouring.
 */
import type { Palette } from "./palette.ts";

/** Token colours for the token types Monaco's Python grammar emits. */
export type TokenColors = {
  keyword: string;
  string: string;
  number: string;
  comment: string;
  type: string;
  /** decorators */
  tag: string;
  identifier?: string;
  delimiter?: string;
};

export type VscodeTheme = Palette & { tokens: TokenColors };

export const DARK_PLUS_TOKENS: TokenColors = {
  keyword: "#569cd6",
  string: "#ce9178",
  number: "#b5cea8",
  comment: "#6a9955",
  type: "#4ec9b0",
  tag: "#dcdcaa",
  identifier: "#9cdcfe",
};

export const LIGHT_PLUS_TOKENS: TokenColors = {
  keyword: "#0000ff",
  string: "#a31515",
  number: "#098658",
  comment: "#008000",
  type: "#267f99",
  tag: "#795e26",
  identifier: "#001080",
};

export const VSCODE_THEMES: readonly VscodeTheme[] = [
  {
    name: "vscode_dark_plus",
    extraCss: false,
    bg: "#1e1e1e",
    main: "#3794ff",
    caret: "#aeafad",
    sub: "#858585",
    subAlt: "#2a2d2e",
    text: "#d4d4d4",
    error: "#f14c4c",
    errorExtra: "#8b2c2c",
    colorfulError: "#f14c4c",
    colorfulErrorExtra: "#8b2c2c",
    tokens: DARK_PLUS_TOKENS,
  },
  {
    name: "vscode_light_plus",
    extraCss: false,
    bg: "#ffffff",
    main: "#005fb8",
    caret: "#000000",
    sub: "#6e7681",
    subAlt: "#e8ecf0",
    text: "#3b3b3b",
    error: "#e51400",
    errorExtra: "#f5b7b1",
    colorfulError: "#e51400",
    colorfulErrorExtra: "#f5b7b1",
    tokens: LIGHT_PLUS_TOKENS,
  },
  {
    name: "vscode_monokai",
    extraCss: false,
    bg: "#272822",
    main: "#a6e22e",
    caret: "#f8f8f0",
    sub: "#90908a",
    subAlt: "#3e3d32",
    text: "#f8f8f2",
    error: "#f92672",
    errorExtra: "#7a1438",
    colorfulError: "#f92672",
    colorfulErrorExtra: "#7a1438",
    tokens: {
      keyword: "#f92672",
      string: "#e6db74",
      number: "#ae81ff",
      comment: "#88846f",
      type: "#66d9ef",
      tag: "#a6e22e",
    },
  },
  {
    name: "vscode_high_contrast",
    extraCss: false,
    bg: "#000000",
    main: "#f38518",
    caret: "#ffffff",
    sub: "#a0a0a0",
    subAlt: "#1f1f1f",
    text: "#ffffff",
    error: "#f48771",
    errorExtra: "#8a3a2f",
    colorfulError: "#f48771",
    colorfulErrorExtra: "#8a3a2f",
    tokens: {
      keyword: "#569cd6",
      string: "#ce9178",
      number: "#b5cea8",
      comment: "#7ca668",
      type: "#4ec9b0",
      tag: "#dcdcaa",
      identifier: "#9cdcfe",
    },
  },
];

export const VSCODE_THEME_LABELS: Record<string, string> = {
  vscode_dark_plus: "VS Code Dark+",
  vscode_light_plus: "VS Code Light+",
  vscode_monokai: "VS Code Monokai",
  vscode_high_contrast: "VS Code High Contrast",
};
