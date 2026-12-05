// Packages dist/ into release assets, one per format, in release/.
//   node release.mjs
// Run `npm run build` first. Env: BANDSTAND_VERSION names the files (default:
// package.json's version).
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { zip } from "./src/zip.mjs";

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, "dist");
const OUT = join(ROOT, "release");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const version = process.env.BANDSTAND_VERSION || pkg.version;
const name = (s, ext) => `bandstand-${s}-${version}.${ext}`;

/** Every file under dir, as zip entries named `prefix/<relative path>`. */
const walk = (dir, prefix) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return walk(p, `${prefix}/${f}`);
    return [{ name: `${prefix}/${f}`.replace(/^\//, ""), data: readFileSync(p) }];
  });
const file = (path, as = path) => ({ name: as, data: readFileSync(join(ROOT, path)) });
const legal = (prefix = "") => [file("LICENSE", `${prefix}LICENSE`), file("NOTICE", `${prefix}NOTICE`)];

const archives = {
  [name("zed", "zip")]: walk(join(DIST, "zed"), "bandstand"),
  [name("css", "zip")]: [
    ...walk(join(DIST, "css"), "css"),
    ...walk(join(DIST, "tailwind"), "tailwind"),
    { name: "tokens.json", data: readFileSync(join(DIST, "tokens.json")) },
    ...legal(),
  ],
  [name("terminals", "zip")]: [
    ...["ghostty", "kitty", "alacritty", "wezterm", "iterm2", "windows-terminal"].flatMap((d) => walk(join(DIST, d), d)),
    ...legal(),
  ],
  // font.png is a bitmap of Space Mono, so the OFL travels with it (see NOTICE).
  [name("refind", "zip")]: [
    ...walk(join(DIST, "refind/bandstand"), "bandstand"),
    ...legal("bandstand/"),
    file("fonts/OFL.txt", "bandstand/OFL.txt"),
  ],
  [name("android", "zip")]: [...walk(join(DIST, "android"), ""), ...legal("licenses/bandstand-")],
  [name("fonts", "zip")]: walk(join(ROOT, "fonts"), "fonts"),
  // Everything, plus the installer: unzip and run `node install.mjs`.
  [`bandstand-${version}.zip`]: [
    ...walk(DIST, "dist"),
    ...walk(join(ROOT, "fonts"), "fonts"),
    ...walk(join(ROOT, "docs/screenshots"), "docs/screenshots"),
    ...["install.mjs", "package.json", "README.md", "LICENSE", "NOTICE"].map((f) => file(f)),
  ],
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const [file, entries] of Object.entries(archives)) writeFileSync(join(OUT, file), zip(entries));
copyFileSync(join(DIST, "vscode/bandstand.vsix"), join(OUT, name("vscode", "vsix")));
copyFileSync(join(DIST, "t3code/bandstand.json"), join(OUT, name("t3code", "json")));

const sums = readdirSync(OUT)
  .map((f) => `${createHash("sha256").update(readFileSync(join(OUT, f))).digest("hex")}  ${f}`)
  .join("\n");
writeFileSync(join(OUT, "SHA256SUMS"), sums + "\n");

for (const f of readdirSync(OUT)) console.log(`  ${relative(ROOT, join(OUT, f))}`);
