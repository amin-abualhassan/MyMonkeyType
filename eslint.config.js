import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import prettier from "eslint-config-prettier";
import globals from "globals";

export default tseslint.config(
  {
    ignores: [
      "node_modules/**",
      ".claude/worktrees/**",
      "test-results/**",
      "playwright-report/**",
      "data/**",
      "e2e/.tmp/**",
      "app/src/theme/extra/**",
      ".husky/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/consistent-type-imports": "error",
      // noUncheckedIndexedAccess makes regex groups `string | undefined`;
      // `m[1]!` after a successful match is clearer than a guard per group
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  {
    files: ["app/src/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    // the engine is pure logic: no UI framework, no editor
    files: ["app/src/engine/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react-*", "react/*"],
              message: "engine/ must not import React",
            },
            {
              group: ["monaco-editor", "monaco-editor/*"],
              message: "engine/ must not import Monaco",
            },
          ],
        },
      ],
    },
  },
  prettier,
);
