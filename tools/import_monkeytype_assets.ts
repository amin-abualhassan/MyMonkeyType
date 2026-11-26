/**
 * One-off extraction of Monkeytype's themes, fonts and sounds into app/.
 * Reads from git at the fork point, so it still works after the Monkeytype
 * sources were deleted from the working tree.
 *
 * usage: pnpm tsx tools/import_monkeytype_assets.ts [git-rev]
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REV = process.argv[2] ?? "63ea5370b7bb155633fd22f26975887afa4165c7";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_THEME = path.join(ROOT, "app", "src", "theme");
const OUT_FONTS = path.join(ROOT, "app", "src", "assets", "fonts");
const OUT_SOUNDS = path.join(ROOT, "app", "src", "assets", "sounds");

const EXPECTED = {
  palettes: 187,
  fonts: 42,
  clickSets: 20,
  clickFiles: 148,
  errorSets: 4,
  errorFiles: 5,
};

const COLOR_KEYS = [
  "bg",
  "main",
  "caret",
  "sub",
  "subAlt",
  "text",
  "error",
  "errorExtra",
  "colorfulError",
  "colorfulErrorExtra",
] as const;

/** Families known to be monospace (Monkeytype's font list has no such flag). */
const MONOSPACE = new Set([
  "0xProto",
  "Adwaita Mono",
  "Cascadia Mono",
  "Commit Mono",
  "Fira Code",
  "Geist Mono",
  "Hack",
  "IBM Plex Mono",
  "Inconsolata",
  "Iosevka",
  "JetBrains Mono",
  "Mononoki",
  "Overpass Mono",
  "Roboto Mono",
  "Source Code Pro",
  "Ubuntu Mono",
]);

/** Monkeytype config keys that don't map cleanly to the real family name. */
const FAMILY_FIX: Record<string, string> = {
  "0x Proto": "0xProto",
  CommitMono: "Commit Mono",
};

function gitText(file: string): string {
  return execFileSync("git", ["show", `${REV}:${file}`], {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
}

function gitBytes(file: string): Buffer {
  return execFileSync("git", ["show", `${REV}:${file}`], {
    cwd: ROOT,
    maxBuffer: 64 * 1024 * 1024,
  });
}

function gitList(dir: string): string[] {
  return execFileSync("git", ["ls-tree", "-r", "--name-only", REV, dir], {
    cwd: ROOT,
    encoding: "utf8",
  })
    .split("\n")
    .filter(Boolean);
}

function freshDir(dir: string): void {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
}

function writeJson(file: string, data: unknown): void {
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

function check(label: string, actual: number, expected: number): void {
  const ok = actual === expected;
  console.log(
    `${ok ? "ok  " : "FAIL"} ${label}: ${actual} (expected ${expected})`,
  );
  if (!ok) process.exitCode = 1;
}

// ---- themes -------------------------------------------------------------

type Palette = { name: string; extraCss: boolean } & Record<
  (typeof COLOR_KEYS)[number],
  string
>;

function importThemes(): void {
  const src = gitText("frontend/src/ts/constants/themes.ts");
  const start = src.indexOf("export const themes");
  const body = src.slice(start);
  const entry = /^ {2}("?)([\w-]+)\1: \{([\s\S]*?)^ {2}\},?$/gm;
  const palettes: Palette[] = [];
  for (const m of body.matchAll(entry)) {
    const name = m[2]!;
    const fields = Object.fromEntries(
      [...m[3]!.matchAll(/(\w+): ("#[0-9a-fA-F]{3,8}"|true)/g)].map((f) => [
        f[1]!,
        f[2]!.replaceAll('"', ""),
      ]),
    );
    const palette = { name, extraCss: fields["hasCss"] === "true" } as Palette;
    for (const key of COLOR_KEYS) {
      const value = fields[key];
      if (value === undefined) throw new Error(`theme ${name} lacks ${key}`);
      palette[key] = value.toLowerCase();
    }
    palettes.push(palette);
  }
  palettes.sort((a, b) => a.name.localeCompare(b.name));
  mkdirSync(OUT_THEME, { recursive: true });
  writeJson(path.join(OUT_THEME, "palettes.json"), palettes);
  check("palettes", palettes.length, EXPECTED.palettes);

  const extraDir = path.join(OUT_THEME, "extra");
  freshDir(extraDir);
  // unused (DECISIONS #75), and a name like "trackday" holds a blocked word
  // inside it: leave those out entirely
  const cssFiles = gitList("frontend/static/themes").filter(
    (f) =>
      f.endsWith(".css") &&
      !/ads|advert|analytics|track|telemetry|sentry|beacon|pixel|banner/i.test(
        path.posix.basename(f),
      ),
  );
  const names = cssFiles.map((f) => path.posix.basename(f, ".css")).sort();
  for (const file of cssFiles) {
    writeFileSync(
      path.join(extraDir, path.posix.basename(file)),
      gitText(file).replaceAll("\r\n", "\n"),
    );
  }
  const flagged = palettes.filter((p) => p.extraCss).map((p) => p.name);
  const missing = flagged.filter((n) => !names.includes(n));
  writeJson(path.join(extraDir, "manifest.json"), { themes: names });
  console.log(
    `     extra theme css: ${names.length} files; flagged hasCss without file: ${missing.length ? missing.join(", ") : "none"}`,
  );
}

// ---- fonts --------------------------------------------------------------

function importFonts(): void {
  const meta = gitText("frontend/src/ts/constants/fonts.ts");
  const byFile = new Map<string, { family: string; weight: number }>();
  for (const m of meta.matchAll(
    /^ {2}(\w+): \{\s*fileName: "([^"]+)",(?:\s*weight: (\d+),)?/gm,
  )) {
    byFile.set(m[2]!, {
      family: m[1]!.replaceAll("_", " "),
      weight: m[3] ? Number(m[3]) : 400,
    });
  }
  freshDir(OUT_FONTS);
  const files = gitList("frontend/static/webfonts").filter((f) =>
    f.endsWith(".woff2"),
  );
  const manifest = files.map((file) => {
    const name = path.posix.basename(file);
    writeFileSync(path.join(OUT_FONTS, name), gitBytes(file));
    const info = byFile.get(name) ?? {
      family: path.posix
        .basename(name, ".woff2")
        .replace(/-.*$/, "")
        .replace(/Regular$/, "")
        .replace(/([a-z])([A-Z])/g, "$1 $2"),
      weight: 400,
    };
    info.family = FAMILY_FIX[info.family] ?? info.family;
    return { ...info, file: name, monospace: MONOSPACE.has(info.family) };
  });
  manifest.sort((a, b) => a.family.localeCompare(b.family));
  writeJson(path.join(OUT_FONTS, "manifest.json"), manifest);
  check("fonts", manifest.length, EXPECTED.fonts);
  const mono = manifest.filter((f) => f.monospace).map((f) => f.family);
  check("monospace fonts", mono.length, MONOSPACE.size);
}

// ---- sounds -------------------------------------------------------------

function soundNames(block: string): Map<string, string> {
  const meta = gitText("frontend/src/ts/config/metadata.tsx");
  const at = meta.indexOf(`${block}: {`);
  const slice = meta.slice(at, meta.indexOf("\n  },", at));
  return new Map(
    [...slice.matchAll(/"(\d+)": \{ displayString: "([^"]+)" \}/g)].map((m) => [
      m[1]!,
      m[2]!,
    ]),
  );
}

function importSounds(): void {
  freshDir(OUT_SOUNDS);
  const clickNames = soundNames("playSoundOnClick");
  const errorNames = soundNames("playSoundOnError");
  const files = gitList("frontend/static/sounds");
  const sets = new Map<string, string[]>();
  for (const file of files) {
    const m = /^frontend\/static\/sounds\/((?:click|error)\d+)\/([^/]+)$/.exec(
      file,
    );
    if (!m) continue;
    const list = sets.get(m[1]!) ?? [];
    list.push(m[2]!);
    sets.set(m[1]!, list);
    mkdirSync(path.join(OUT_SOUNDS, m[1]!), { recursive: true });
    writeFileSync(path.join(OUT_SOUNDS, m[1]!, m[2]!), gitBytes(file));
  }
  const manifest = [...sets.entries()]
    .map(([id, list]) => {
      const kind = id.startsWith("click") ? "click" : "error";
      const num = id.replace(/\D/g, "");
      const name = (kind === "click" ? clickNames : errorNames).get(num) ?? id;
      const sorted = list.sort(
        (a, b) => parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b),
      );
      return { id, kind, name, files: sorted };
    })
    .sort(
      (a, b) =>
        a.kind.localeCompare(b.kind) ||
        Number(a.id.replace(/\D/g, "")) - Number(b.id.replace(/\D/g, "")),
    );
  writeJson(path.join(OUT_SOUNDS, "manifest.json"), manifest);
  const click = manifest.filter((s) => s.kind === "click");
  const error = manifest.filter((s) => s.kind === "error");
  check("click sound sets", click.length, EXPECTED.clickSets);
  check(
    "click sound files",
    click.reduce((n, s) => n + s.files.length, 0),
    EXPECTED.clickFiles,
  );
  check("error sound sets", error.length, EXPECTED.errorSets);
  check(
    "error sound files",
    error.reduce((n, s) => n + s.files.length, 0),
    EXPECTED.errorFiles,
  );
}

console.log(`importing Monkeytype assets from ${REV}`);
importThemes();
importFonts();
importSounds();
