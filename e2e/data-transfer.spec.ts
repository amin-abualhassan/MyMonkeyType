/**
 * M6: data export and import in Settings (§7.4). Export downloads one JSON
 * file with the whole history and user state; import merges or replaces
 * (with a backup). The suite puts the original history back at the end.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
import type { AttemptRecord, UserState } from "../app/src/data/schema.ts";
import { E2E_DATA_DIR } from "../playwright.config.ts";
import {
  fixtureHistory,
  H1,
  H3,
  resetUser,
  seedHistory,
  userOnDisk,
} from "./practice-helpers.ts";

const TMP = path.resolve("e2e/.tmp");

async function history(request: APIRequestContext): Promise<AttemptRecord[]> {
  const res = await request.get("/api/attempts");
  return ((await res.json()) as { attempts: AttemptRecord[] }).attempts;
}

function bundleFile(name: string, user: UserState, attempts: AttemptRecord[]) {
  const file = path.join(TMP, name);
  writeFileSync(
    file,
    JSON.stringify({
      mymonkeytype: "mymonkeytype-data",
      v: 1,
      exportedAt: new Date().toISOString(),
      user,
      attempts,
    }),
  );
  return file;
}

async function openData(page: Page) {
  await page.goto("/settings");
  await expect(page.getByTestId("data-transfer")).toBeVisible();
}

test.beforeEach(async ({ request }) => {
  await seedHistory(request);
  await resetUser(request);
});

test("export downloads everything as one JSON file", async ({
  page,
  request,
}) => {
  await resetUser(request, { stars: [H1] });
  const expected = await history(request);
  await openData(page);
  const download = page.waitForEvent("download");
  await page.getByTestId("data-export").click();
  const d = await download;
  expect(d.suggestedFilename()).toMatch(
    /^mymonkeytype-data-\d{4}-\d{2}-\d{2}\.json$/,
  );
  const saved = path.join(TMP, "export-test.json");
  await d.saveAs(saved);
  const bundle = JSON.parse(readFileSync(saved, "utf8")) as {
    mymonkeytype: string;
    user: UserState;
    attempts: AttemptRecord[];
  };
  expect(bundle.mymonkeytype).toBe("mymonkeytype-data");
  expect(bundle.user.stars).toEqual([H1]);
  expect(bundle.attempts.map((a) => a.id).sort()).toEqual(
    expected.map((a) => a.id).sort(),
  );
  await expect(page.getByTestId("data-message")).toContainText(
    `exported ${expected.length} attempts`,
  );
});

test("import merges: new attempts added, marks united, settings kept", async ({
  page,
  request,
}) => {
  await resetUser(request, { stars: [H1], settings: { mine: true } });
  const before = await history(request);
  const fresh = {
    ...fixtureHistory(Date.now())[0]!,
    id: "e2e-import-merge-1",
    // a snippet no other spec reads, so the fixtures keep their numbers
    snippetId: "e2e.imported-only",
    finishedAt: new Date().toISOString(),
  };
  const file = bundleFile(
    "merge.json",
    { ...userOnDisk(), stars: [H3], settings: { theirs: true } },
    [before[0]!, fresh],
  );
  await openData(page);
  await page.getByTestId("data-import-file").setInputFiles(file);
  await expect(page.getByTestId("data-import-ready")).toContainText(
    "2 attempts",
  );
  await expect(page.getByTestId("data-import-merge")).toBeChecked();
  await page.getByTestId("data-import").click();
  await expect(page.getByTestId("data-message")).toHaveText(
    `merged: 1 new attempts, ${before.length + 1} in all.`,
  );
  const after = await history(request);
  expect(after).toHaveLength(before.length + 1);
  expect(after.some((a) => a.id === fresh.id)).toBe(true);
  expect([...userOnDisk().stars].sort()).toEqual([H1, H3].sort());
  expect(userOnDisk().settings).toEqual({ mine: true });
});

test("import replaces everything after a backup, and refuses non-exports", async ({
  page,
  request,
}) => {
  const original = await history(request);
  const originalUser = userOnDisk();
  const keep = bundleFile("original.json", originalUser, original);
  const small = bundleFile("small.json", { ...originalUser, stars: [H3] }, [
    fixtureHistory(Date.now())[0]!,
  ]);
  const junk = path.join(TMP, "junk.json");
  writeFileSync(junk, '{"hello": 1}');

  await openData(page);
  await page.getByTestId("data-import-file").setInputFiles(junk);
  await expect(page.getByTestId("data-message")).toContainText(
    "not a MyMonkeyType data export",
  );
  await expect(page.getByTestId("data-import-ready")).toHaveCount(0);

  await page.getByTestId("data-import-file").setInputFiles(small);
  await page.getByTestId("data-import-replace").check();
  // replacing needs the confirmation
  await expect(page.getByTestId("data-import")).toBeDisabled();
  await page.getByTestId("data-import-sure").check();
  await page.getByTestId("data-import").click();
  await expect(page.getByTestId("data-message")).toContainText(
    "replaced: 1 attempts",
  );
  expect((await history(request)).map((a) => a.id)).toEqual(["e2e-h1-a1"]);
  expect(userOnDisk().stars).toEqual([H3]);
  const backups = path.join(E2E_DATA_DIR, "backups");
  const made = readdirSync(backups).filter((d) => d.startsWith("import-"));
  expect(made.length).toBeGreaterThan(0);
  expect(
    made.some(
      (d) =>
        existsSync(path.join(backups, d, "history.jsonl")) &&
        readFileSync(path.join(backups, d, "history.jsonl"), "utf8").includes(
          original.at(-1)!.id,
        ),
    ),
  ).toBe(true);

  // put everything back for the specs that follow
  await page.getByTestId("data-import-file").setInputFiles(keep);
  await page.getByTestId("data-import-replace").check();
  await page.getByTestId("data-import-sure").check();
  await page.getByTestId("data-import").click();
  await expect(page.getByTestId("data-message")).toContainText(
    `replaced: ${original.length} attempts`,
  );
  expect((await history(request)).length).toBe(original.length);
});
