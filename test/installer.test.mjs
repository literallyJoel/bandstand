import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "jsonc-parser";

const root = fileURLToPath(new URL("../", import.meta.url));

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), "bandstand-test-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const config = join(home, "config");
  const appData = join(home, "app-data");
  const bin = join(home, "bin");
  const zed = process.platform === "win32" ? join(appData, "Zed") : join(config, "zed");
  const ghostty = join(config, "ghostty");
  const settings = join(zed, "settings.json");
  const original = '{\n  // Keep this comment\n  "theme": { "mode": "dark", "light": "Old Light", "dark": "Old Dark" },\n  "buffer_font_size": 16,\n}\n';
  mkdirSync(zed, { recursive: true });
  mkdirSync(ghostty, { recursive: true });
  mkdirSync(bin);
  writeFileSync(settings, original);
  const run = (...args) => spawnSync(process.execPath, [join(root, "install.mjs"), ...args], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...process.env,
      HOME: home, USERPROFILE: home, APPDATA: appData, XDG_CONFIG_HOME: config, XDG_DATA_HOME: join(home, "data"),
      T3CODE_HOME: join(home, ".t3"), KITTY_CONFIG_DIRECTORY: join(config, "kitty"), WEZTERM_CONFIG_FILE: "",
      PATH: [bin, process.env.PATH].join(delimiter),
    },
  });
  return { run, home, bin, config, zed, ghostty, settings, original };
}

test("installer requires a terminal or an explicit selection and only installs selected apps", (t) => {
  const { run, zed, ghostty, settings, original } = fixture(t);
  const theme = join(zed, "themes", "bandstand.json");

  const implicit = run();
  assert.equal(implicit.status, 1);
  assert.match(implicit.stderr, /A terminal is required/);
  assert.ok(!existsSync(theme));

  const explicit = run("--copy", "zed");
  assert.equal(explicit.status, 0, explicit.stderr);
  assert.ok(lstatSync(theme).isFile());
  assert.deepEqual(readFileSync(theme), readFileSync(join(root, "dist/zed/themes/bandstand.json")));
  assert.equal(readFileSync(settings, "utf8"), original);
  assert.ok(!existsSync(join(ghostty, "themes")));

  const retry = run("--copy", "zed");
  assert.equal(retry.status, 0, retry.stderr);
  assert.deepEqual(readdirSync(dirname(theme)), ["bandstand.json"]);
});

test("Zed activation preserves comments and mode and backs up previous settings", (t) => {
  const { run, zed, settings, original } = fixture(t);
  const result = run("--copy", "--activate", "zed");
  assert.equal(result.status, 0, result.stderr);
  const updated = readFileSync(settings, "utf8");
  assert.match(updated, /\/\/ Keep this comment/);
  assert.deepEqual(parse(updated, [], { allowTrailingComma: true }), {
    theme: { mode: "dark", light: "Bandstand Light", dark: "Bandstand Dark" },
    buffer_font_size: 16,
  });
  const backups = readdirSync(zed).filter((name) => name.endsWith(".bak"));
  assert.equal(backups.length, 1);
  assert.equal(readFileSync(join(zed, backups[0]), "utf8"), original);
  assert.match(result.stdout, /Zed — installed and selected/);
  assert.match(result.stdout, /Backups saved\n/);
  assert.ok(result.stdout.includes(join(zed, backups[0])));
});

test("Ghostty activation puts the managed configuration after existing includes", { skip: process.platform === "win32" }, (t) => {
  const { run, ghostty } = fixture(t);
  const config = join(ghostty, "config");
  const original = "# Keep this comment\nconfig-file = work.conf\nfont-size = 13\n";
  writeFileSync(config, original);
  const args = ["--copy", "--activate", "ghostty"];

  const result = run(...args);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(config, "utf8"), original + "config-file = bandstand-theme.conf\n");
  assert.equal(readFileSync(join(ghostty, "bandstand-theme.conf"), "utf8"), "theme = light:Bandstand Light,dark:Bandstand Dark\n");
  const retry = run(...args);
  assert.equal(retry.status, 0, retry.stderr);
  assert.equal(readdirSync(ghostty).filter((name) => name.endsWith(".bak")).length, 1);
});

test("Alacritty activation keeps other imports and updates an existing Bandstand import", (t) => {
  const { run, zed } = fixture(t);
  const config = join(dirname(zed), "alacritty");
  mkdirSync(config);
  const path = join(config, "alacritty.toml");
  writeFileSync(path, '[general]\nimport = [\n  "work.toml", # keep my work theme\n]\n[window]\nopacity = 0.9\n');
  for (const mode of ["light", "dark"]) {
    const result = run("--copy", "--activate", "--appearance", mode, "alacritty");
    assert.equal(result.status, 0, result.stderr);
    const updated = readFileSync(path, "utf8");
    assert.match(updated, new RegExp(`bandstand-${mode}\\.toml`));
    assert.equal(updated.match(/bandstand-(light|dark)\.toml/g).length, 1);
    assert.match(updated, /"work\.toml", # keep my work theme/);
    assert.match(updated, /opacity = 0\.9/);
  }
});

test("WezTerm activation is repeatable and leaves unsupported configs with accurate instructions", (t) => {
  const { run, ghostty } = fixture(t);
  const config = join(dirname(ghostty), "wezterm");
  mkdirSync(config);
  const path = join(config, "wezterm.lua");
  writeFileSync(path, '-- keep my font\nlocal config = { font_size = 13 }\nreturn config\n');
  for (const mode of ["light", "dark"]) {
    const result = run("--copy", "--activate", "--appearance", mode, "wezterm");
    assert.equal(result.status, 0, result.stderr);
    const updated = readFileSync(path, "utf8");
    assert.match(updated, new RegExp(`Bandstand ${mode === "light" ? "Light" : "Dark"}`));
    assert.equal(updated.match(/Bandstand installer/g).length, 1);
    assert.match(updated, /-- keep my font\nlocal config = \{ font_size = 13 \}/);
  }
  const custom = '-- project config is returned from another entry point\nif true then return require("local-config") end\n';
  writeFileSync(path, custom);
  const result = run("--copy", "--activate", "wezterm");
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Next steps\n/);
  assert.match(result.stdout, /color_scheme_dirs.*Bandstand Dark/);
  assert.match(result.stderr, /needs a manual edit/);
  assert.equal(readFileSync(path, "utf8"), custom);
  assert.ok(existsSync(join(config, "colors", "bandstand-dark.toml")));
});

test("Kitty activation changes only the managed include and keeps both themes installed", { skip: process.platform === "win32" }, (t) => {
  const { run, ghostty } = fixture(t);
  const config = join(dirname(ghostty), "kitty");
  mkdirSync(config);
  const path = join(config, "kitty.conf");
  const original = "# Keep my settings\ninclude local.conf\n";
  writeFileSync(path, original + "include themes/bandstand-dark.conf\n");
  const result = run("--copy", "--activate", "--appearance", "light", "kitty");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(path, "utf8"), original + "include themes/bandstand-light.conf\n");
  for (const mode of ["light", "dark"]) assert.ok(existsSync(join(config, "themes", `bandstand-${mode}.conf`)));
});

test("VS Code uses its install CLI and updates user themes without changing automatic appearance", { skip: process.platform === "win32" }, (t) => {
  const { run, home, bin, config } = fixture(t);
  const editor = process.platform === "darwin" ? join(home, "Library", "Application Support", "Code") : join(config, "Code");
  const user = join(editor, "User");
  mkdirSync(user, { recursive: true });
  const settings = join(user, "settings.json");
  writeFileSync(settings, '{\n  // Keep appearance settings\n  "window.autoDetectColorScheme": true,\n}\n');
  writeFileSync(join(bin, "code"), '#!/bin/sh\nprintf "%s\\n" "$@" > "$HOME/code-args"\n', { mode: 0o755 });
  const result = run("--copy", "--activate", "--appearance", "light", "code");
  assert.equal(result.status, 0, result.stderr);
  assert.match(readFileSync(join(home, "code-args"), "utf8"), /^--install-extension\n.*bandstand\.vsix\n--force\n$/);
  const updated = readFileSync(settings, "utf8");
  assert.match(updated, /\/\/ Keep appearance settings/);
  assert.deepEqual(parse(updated, [], { allowTrailingComma: true }), {
    "window.autoDetectColorScheme": true,
    "workbench.colorTheme": "Bandstand Light",
    "workbench.preferredLightColorTheme": "Bandstand Light",
    "workbench.preferredDarkColorTheme": "Bandstand Dark",
  });
});

test("T3 Code publishes the theme before requesting activation in the same environment", { skip: process.platform === "win32" }, (t) => {
  const { run, home, bin } = fixture(t);
  writeFileSync(join(bin, "t3"), '#!/bin/sh\ntest -f "$4/userdata/themes/bandstand.json" || exit 1\nprintf "%s\\n" "$@" > "$HOME/t3-args"\n', { mode: 0o755 });
  const result = run("--copy", "--activate", "t3code");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(readFileSync(join(home, "t3-args"), "utf8").trim().split("\n"),
    ["theme", "set", "--base-dir", join(home, ".t3"), "bandstand"]);
});
