/**
 * M4: every preset operation (save as, rename, overwrite, duplicate, set
 * default, export, import, delete) for all three kinds in Settings, checked
 * on screen and in user.json; quick picks, file decks (incl. live edits) and
 * saving a preset from the setup drawer.
 */
import { readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { PresetKind } from "../app/src/presets/presets.ts";
import { E2E_CONTENT_DIR } from "../playwright.config.ts";
import {
  H1,
  H4,
  openSetup,
  query,
  resetUser,
  SCOPE,
  seedHistory,
  snippet,
  userOnDisk,
  waitForEditor,
} from "./practice-helpers.ts";

type Stored = { id: string; name: string; data: Record<string, unknown> };
const stored = (kind: PresetKind) =>
  userOnDisk().presets[kind] as unknown as Stored[];
const storedNamed = (kind: PresetKind, name: string) =>
  stored(kind).find((p) => p.name === name);

function row(page: Page, kind: PresetKind, name: string): Locator {
  return page
    .getByTestId(`presets-${kind}`)
    .locator("[data-preset-row]")
    .filter({
      has: page.getByTestId("preset-name").getByText(name, { exact: true }),
    });
}

test.beforeEach(async ({ request }) => {
  await seedHistory(request);
  await resetUser(request);
});

/** Puts something different into the kind's "current" settings, for overwrite. */
const CHANGE: Record<PresetKind, (page: Page) => Promise<void>> = {
  editor: async (page) => {
    await page
      .getByTestId("behavior-editor")
      .locator('[data-toggle="autoCloseBrackets"]')
      .uncheck();
  },
  appearance: async (page) => {
    await page.keyboard.press("Control+Shift+P");
    await page.getByTestId("palette-input").fill("Appearance: VS Code");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("command-palette")).toHaveCount(0);
  },
  practice: async (page) => {
    // practice presets store the last session's setup
    await page.goto(`/?${SCOPE}&sort=longest`);
    await waitForEditor(page);
    await expect
      .poll(() => String(userOnDisk().settings["lastSetup"]))
      .toContain("sort=longest");
    await page.getByTestId("nav-settings").click();
  },
};

const CHANGED: Record<PresetKind, (data: Record<string, unknown>) => unknown> =
  {
    editor: (d) => d["autoCloseBrackets"],
    appearance: (d) => d["layout"],
    practice: (d) => (d["setup"] as { sort: string }).sort,
  };
const BEFORE = {
  editor: true,
  appearance: "monkeytype",
  practice: "alphabetical",
};
const AFTER = { editor: false, appearance: "vscode", practice: "longest" };

for (const kind of ["editor", "appearance", "practice"] as const) {
  test(`${kind} presets: every operation`, async ({ page }) => {
    if (kind === "practice") {
      await page.goto(`/?${SCOPE}&sort=alphabetical`);
      await waitForEditor(page);
      await expect
        .poll(() => String(userOnDisk().settings["lastSetup"]))
        .toContain("sort=alphabetical");
    }
    await page.goto("/settings");
    const box = page.getByTestId(`presets-${kind}`);
    const name = `E2E ${kind}`;
    const renamed = `${name} renamed`;

    // save as
    await box.getByTestId(`saveas-${kind}-name`).fill(name);
    await box.getByTestId(`saveas-${kind}`).click();
    await expect(row(page, kind, name)).toContainText("yours");
    await expect.poll(() => storedNamed(kind, name)?.id).toBeTruthy();
    const id = storedNamed(kind, name)!.id;
    expect(CHANGED[kind](storedNamed(kind, name)!.data)).toBe(BEFORE[kind]);

    // rename (and a name that is taken is refused)
    await row(page, kind, name).locator('[data-action="rename"]').click();
    await box.getByTestId("rename-input").fill(renamed);
    await box.getByTestId("rename-input").press("Enter");
    await expect(row(page, kind, renamed)).toBeVisible();
    await expect.poll(() => storedNamed(kind, renamed)?.id).toBe(id);

    // overwrite with changed current settings
    await CHANGE[kind](page);
    await row(page, kind, renamed).locator('[data-action="overwrite"]').click();
    await expect
      .poll(() => CHANGED[kind](storedNamed(kind, renamed)!.data))
      .toBe(AFTER[kind]);

    // duplicate
    await row(page, kind, renamed).locator('[data-action="duplicate"]').click();
    await expect(row(page, kind, `${renamed} copy`)).toContainText("yours");
    await expect.poll(() => stored(kind).length).toBe(2);
    expect(CHANGED[kind](storedNamed(kind, `${renamed} copy`)!.data)).toBe(
      AFTER[kind],
    );

    // set default
    await row(page, kind, renamed).locator('[data-action="default"]').click();
    await expect(row(page, kind, renamed)).toContainText("default");
    await expect.poll(() => userOnDisk().defaults[kind]).toBe(id);

    // export
    await row(page, kind, renamed).locator('[data-action="export"]').click();
    const exported = await box.getByTestId(`export-${kind}-text`).inputValue();
    expect(JSON.parse(exported)).toMatchObject({
      mymonkeytype: "preset",
      kind,
      name: renamed,
    });

    // import (the name is taken, so it gets a number), and bad input is refused
    await box.getByTestId(`import-${kind}-text`).fill(exported);
    await box.getByTestId(`import-${kind}`).click();
    await expect(row(page, kind, `${renamed} (2)`)).toBeVisible();
    await expect.poll(() => stored(kind).length).toBe(3);
    await box.getByTestId(`import-${kind}-text`).fill('{"kind": "nope"}');
    await box.getByTestId(`import-${kind}`).click();
    await expect(box.getByTestId(`presets-${kind}-error`)).toBeVisible();
    await expect.poll(() => stored(kind).length).toBe(3);

    // delete
    await row(page, kind, `${renamed} copy`)
      .locator('[data-action="delete"]')
      .click();
    await expect(row(page, kind, `${renamed} copy`)).toHaveCount(0);
    await expect.poll(() => stored(kind).length).toBe(2);

    // built-ins are read-only but can be duplicated
    const builtIn = box.locator("[data-preset-row]").first();
    await expect(builtIn).toContainText(/built-in|file deck/);
    await expect(builtIn.locator('[data-action="delete"]')).toHaveCount(0);
    await expect(builtIn.locator('[data-action="rename"]')).toHaveCount(0);
    await expect(builtIn.locator('[data-action="overwrite"]')).toHaveCount(0);
    const builtInName = await builtIn.getByTestId("preset-name").innerText();
    await builtIn.locator('[data-action="duplicate"]').click();
    await expect(row(page, kind, `${builtInName} copy`)).toContainText("yours");

    // everything survives a reload
    await page.reload();
    await expect(row(page, kind, renamed)).toContainText("default");
    await expect(row(page, kind, `${renamed} (2)`)).toBeVisible();
    await expect(row(page, kind, `${builtInName} copy`)).toBeVisible();
  });
}

test("the default editor preset is the one practice uses", async ({ page }) => {
  await page.goto("/settings");
  const box = page.getByTestId("presets-editor");
  await page
    .getByTestId("behavior-editor")
    .locator('[data-toggle="mistakeMode"]')
    .selectOption("free");
  await box.getByTestId("saveas-editor-name").fill("Loose");
  await box.getByTestId("saveas-editor").click();
  await row(page, "editor", "Loose").locator('[data-action="default"]').click();
  await expect.poll(() => userOnDisk().defaults.editor).toBe("my-loose");
  await page.goto(`/?ids=${H1}`);
  await waitForEditor(page);
  await expect(page.getByTestId("preset-bar")).toContainText("free · my-loose");
  await expect(page.getByTestId("mode")).toHaveText("free");
});

test("a rename to a name that is taken is refused", async ({ page }) => {
  await page.goto("/settings");
  const box = page.getByTestId("presets-editor");
  for (const n of ["One", "Two"]) {
    await box.getByTestId("saveas-editor-name").fill(n);
    await box.getByTestId("saveas-editor").click();
    await expect(row(page, "editor", n)).toBeVisible();
  }
  await row(page, "editor", "Two").locator('[data-action="rename"]').click();
  await box.getByTestId("rename-input").fill("one");
  await box.getByTestId("rename-input").press("Enter");
  await expect(box.getByTestId("presets-editor-error")).toContainText(
    "already exists",
  );
  expect(storedNamed("editor", "Two")).toBeTruthy();
});

// ---- quick picks, decks, saving from the drawer ------------------------------

test("quick pick: never practised", async ({ page }) => {
  const d = await openSetup(page, SCOPE);
  await d.locator('[data-preset="never-practised"]').click();
  await expect(page.getByTestId("setup-drawer")).toHaveCount(0);
  await expect.poll(() => query(page).get("practised")).toBe("never");
  // curriculum order: the fixtures come first and h4 is the one never practised
  await expect(page.getByTestId("snippet-title")).toHaveText(snippet(H4).title);
});

test("quick pick: weakest 5", async ({ page }) => {
  const d = await openSetup(page, SCOPE);
  await d.locator('[data-preset="weakest-5"]').click();
  await expect.poll(() => query(page).get("sort")).toBe("weakest");
  await expect(page.getByTestId("run-progress")).toHaveText("1 / 5");
});

test("quick pick: continue last session", async ({ page }) => {
  await page.goto(`/?${SCOPE}`);
  await waitForEditor(page);
  await page.getByTestId("run-skip").click();
  await expect(page.getByTestId("run-progress")).toHaveText("2 / 4");
  await expect
    .poll(() => JSON.stringify(userOnDisk().lastSession))
    .toContain('"index":1');
  // a fresh page with a different setup, then continue
  const d = await openSetup(page, "sort=longest");
  await d.locator('[data-preset="continue"]').click();
  await expect(page.getByTestId("run-progress")).toHaveText("2 / 4");
  await expect.poll(() => query(page).get("path")).toBe("algorithms/e2e-hist");
});

test("decks: listed with the presets and started like one", async ({
  page,
}) => {
  const files = readdirSync(path.join(E2E_CONTENT_DIR, "decks")).filter((f) =>
    f.endsWith(".yaml"),
  );
  const d = await openSetup(page, "");
  await expect(page.getByTestId("decks-count")).toHaveText(
    String(files.length),
  );
  for (const f of files) {
    await expect(
      d.locator(`[data-preset="deck-${f.replace(/\.yaml$/, "")}"]`),
    ).toBeVisible();
  }
  await d.locator('[data-preset="deck-e2e-hist"]').click();
  await expect.poll(() => query(page).get("sort")).toBe("alphabetical");
  expect(query(page).get("size")).toBe("all");
  await expect(page.getByTestId("run-progress")).toHaveText("1 / 4");
  await expect(page.getByTestId("snippet-title")).toHaveText(
    "Alpha e2e fixture",
  );
});

test("decks: adding, changing and deleting a deck file updates the app live", async ({
  page,
}) => {
  const file = path.join(E2E_CONTENT_DIR, "decks", "e2e-live.yaml");
  try {
    const d = await openSetup(page, SCOPE);
    writeFileSync(
      file,
      "name: Live deck\nsetup:\n  diff: [hard]\n  size: all\n",
      "utf8",
    );
    const chip = d.locator('[data-preset="deck-e2e-live"]');
    await expect(chip).toHaveText("Live deck");
    writeFileSync(
      file,
      "name: Live deck v2\nsetup:\n  diff: [easy]\n  size: all\n",
      "utf8",
    );
    await expect(chip).toHaveText("Live deck v2");
    await chip.click();
    await expect.poll(() => query(page).get("diff")).toBe("easy");
    rmSync(file);
    await page.getByTestId("open-setup").click();
    await expect(
      page.getByTestId("setup-drawer").locator('[data-preset="deck-e2e-live"]'),
    ).toHaveCount(0);
  } finally {
    rmSync(file, { force: true });
  }
});

test("decks: a broken deck shows up as a content problem", async ({ page }) => {
  const file = path.join(E2E_CONTENT_DIR, "decks", "e2e-broken.yaml");
  try {
    await page.goto("/settings");
    writeFileSync(file, "name: Broken\nsetup:\n  colour: blue\n", "utf8");
    await expect(page.getByTestId("settings-problems")).toContainText(
      "unknown setup key 'colour'",
    );
  } finally {
    rmSync(file, { force: true });
  }
  await expect(page.getByTestId("no-problems")).toBeVisible();
});

test("the setup drawer saves the current setup as a practice preset", async ({
  page,
}) => {
  const d = await openSetup(page, `${SCOPE}&sort=difficulty`);
  await d.getByTestId("setup-save-name").fill("From the drawer");
  await d.getByTestId("setup-save").click();
  const chip = d.locator('[data-preset="my-from-the-drawer"]');
  await expect(chip).toHaveText("From the drawer");
  await expect
    .poll(
      () =>
        (
          storedNamed("practice", "From the drawer")?.data as
            { setup: { sort: string } } | undefined
        )?.setup.sort,
    )
    .toBe("difficulty");
  // and it works from anywhere: start a different setup, then the preset
  const again = await openSetup(page, "sort=longest");
  await again.locator('[data-preset="my-from-the-drawer"]').click();
  await expect.poll(() => query(page).get("sort")).toBe("difficulty");
  await expect.poll(() => query(page).get("path")).toBe("algorithms/e2e-hist");
});
