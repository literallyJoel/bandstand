// Packages dist/ into release assets, one per format, in release/.
//   node release.mjs
// Run `npm run build` first. Env: BANDSTAND_VERSION names the files (default:
// package.json's version).
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { zip } from "./src/zip.mjs";

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, "dist");
const OUT = join(ROOT, "release");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const version = process.env.BANDSTAND_VERSION || pkg.version;
const name = (s, ext) => `bandstand-${s}-${version}.${ext}`;
const bootstraps = ["install.sh", "install.ps1"];

/** Every file under dir, as zip entries named `prefix/<relative path>`. */
const walk = (dir, prefix) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return walk(p, `${prefix}/${f}`);
    return [{ name: `${prefix}/${f}`.replace(/^\//, ""), data: readFileSync(p) }];
  });
const file = (path, as = path) => ({ name: as, data: readFileSync(join(ROOT, path)) });
const legal = (prefix = "") => [file("LICENSE", `${prefix}LICENSE`), file("NOTICE", `${prefix}NOTICE`)];

// Keep the release installer self-contained. Dependencies are needed at build time only.
const installer = buildSync({
  absWorkingDir: ROOT,
  entryPoints: ["install.mjs"],
  bundle: true,
  platform: "node",
  mainFields: ["module", "main"],
  format: "esm",
  target: "node22",
  write: false,
  metafile: true,
});
const bundledPackages = new Map();
for (const input of Object.keys(installer.metafile.inputs)) {
  const modulePath = input.split("node_modules/").at(-1);
  if (modulePath === input) continue;
  const name = modulePath.split("/").slice(0, modulePath.startsWith("@") ? 2 : 1).join("/");
  const folder = input.slice(0, input.lastIndexOf("node_modules/")) + "node_modules/" + name;
  bundledPackages.set(folder, name);
}
const installerLicences = [...bundledPackages].flatMap(([folder, name]) =>
  readdirSync(join(ROOT, folder))
    .filter((f) => /^(licen[cs]e|notice)(\.|$)/i.test(f))
    .map((f) => file(`${folder}/${f}`, `licenses/installer/${name}/${f}`)),
);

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
    { name: "install.mjs", data: installer.outputFiles[0].contents },
    ...installerLicences,
    ...[...bootstraps, "package.json", "README.md", "LICENSE", "NOTICE"].map((f) => file(f)),
  ],
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const [file, entries] of Object.entries(archives)) writeFileSync(join(OUT, file), zip(entries));
for (const bootstrap of bootstraps) copyFileSync(join(ROOT, bootstrap), join(OUT, bootstrap));
copyFileSync(join(DIST, "vscode/bandstand.vsix"), join(OUT, name("vscode", "vsix")));
copyFileSync(join(DIST, "t3code/bandstand.json"), join(OUT, name("t3code", "json")));

const sums = readdirSync(OUT)
  .map((f) => `${createHash("sha256").update(readFileSync(join(OUT, f))).digest("hex")}  ${f}`)
  .join("\n");
writeFileSync(join(OUT, "SHA256SUMS"), sums + "\n");

for (const f of readdirSync(OUT)) console.log(`  ${relative(ROOT, join(OUT, f))}`);
