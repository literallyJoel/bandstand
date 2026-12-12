// The generated files in dist/: valid for the app that reads them.
// Run `npm run build` first (`npm test` does).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";
import { buildSync } from "esbuild";
import { ink, modes, radius } from "../src/palette.mjs";
import { contrast } from "../src/lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const read = (p) => readFileSync(join(DIST, p), "utf8");
const json = (p) => JSON.parse(read(p));
const COLOUR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

const assertColours = (obj, where) => {
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === "string") assert.match(v, COLOUR, `${where}: ${k} = ${v}`);
  }
};

/** List and read the entries of a (stored or deflated) zip. */
function unzip(buf) {
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.ok(end >= 0, "zip end record");
  const count = buf.readUInt16LE(end + 10);
  let p = buf.readUInt32LE(end + 16);
  const files = {};
  for (let i = 0; i < count; i++) {
    assert.equal(buf.readUInt32LE(p), 0x02014b50, "central directory entry");
    const method = buf.readUInt16LE(p + 10), packed = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extra = buf.readUInt16LE(p + 30), comment = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + packed);
    files[name] = method === 0 ? raw : inflateRawSync(raw);
    p += 46 + nameLen + extra + comment;
  }
  return files;
}

test("every JSON file parses", () => {
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
  const files = walk(DIST).filter((f) => f.endsWith(".json"));
  assert.ok(files.length > 5);
  for (const f of files) assert.doesNotThrow(() => JSON.parse(readFileSync(f, "utf8")), f);
});

test("VS Code: manifest, themes and .vsix", () => {
  const pkg = json("vscode/package.json");
  assert.equal(pkg.contributes.themes.length, 2);
  for (const t of pkg.contributes.themes) {
    assert.ok(["vs", "vs-dark"].includes(t.uiTheme));
    const theme = json(join("vscode", t.path));
    assertColours(theme.colors, t.path);
    assert.ok(Object.keys(theme.colors).length > 150, "colour coverage");
    for (const rule of theme.tokenColors) {
      assert.ok(rule.scope.length, `${rule.name} has scopes`);
      if (rule.settings.foreground) assert.match(rule.settings.foreground, COLOUR, rule.name);
    }
    assertColours(theme.semanticTokenColors, `${t.path} semanticTokenColors`);
  }
  const vsix = unzip(readFileSync(join(DIST, "vscode/bandstand.vsix")));
  for (const f of ["[Content_Types].xml", "extension.vsixmanifest", "extension/package.json", "extension/LICENSE.txt", "extension/README.md"]) {
    assert.ok(f in vsix, `vsix contains ${f}`);
  }
  for (const t of pkg.contributes.themes) assert.ok(`extension/${t.path.replace("./", "")}` in vsix, t.path);
  const manifest = vsix["extension.vsixmanifest"].toString();
  assert.match(manifest, new RegExp(`Id="${pkg.name}" Version="${pkg.version}" Publisher="${pkg.publisher}"`));
});

test("Zed: extension manifest and theme family", () => {
  const toml = read("zed/extension.toml");
  for (const k of ["id", "name", "version", "schema_version", "authors", "description"]) assert.match(toml, new RegExp(`^${k} = `, "m"), k);
  assert.ok(existsSync(join(DIST, "zed/LICENSE")));
  const family = json("zed/themes/bandstand.json");
  assert.deepEqual(family.themes.map((t) => t.appearance).sort(), ["dark", "light"]);
  for (const t of family.themes) {
    const { players, syntax, ...style } = t.style;
    assertColours(style, t.name);
    for (const p of players) assertColours(p, `${t.name} player`);
    for (const [k, s] of Object.entries(syntax)) assert.match(s.color, COLOUR, `${t.name} syntax.${k}`);
    for (const k of ["background", "text", "editor.background", "terminal.background", "terminal.ansi.red"]) assert.ok(style[k], `${t.name} ${k}`);
  }
});

test("T3 Code: only known roles, all colours", () => {
  const ROLES = "canvas chrome toolbar toolbarForeground toolbarBorder toolbarControl toolbarControlForeground toolbarControlHover surface surfaceRaised surfaceOverlay text textMuted border input focus accent accentForeground secondary secondaryForeground muted mutedForeground placeholder secondaryLabel iconMuted error errorForeground errorSurface warning warningForeground warningSurface update updateForeground updateSurface accentSurface accentSurfaceForeground messageSurface messageForeground messageAction messageActionForeground messageActionHover codeBackground codeForeground searchMatchBackground searchMatchForeground searchMatchActiveBackground searchMatchActiveForeground sidebar sidebarForeground sidebarMutedForeground sidebarControlSurface sidebarRowHover sidebarRowActive sidebarRowSelected sidebarBorder terminalBackground terminalForeground terminalCursor terminalSelection terminalScrollbar terminalScrollbarHover".split(" ");
  const theme = json("t3code/bandstand.json");
  assert.ok(theme.name && ["light", "dark"].includes(theme.appearance));
  for (const set of [theme.colors, theme.variants.light]) {
    assert.deepEqual(Object.keys(set).sort(), [...ROLES].sort());
    assertColours(set, "t3code");
  }
  const light = theme.variants.light;
  assert.equal(light.codeBackground, light.canvas, "light syntax needs a light code background");
  assert.equal(light.codeForeground, light.text);
  assert.notEqual(light.terminalBackground, light.codeBackground, "the terminal keeps its dark readout");
  assert.ok(theme.css.length < 100_000, "css under T3 Code's limit");
  assert.doesNotMatch(theme.css, /@import|url\(/, "T3 Code css cannot load files");
});

test("T3 Code: status foregrounds are readable as text on its surfaces", () => {
  const theme = json("t3code/bandstand.json");
  for (const [mode, set] of [["dark", theme.colors], ["light", theme.variants.light]]) {
    // T3 Code sets toasts, alerts and the context counter in these colours.
    for (const role of ["errorForeground", "warningForeground", "updateForeground"]) {
      for (const surface of ["canvas", "surface", "surfaceRaised"]) {
        const ratio = contrast(set[role], set[surface]);
        assert.ok(ratio >= 4.5, `${mode} ${role} on ${surface}: ${ratio.toFixed(2)}:1 < 4.5`);
      }
    }
  }
});

test("terminals: 16 colours each", () => {
  for (const mode of ["Dark", "Light"]) {
    const m = mode.toLowerCase();
    assert.equal(read(`ghostty/Bandstand ${mode}`).match(/^palette = \d+=#[0-9a-f]{6}$/gm).length, 16);
    assert.equal(read(`kitty/bandstand-${m}.conf`).match(/^color\d+ #[0-9a-f]{6}$/gm).length, 16);
    assert.equal(read(`alacritty/bandstand-${m}.toml`).match(/^\w+ = "#[0-9a-f]{6}"$/gm).length, 16 + 6);
    const wez = read(`wezterm/bandstand-${m}.toml`);
    for (const k of ["ansi", "brights"]) assert.equal(JSON.parse(wez.match(new RegExp(`^${k} = (.*)$`, "m"))[1]).length, 8);
    assert.equal(read(`iterm2/Bandstand ${mode}.itermcolors`).match(/<key>Ansi \d+ Color<\/key>/g).length, 16);
  }
  for (const { name, ...colours } of json("windows-terminal/schemes.json")) assertColours(colours, name);
});

test("CSS defines every token in both modes", () => {
  const css = read("css/bandstand.css");
  const [light, dark] = css.split(/^\.dark/m);
  for (const k of Object.keys(modes.light.ui)) {
    assert.match(light, new RegExp(`--${k}: `), `light --${k}`);
    assert.match(dark, new RegExp(`--${k}: `), `dark --${k}`);
  }
});

test("Tailwind theme compiles and produces the Bandstand utilities", (t) => {
  // Inside the project so `@import "tailwindcss"` resolves from node_modules.
  const dir = mkdtempSync(join(ROOT, "node_modules", ".bandstand-tw-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "in.css"), `@import "tailwindcss";\n@import "${join(DIST, "tailwind/bandstand.css")}";\n@source "./index.html";\n`);
  writeFileSync(join(dir, "index.html"), `<div class="bg-background text-foreground bg-sun border-outline shadow-hard font-mono rounded-lg bg-graph-paper bands-top dark:bg-card"></div>`);
  const bin = join(ROOT, "node_modules/.bin/tailwindcss");
  execFileSync(bin, ["-i", join(dir, "in.css"), "-o", join(dir, "out.css")], { cwd: dir, stdio: "pipe" });
  const out = readFileSync(join(dir, "out.css"), "utf8");
  for (const cls of ["bg-background", "text-foreground", "bg-sun", "border-outline", "shadow-hard", "font-mono", "bg-graph-paper", "bands-top", "dark\\:bg-card"]) {
    assert.ok(out.includes(`.${cls}`), `utility .${cls}`);
  }
  assert.match(out, /--sun: #f9bf54/);
});

test("rEFInd: config and every image it references", { skip: !existsSync(join(DIST, "refind")) && "rEFInd not built" }, () => {
  const conf = read("refind/bandstand/theme.conf");
  for (const [, file] of conf.matchAll(/^\w+ themes\/bandstand\/(\S+\.png)$/gm)) {
    const png = readFileSync(join(DIST, "refind/bandstand", file));
    assert.ok(png.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), `${file} is a PNG`);
  }
});

test("Android: Kotlin constants and colour resources for both modes", () => {
  const kt = read("android/java/bandstand/Bandstand.kt");
  assert.match(kt, /^package bandstand$/m);
  for (const obj of ["Dark", "Light"]) {
    const body = kt.split(`object ${obj} {`)[1].split("\n    }")[0];
    for (const k of Object.keys(modes.dark.ui)) {
      assert.match(body, new RegExp(`const val ${k.toUpperCase().replace(/-/g, "_")}: Int = 0xFF[0-9A-F]{6}\\.toInt\\(\\)`), `${obj}.${k}`);
    }
  }
  assert.equal((kt.match(/\{/g) || []).length, (kt.match(/\}/g) || []).length, "balanced braces");
  for (const dir of ["values", "values-night"]) {
    const xml = read(`android/res/${dir}/bandstand_colors.xml`);
    const colours = [...xml.matchAll(/<color name="(bandstand_[a-z_]+)">#FF[0-9A-F]{6}<\/color>/g)];
    assert.equal(colours.length, Object.keys(modes.dark.ui).length + 3, dir);
    assert.equal((xml.match(/<color /g) || []).length, colours.length, `${dir}: every colour well-formed`);
  }
  for (const f of ["SpaceGrotesk-Variable.ttf", "SpaceMono-Regular.ttf", "SpaceMono-Bold.ttf", "OFL.txt"]) {
    assert.ok(existsSync(join(DIST, "android/assets/bandstand", f)), `${f} ships with the app`);
  }
});

const registry = JSON.parse(readFileSync(join(ROOT, "registry.json"), "utf8"));
const theme = registry.items.find((item) => item.name === "theme");

test("shadcn: the theme supplies Tailwind colours in both modes and shared defaults on :root", () => {
  assert.equal(theme.type, "registry:theme");
  const { light, dark } = theme.cssVars;
  assert.equal(light.radius, radius);
  assert.equal(light.ink, ink.ink);
  for (const [mode, vars] of Object.entries({ light, dark })) {
    for (const [name, colour] of Object.entries(json("tokens.json")[mode].ui)) {
      assert.equal(vars[name], colour, `${mode} --${name}`);
    }
  }
});

test("shadcn: each item declares the files and packages its bundle imports", () => {
  const items = new Map(registry.items.map((item) => [`literallyJoel/bandstand/${item.name}`, item]));
  assert.equal(items.size, registry.items.length, "duplicate registry item");
  const sources = registry.items.filter((item) => item.files);
  const { inputs } = buildSync({
    entryPoints: ["./registry/**/*.ts", "./registry/**/*.tsx"],
    bundle: true, packages: "external", metafile: true, write: false, outdir: "dist",
  }).metafile;

  const published = sources.flatMap((item) => item.files.map((file) => file.path));
  assert.deepEqual(published.sort(), Object.keys(inputs).sort(), "publish every registry source once");

  for (const item of sources) {
    const files = item.registryDependencies.flatMap((address) => {
      assert.ok(items.has(address), `${item.name}: missing dependency ${address}`);
      return items.get(address).files.map((file) => file.path);
    });
    const packages = ["react", ...item.dependencies];
    for (const file of item.files) {
      for (const { path, external } of inputs[file.path].imports) {
        const installed = external
          ? packages.some((pkg) => path === pkg || path.startsWith(pkg + "/"))
          : files.includes(path);
        assert.ok(installed, `${file.path}: missing dependency ${path}`);
      }
    }
  }
});

test("shadcn: Tailwind builds both background utilities with the stylesheet's gradients", async () => {
  const { compile } = await import("tailwindcss");
  const css = read("css/bandstand.css");
  for (const [name, variable] of [["bands-top", "bands"], ["bg-graph-paper", "graph-paper"]]) {
    const rule = `@utility ${name}`;
    const body = Object.entries(theme.css[rule]).map(([key, value]) => `${key}: ${value};`).join("\n");
    const compiler = await compile(`${rule} { ${body} }\n@tailwind utilities;`);
    const output = compiler.build([name]);
    const gradient = css.match(new RegExp(`--${variable}: ([^;]+);`))[1];
    assert.ok(output.includes(`background-image: ${gradient};`), name);
  }
});
