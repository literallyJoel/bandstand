// Installs themes for supported apps detected locally, plus the bundled fonts.
//   node install.mjs               install all detected themes and the fonts
//   node install.mjs zed ghostty   install only the Zed and Ghostty themes
//
// Config-file themes are symlinked into dist/, so `npm run build` updates them
// in place. T3 Code gets a copy (it manages its own themes folder) and VS Code
// gets the .vsix, so re-run this after a rebuild for those two.
import { existsSync, lstatSync, mkdirSync, renameSync, symlinkSync, copyFileSync, readdirSync, unlinkSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { homedir, platform } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, "dist");
const HOME = homedir();
const mac = platform() === "darwin";
const cfg = (...p) => join(HOME, ".config", ...p);

const has = (cmd) => {
  try {
    execFileSync(process.platform === "win32" ? "where" : "which", [cmd], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};

/** Put src at dest, moving aside anything that isn't already ours. */
function place(src, dest, { copy = false } = {}) {
  mkdirSync(dirname(dest), { recursive: true });
  let stat = null;
  try { stat = lstatSync(dest); } catch {}
  if (stat?.isSymbolicLink() || (stat && readFileSync(dest).equals(readFileSync(src)))) unlinkSync(dest);
  else if (stat) {
    const bak = `${dest}.${Date.now()}.bak`;
    renameSync(dest, bak);
    console.log(`    moved the old file to ${bak}`);
  }
  copy ? copyFileSync(src, dest) : symlinkSync(src, dest);
  console.log(`    ${copy ? "copied" : "linked"} ${dest}`);
}
const placeAll = (dir, destDir) => readdirSync(join(DIST, dir)).forEach((f) => place(join(DIST, dir, f), join(destDir, f)));

const apps = {
  vscode: {
    detect: () => ["code", "codium", "cursor", "windsurf"].filter(has),
    run: (clis) => clis.forEach((cli) => {
      execFileSync(cli, ["--install-extension", join(DIST, "vscode/bandstand.vsix"), "--force"], { stdio: "ignore" });
      console.log(`    installed the extension with \`${cli}\``);
    }),
    then: 'Pick it with "Preferences: Color Theme" > Bandstand Dark / Light.',
  },
  zed: {
    detect: () => existsSync(cfg("zed")),
    run: () => place(join(DIST, "zed/themes/bandstand.json"), cfg("zed/themes/bandstand.json")),
    then: 'In settings.json: "theme": { "mode": "system", "light": "Bandstand Light", "dark": "Bandstand Dark" }',
  },
  t3code: {
    detect: () => existsSync(join(HOME, ".t3/userdata")),
    run: () => place(join(DIST, "t3code/bandstand.json"), join(HOME, ".t3/userdata/themes/bandstand.json"), { copy: true }),
    then: "Choose Bandstand in T3 Code's appearance settings.",
  },
  ghostty: {
    detect: () => has("ghostty") || existsSync(cfg("ghostty")),
    run: () => placeAll("ghostty", cfg("ghostty/themes")),
    then: "In the config: theme = light:Bandstand Light,dark:Bandstand Dark",
  },
  kitty: {
    detect: () => has("kitty") || existsSync(cfg("kitty")),
    run: () => placeAll("kitty", cfg("kitty/themes")),
    then: "In kitty.conf: include themes/bandstand-dark.conf",
  },
  alacritty: {
    detect: () => has("alacritty") || existsSync(cfg("alacritty")),
    run: () => placeAll("alacritty", cfg("alacritty/themes")),
    then: 'In alacritty.toml: [general] import = ["~/.config/alacritty/themes/bandstand-dark.toml"]',
  },
  wezterm: {
    detect: () => has("wezterm") || existsSync(cfg("wezterm")),
    run: () => placeAll("wezterm", cfg("wezterm/colors")),
    then: 'In wezterm.lua: config.color_scheme = "Bandstand Dark"',
  },
  fonts: {
    detect: () => true,
    run: () => {
      const dest = mac ? join(HOME, "Library/Fonts") : join(HOME, ".local/share/fonts/bandstand");
      for (const f of readdirSync(join(ROOT, "fonts"))) place(join(ROOT, "fonts", f), join(dest, f), { copy: true });
      if (!mac && has("fc-cache")) execFileSync("fc-cache", ["-f", dest]);
    },
    then: "Space Grotesk and Space Mono are now available to every app.",
  },
};

const wanted = process.argv.slice(2);
for (const n of wanted) if (!(n in apps)) throw new Error(`Unknown app "${n}". Known: ${Object.keys(apps).join(", ")}`);
if (!existsSync(join(DIST, "tokens.json"))) throw new Error("Nothing built yet: run `npm run build` first.");

for (const [name, app] of Object.entries(apps)) {
  if (wanted.length && !wanted.includes(name)) continue;
  const found = app.detect();
  if (!found || found.length === 0) {
    if (wanted.includes(name)) console.log(`${name}: not found on this machine, skipped`);
    continue;
  }
  console.log(name);
  app.run(found);
  console.log(`    -> ${app.then}`);
}
