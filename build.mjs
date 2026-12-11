// Builds every target from src/palette.mjs into dist/ and the root registry.json.
//   node build.mjs            build everything
//   node build.mjs zed vscode build only these targets
//   node build.mjs --strict   fail (rather than warn) on hard-to-read colours
// Env: BANDSTAND_VERSION overrides package.json's version, for one-off builds
//      (releases use package.json; the release workflow checks the tag matches);
//      BANDSTAND_REPOSITORY sets the source URL in the editor extensions for release builds.
import { mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { meta, fonts, radius, bands, ink } from "./src/palette.mjs";
import { resolved, contrast } from "./src/lib.mjs";

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, "dist");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const version = process.env.BANDSTAND_VERSION || pkg.version;
const repository = process.env.BANDSTAND_REPOSITORY || pkg.repository?.url || pkg.repository || null;
const license = readFileSync(join(ROOT, "LICENSE"), "utf8");

const targets = {
  css: "./targets/css.mjs", // plain CSS variables + Tailwind v4
  vscode: "./targets/vscode.mjs",
  zed: "./targets/zed.mjs",
  t3code: "./targets/t3code.mjs",
  android: "./targets/android.mjs", // Kotlin constants, colour resources, and fonts
  terminals: "./targets/terminals.mjs",
  refind: "./targets/refind.mjs",
  preview: "./targets/preview.mjs", // dist/preview.html: palette swatches and samples
  shadcn: "./targets/shadcn.mjs", // registry.json at the repo root (committed)
  tokens: null, // resolved palette as JSON, for anything else
};

const tokens = () => [{
  path: "tokens.json",
  content: JSON.stringify({ ...meta, version, fonts, radius, bands, ink, light: resolved("light"), dark: resolved("dark") }, null, 2) + "\n",
}];

// Warn about syntax/terminal colours that would be hard to read.
function checkContrast() {
  const problems = [];
  for (const mode of ["light", "dark"]) {
    const { ui, syntax, ansi } = resolved(mode);
    for (const [k, v] of Object.entries(syntax)) {
      const min = k === "comment" || k === "punctuation" ? 3 : 4.5;
      const r = contrast(v, ui.background);
      if (r < min) problems.push(`${mode} syntax.${k} ${v} is ${r.toFixed(2)}:1 on background (want ${min})`);
    }
    const termBg = mode === "dark" ? ui.readout : ui.background;
    for (const [k, v] of Object.entries(ansi)) {
      if (k === "black" || k === "white" || k === "brightWhite") continue;
      const r = contrast(v, termBg);
      if (r < 3) problems.push(`${mode} ansi.${k} ${v} is ${r.toFixed(2)}:1 on the terminal (want 3)`);
    }
  }
  for (const p of problems) console.warn("  contrast: " + p);
  return problems.length;
}

const args = process.argv.slice(2);
const strict = args.includes("--strict");
const wanted = args.filter((a) => !a.startsWith("--"));
const names = wanted.length ? wanted : Object.keys(targets);
for (const n of names) if (!(n in targets)) throw new Error(`Unknown target "${n}". Known: ${Object.keys(targets).join(", ")}`);

if (checkContrast() && strict) {
  console.error("Contrast problems found (--strict).");
  process.exit(1);
}
for (const name of names) {
  const files = targets[name] ? await (await import(targets[name])).default({ version, repository, license }) : tokens();
  if (!files) continue;
  const dirs = new Set(files.map((f) => f.path.split("/")[0]).filter((d) => !d.includes(".")));
  for (const d of dirs) rmSync(join(DIST, d), { recursive: true, force: true });
  for (const f of files) {
    const out = join(name === "shadcn" ? ROOT : DIST, f.path);
    if (name === "shadcn" && args.includes("--check-registry")) {
      if (readFileSync(out, "utf8") !== f.content) throw new Error("Stale registry.json. Run `node build.mjs shadcn`.");
      continue;
    }
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, f.content);
  }
  console.log(`  ${name}: ${files.length} file${files.length === 1 ? "" : "s"}`);
}
