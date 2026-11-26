/**
 * `pnpm e2e:gif`: records a smooth typing run (§6.5) for review and saves it
 * as e2e/screenshots/smooth-typing.gif. Monkeytype look, smooth caret
 * (fast) and smooth scrolling, about 120 WPM on the 150-line snippet, long
 * enough for the view to glide. Frames come from a CDP screencast with their
 * real timestamps; ffmpeg (on PATH) turns them into the GIF. Also writes
 * per-frame brightness so a review can spot flicker, and a few stills.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { resetUser, snippet } from "../practice-helpers.ts";
import { startAtLine, typePaced } from "../smooth-helpers.ts";
import { openSnippet, plan } from "../typing.ts";

const OUT = path.resolve("e2e/screenshots/smooth-typing.gif");
const WORK = path.resolve("e2e/.tmp/gif");

test("record the smooth typing GIF", async ({ page, request }) => {
  await resetUser(request);
  rmSync(WORK, { recursive: true, force: true });
  mkdirSync(WORK, { recursive: true });
  mkdirSync(path.dirname(OUT), { recursive: true });

  await openSnippet(page, { id: "e2e.long150", preset: "leetcode" });
  const plans = plan(snippet("e2e.long150"), "leetcode");
  await startAtLine(page, 5);
  await page.mouse.move(1390, 890); // out of the way
  await page.waitForTimeout(800);

  const cdp = await page.context().newCDPSession(page);
  const frames: { file: string; t: number }[] = [];
  cdp.on("Page.screencastFrame", (f) => {
    const file = path.join(
      WORK,
      `f${String(frames.length).padStart(5, "0")}.png`,
    );
    writeFileSync(file, Buffer.from(f.data, "base64"));
    frames.push({ file, t: f.metadata.timestamp ?? Date.now() / 1000 });
    void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId });
  });
  await cdp.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  await page.waitForTimeout(500);
  // ~120 WPM: one key every 100 ms; 14 lines take the view past the fold
  await typePaced(page, plans.slice(5, 19), 100);
  await page.waitForTimeout(1500); // the idle caret starts blinking
  await cdp.send("Page.stopScreencast");
  expect(frames.length).toBeGreaterThan(100);

  // concat list with each frame's real duration
  const lines: string[] = [];
  frames.forEach((f, i) => {
    const next = frames[i + 1]?.t ?? f.t + 1 / 30;
    lines.push(`file '${f.file.replace(/\\/g, "/")}'`);
    lines.push(`duration ${Math.max(0.001, next - f.t).toFixed(4)}`);
  });
  lines.push(`file '${frames.at(-1)!.file.replace(/\\/g, "/")}'`);
  const list = path.join(WORK, "frames.txt");
  writeFileSync(list, lines.join("\n"));

  // the practice column (Monkeytype look at 1400x900), 30 fps, 900 px wide
  const vf =
    "fps=30,crop=1080:620:160:70,scale=900:-1:flags=lanczos," +
    "split[a][b];[a]palettegen=stats_mode=diff[p];" +
    "[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle";
  execFileSync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    list,
    "-vf",
    vf,
    "-loop",
    "0",
    OUT,
  ]);

  // review aids: brightness per frame (flicker = a spike) and a few stills
  execFileSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      OUT,
      "-vf",
      "signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=yavg.txt",
      "-f",
      "null",
      "-",
    ],
    { cwd: WORK },
  );
  const yavg = readFileSync(path.join(WORK, "yavg.txt"), "utf8")
    .split("\n")
    .filter((l) => l.startsWith("lavfi.signalstats.YAVG="))
    .map((l) => Number(l.split("=")[1]));
  const jumps = yavg.slice(1).map((y, i) => Math.abs(y - yavg[i]!));
  console.log(
    `brightness over ${yavg.length} frames: ${Math.min(...yavg).toFixed(2)}..${Math.max(...yavg).toFixed(2)}, largest frame-to-frame change ${Math.max(...jumps).toFixed(3)}`,
  );
  // flicker would flash the page: the average brightness would jump
  expect(Math.max(...jumps)).toBeLessThan(1);
  // (a GIF can't be seeked: pick frames by number) three stills, start to end,
  // and a contact sheet of 12 consecutive frames from the middle
  const n = yavg.length;
  const pick = [60, Math.floor(n / 2), n - 30].map((i) => `eq(n\\,${i})`);
  const mid = Math.floor(n / 2);
  for (const [name, vf2] of [
    ["stills.png", `select='${pick.join("+")}',scale=900:-1,tile=1x3`],
    [
      "sheet.png",
      `select='between(n\\,${mid}\\,${mid + 11})',scale=450:-1,tile=4x3`,
    ],
  ] as const) {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-loglevel",
        "error",
        "-i",
        OUT,
        "-vf",
        vf2,
        "-frames:v",
        "1",
        name,
      ],
      { cwd: WORK },
    );
  }
  console.log(`GIF: ${OUT} from ${frames.length} frames`);
});
