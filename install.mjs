// Installs selected Bandstand themes from a local build or an extracted release.
import { cancel, intro, isCancel, log, multiselect, note, outro, select } from "@clack/prompts";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, lstatSync, readFileSync, readlinkSync, readdirSync, symlinkSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { activateAlacritty, activateEditor, activateWezTerm, activateZed, editJsonConfig, readConfig, replaceFile, setInclude, takeBackups, themes, writeConfig } from "./src/install-config.mjs";

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, "dist");
const HOME = homedir();
const mac = process.platform === "darwin";
const windows = process.platform === "win32";
const configHome = isAbsolute(process.env.XDG_CONFIG_HOME || "") ? process.env.XDG_CONFIG_HOME : join(HOME, ".config");
const appData = process.env.APPDATA || join(HOME, "AppData", "Roaming");
const cfg = (...parts) => join(configHome, ...parts);
const zedConfig = windows ? join(appData, "Zed") : cfg("zed");
const shortPaths = (message) => message.replaceAll(HOME + (windows ? "\\" : "/"), windows ? "~\\" : "~/");

let copyThemes = windows;

const macBundle = (name) => [join(HOME, "Applications", name + ".app"), join("/Applications", name + ".app")].find(existsSync);
const has = (command) => spawnSync(windows ? "where" : "which", [command], { stdio: "ignore" }).status === 0;
const detect = (command, config, bundle) => existsSync(config) || has(command) || (mac && Boolean(macBundle(bundle)));

function place(src, dest, copy = copyThemes) {
  const previous = lstatSync(dest, { throwIfNoEntry: false });
  if (previous?.isSymbolicLink() && !copy && readlinkSync(dest) === src) return;
  if (copy && previous?.isFile() && readFileSync(dest).equals(readFileSync(src))) return;
  replaceFile(dest, (next) => copy ? copyFileSync(src, next) : symlinkSync(src, next));
}

const placeAll = (dir, dest) => {
  for (const name of readdirSync(join(DIST, dir))) place(join(DIST, dir, name), join(dest, name));
};

const ghosttyConfig = cfg("ghostty");
const ghosttyTheme = "theme = light:Bandstand Light,dark:Bandstand Dark";

function activateGhostty() {
  const dirs = mac ? [ghosttyConfig, join(HOME, "Library", "Application Support", "com.mitchellh.ghostty")] : [ghosttyConfig];
  const existing = dirs.flatMap((dir) => ["config.ghostty", "config"].map((name) => join(dir, name))).filter(existsSync);
  const path = existing.at(-1) ?? join(ghosttyConfig, "config");
  // Ghostty loads included files after the main file, in include order.
  const filename = "bandstand-theme.conf";
  const theme = readConfig(join(dirname(path), filename));
  writeConfig(theme, ghosttyTheme + theme.eol);
  setInclude(path, `config-file = ${filename}`);
}

const applicationSupport = join(HOME, "Library", "Application Support");
const editorConfig = (name) => join(windows ? appData : mac ? applicationSupport : configHome, name, "User", "settings.json");

const t3Base = isAbsolute(process.env.T3CODE_HOME || "") ? process.env.T3CODE_HOME : join(HOME, ".t3");
const t3Data = join(t3Base, "userdata");
const t3Cli = () => {
  if (windows) return has("t3.exe") ? "t3.exe" : undefined;
  const local = join(t3Base, "bin", "t3");
  return has("t3") ? "t3" : existsSync(local) ? local : undefined;
};

const kittyConfig = isAbsolute(process.env.KITTY_CONFIG_DIRECTORY || "") ? process.env.KITTY_CONFIG_DIRECTORY : cfg("kitty");
const kittyTheme = (appearance) => `bandstand-${appearance}.conf`;
const kittyInclude = (appearance) => `include themes/${kittyTheme(appearance)}`;
function activateKitty(appearance) {
  const variants = [["light", "light"], ["dark", "dark"], ["no-preference", appearance]];
  if (variants.some(([mode]) => existsSync(join(kittyConfig, `${mode}-theme.auto.conf`)))) {
    for (const [mode, palette] of variants) {
      place(join(DIST, "kitty", kittyTheme(palette)), join(kittyConfig, `${mode}-theme.auto.conf`), true);
    }
  } else {
    setInclude(join(kittyConfig, "kitty.conf"), kittyInclude(appearance), [kittyInclude("light"), kittyInclude("dark")]);
  }
}

const alacrittyDir = windows ? join(appData, "alacritty") : cfg("alacritty");
const alacrittyUserPaths = windows ? [join(alacrittyDir, "alacritty.toml")] : [
  join(alacrittyDir, "alacritty.toml"),
  cfg("alacritty.toml"),
  join(HOME, ".config", "alacritty", "alacritty.toml"),
  join(HOME, ".alacritty.toml"),
];
const alacrittyConfig = () => alacrittyUserPaths.find(existsSync) ?? alacrittyUserPaths[0];
const alacrittyTheme = (appearance) => join(alacrittyDir, "themes", `bandstand-${appearance}.toml`);

const wezTermDir = cfg("wezterm");
const wezTermSchemes = join(wezTermDir, "colors");
const wezTermConfig = () => process.env.WEZTERM_CONFIG_FILE || [
  join(wezTermDir, "wezterm.lua"),
  join(HOME, ".config", "wezterm", "wezterm.lua"),
].find(existsSync) || join(HOME, ".wezterm.lua");

const localAppData = process.env.LOCALAPPDATA || join(HOME, "AppData", "Local");
const terminalDir = join(localAppData, "Microsoft", "Windows Terminal");
const terminalSettings = () => [
  ...["Microsoft.WindowsTerminal", "Microsoft.WindowsTerminalPreview"].map((name) =>
    join(localAppData, "Packages", name + "_8wekyb3d8bbwe", "LocalState", "settings.json")),
  join(terminalDir, "settings.json"),
].filter(existsSync);

const itermPresets = join(applicationSupport, "Bandstand", "iTerm2");

const editors = [
  ["code", "VS Code", "Visual Studio Code", "Code"],
  ["codium", "VSCodium", "VSCodium", "VSCodium"],
  ["cursor", "Cursor", "Cursor", "Cursor"],
  ["windsurf", "Windsurf", "Windsurf", "Windsurf"],
];

const apps = {
  ...Object.fromEntries(editors.map(([id, label, bundle, config]) => [id, {
    label,
    detect: () => {
      if (has(id)) return id;
      const app = mac && macBundle(bundle);
      const cli = app && join(app, "Contents", "Resources", "app", "bin", id);
      return cli && existsSync(cli) ? cli : false;
    },
    run: (cli) => {
      // Windows distributions expose a .cmd wrapper on PATH.
      const args = ["--install-extension", join(DIST, "vscode/bandstand.vsix"), "--force"];
      if (windows) {
        // Pass the archive path through the environment so cmd.exe does not parse it as commands.
        execFileSync(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", `${id} --install-extension "%BANDSTAND_VSIX%" --force`], {
          env: { ...process.env, BANDSTAND_VSIX: args[1] }, windowsVerbatimArguments: true, stdio: "pipe",
        });
      } else {
        execFileSync(cli, args, { stdio: "pipe" });
      }
    },
    activate: (appearance) => activateEditor(editorConfig(config), appearance),
    singleTheme: true,
    then: "Open Preferences: Color Theme and choose Bandstand Light or Bandstand Dark.",
  }])),
  zed: {
    label: "Zed",
    detect: () => detect("zed", zedConfig, "Zed"),
    run: () => place(join(DIST, "zed/themes/bandstand.json"), join(zedConfig, "themes", "bandstand.json")),
    activate: () => activateZed(join(zedConfig, "settings.json")),
    then: "Choose Bandstand Light or Bandstand Dark in Zed's theme selector.",
  },
  t3code: {
    label: "T3 Code",
    detect: () => detect("t3", t3Data, "T3 Code") || has("t3code") || Boolean(t3Cli()),
    run: () => place(join(DIST, "t3code/bandstand.json"), join(t3Data, "themes", "bandstand.json"), true),
    canActivate: () => Boolean(t3Cli()),
    activate: () => execFileSync(t3Cli(), ["theme", "set", "--base-dir", t3Base, "bandstand"], { stdio: "pipe" }),
    activationHint: "sets the local environment default",
    then: "Choose Bandstand in T3 Code's Appearance settings.",
  },
  ghostty: {
    label: "Ghostty",
    detect: () => !windows && detect("ghostty", ghosttyConfig, "Ghostty"),
    run: () => placeAll("ghostty", join(ghosttyConfig, "themes")),
    activate: activateGhostty,
    afterActivation: "Reload the configuration to apply the theme.",
    then: `Set ${ghosttyTheme} in your Ghostty configuration.`,
  },
  kitty: {
    label: "Kitty",
    detect: () => !windows && detect("kitty", kittyConfig, "kitty"),
    run: () => placeAll("kitty", join(kittyConfig, "themes")),
    activate: activateKitty,
    singleTheme: true,
    afterActivation: "Reload the configuration or open a new window.",
    then: () => `Add ${kittyInclude("dark")} (or use bandstand-light.conf) to ${join(kittyConfig, "kitty.conf")}.`,
  },
  alacritty: {
    label: "Alacritty",
    detect: () => detect("alacritty", alacrittyDir, "Alacritty") || alacrittyUserPaths.some(existsSync),
    run: () => placeAll("alacritty", join(alacrittyDir, "themes")),
    activate: (appearance) => {
      if (activateAlacritty(alacrittyConfig(), alacrittyTheme(appearance))) {
        return "Existing colour settings take precedence over imported colours.";
      }
    },
    singleTheme: true,
    afterActivation: "Reload the configuration if the new colours haven’t appeared.",
    then: (appearance) => `Add ${JSON.stringify(alacrittyTheme(appearance))} to general.import in ${alacrittyConfig()}.`,
  },
  wezterm: {
    label: "WezTerm",
    detect: () => detect("wezterm", wezTermDir, "WezTerm") || existsSync(wezTermConfig()),
    run: () => placeAll("wezterm", wezTermSchemes),
    activate: (appearance) => activateWezTerm(wezTermConfig(), appearance, wezTermSchemes),
    singleTheme: true,
    then: (appearance) => `In ${wezTermConfig()}, add ${JSON.stringify(wezTermSchemes)} to color_scheme_dirs and set color_scheme = ${JSON.stringify(themes[appearance])}.`,
  },
  "windows-terminal": {
    label: "Windows Terminal",
    detect: () => windows && (terminalSettings().length > 0 || has("wt")),
    run: () => {
      const schemes = JSON.parse(readFileSync(join(DIST, "windows-terminal", "schemes.json"), "utf8"));
      writeConfig(readConfig(join(terminalDir, "Fragments", "Bandstand", "schemes.json")), JSON.stringify({ schemes }, null, 2) + "\n");
    },
    canActivate: () => terminalSettings().length === 1,
    activate: () => editJsonConfig(terminalSettings()[0], (current) => {
      const profiles = current.profiles;
      if (profiles !== undefined && (!profiles || typeof profiles !== "object" || Array.isArray(profiles))) {
        throw new Error("This Windows Terminal settings file uses a profile format that needs manual activation.");
      }
      return [[["profiles", "defaults", "colorScheme"], themes]];
    }),
    afterActivation: "Per-profile colour schemes can override the profile defaults.",
    then: "In Windows Terminal, select Bandstand under the profile's Appearance settings.",
  },
  iterm2: {
    label: "iTerm2",
    detect: () => mac && Boolean(macBundle("iTerm") || macBundle("iTerm2")),
    run: () => {
      for (const name of readdirSync(join(DIST, "iterm2"))) place(join(DIST, "iterm2", name), join(itermPresets, name), true);
    },
    then: () => `In Profiles → Colors → Color Presets → Import, choose the .itermcolors files in ${itermPresets}.`,
  },
  fonts: {
    label: "Space Grotesk and Space Mono",
    detect: () => !windows,
    run: () => {
      const dataHome = isAbsolute(process.env.XDG_DATA_HOME || "") ? process.env.XDG_DATA_HOME : join(HOME, ".local", "share");
      const dest = mac ? join(HOME, "Library", "Fonts") : join(dataHome, "fonts", "bandstand");
      for (const name of readdirSync(join(ROOT, "fonts"))) place(join(ROOT, "fonts", name), join(dest, name), true);
      if (!mac && has("fc-cache")) execFileSync("fc-cache", ["-f", dest]);
    },
  },
};

async function install() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      all: { type: "boolean" },
      activate: { type: "boolean" },
      appearance: { type: "string" },
      copy: { type: "boolean" },
      help: { type: "boolean" },
    },
  });
  copyThemes = values.copy || windows;
  if (values.help) {
    console.log(`Usage: node install.mjs [--all | app ...] [--activate] [--appearance light|dark] [--copy]
With no app arguments, choose what to install in a terminal.
--all       Install every detected app and the bundled fonts where supported.
--activate  Also select Bandstand in apps that support automatic activation.
--appearance light|dark  Theme for apps that need one preset (default: dark).
--copy      Copy theme files for an installation independent of this folder.
Apps: ${Object.keys(apps).join(", ")}. Use vscode for all detected VS Code variants.`);
    return;
  }
  if (values.all && positionals.length) throw new Error("Use --all or name apps individually.");
  if (values.appearance !== undefined && !Object.hasOwn(themes, values.appearance)) {
    throw new Error("Use --appearance light or --appearance dark.");
  }
  const requested = [...new Set(positionals.flatMap((id) => id === "vscode" ? editors.map(([key]) => key) : id))];
  for (const id of requested) {
    if (!Object.hasOwn(apps, id)) throw new Error(`Unknown app "${id}". Run with --help for supported apps.`);
  }
  const interactive = !values.all && !requested.length;
  if (interactive && !(process.stdin.isTTY && process.stdout.isTTY)) {
    throw new Error("A terminal is required for the picker. Use --all or pass app names for unattended installation.");
  }
  if (!existsSync(join(DIST, "tokens.json"))) throw new Error("Themes are missing. Run npm run build in a checkout.");

  const detected = new Map(Object.entries(apps).flatMap(([id, app]) => {
    const found = app.detect();
    return found ? [[id, found]] : [];
  }));
  const available = [...detected.keys()];
  let selected = values.all ? available : requested.filter((id) => detected.has(id));
  if (interactive) {
    intro("Install Bandstand");
    if (!available.length) {
      outro("No supported apps were detected.");
      return;
    }
    selected = await multiselect({
      message: "Choose where to install Bandstand",
      options: available.map((id) => ({ value: id, label: apps[id].label, hint: id === "fonts" ? "optional fonts" : "detected" })),
      initialValues: available.filter((id) => id !== "fonts"),
    });
    if (isCancel(selected)) {
      cancel("Installation canceled. No app files were changed.");
      process.exitCode = 130;
      return;
    }
  } else {
    for (const id of requested.filter((id) => !detected.has(id))) {
      if (positionals.length === 1 && positionals[0] === "vscode" && selected.length) continue;
      console.warn(`Skipped ${apps[id].label}: app not detected.`);
    }
  }
  if (!selected.length) throw new Error("No supported apps were selected.");

  const eligible = selected.filter((id) => apps[id].activate && (apps[id].canActivate?.() ?? true));
  let activate = values.activate ? eligible : [];
  if (interactive && !values.activate && eligible.length) {
    activate = await multiselect({
      message: "Also set Bandstand as the active theme?",
      options: eligible.map((id) => ({ value: id, label: apps[id].label, hint: apps[id].activationHint ?? "updates app settings" })),
      required: false,
    });
    if (isCancel(activate)) {
      cancel("Installation canceled. No app files were changed.");
      process.exitCode = 130;
      return;
    }
  }
  let appearance = values.appearance ?? "dark";
  if (interactive && !values.appearance && activate.some((id) => apps[id].singleTheme)) {
    appearance = await select({
      message: "Choose a preset for apps that need one theme",
      options: Object.entries(themes).map(([value, label]) => ({ value, label })),
      initialValue: appearance,
    });
    if (isCancel(appearance)) {
      cancel("Installation canceled. No app files were changed.");
      process.exitCode = 130;
      return;
    }
  }

  let failed = 0;
  const nextSteps = [];
  const report = (type, message) => {
    if (interactive) log[type](shortPaths(message), { spacing: 0 });
    else if (type === "error") console.error(message);
    else console.log(message);
  };
  const section = (title, lines) => {
    if (!lines.length) return;
    if (interactive) note(lines.join("\n"), title);
    else console.log(`\n${title}\n${lines.join("\n")}`);
  };
  if (interactive) log.step("Installation results");
  for (const id of selected) {
    const app = apps[id];
    const addNextStep = () => {
      const message = typeof app.then === "function" ? app.then(appearance) : app.then;
      if (message) nextSteps.push(`${app.label} — ${message}`);
    };
    try {
      app.run(detected.get(id));
    } catch (error) {
      failed++;
      report("error", `${app.label} — installation failed\n${error.stderr?.toString().trim() || error.message}`);
      continue;
    }
    if (!activate.includes(id)) {
      report("success", `${app.label} — installed`);
      addNextStep();
      continue;
    }
    try {
      const warning = app.activate(appearance);
      report("success", `${app.label} — installed and selected`);
      if (typeof warning === "string" && warning) nextSteps.push(`${app.label} — ${warning}`);
      if (app.afterActivation) nextSteps.push(`${app.label} — ${app.afterActivation}`);
    } catch (error) {
      failed++;
      report("error", `${app.label} — installed, activation failed\n${error.stderr?.toString().trim() || error.message}`);
      addNextStep();
    }
  }
  section("Next steps", nextSteps);
  const backups = takeBackups();
  section("Backups saved", interactive ? backups.map(shortPaths) : backups);
  if (failed) process.exitCode = 1;
  if (interactive) outro(failed ? "Installation finished with errors." : "Bandstand is ready.");
}

try {
  await install();
} catch (error) {
  console.error(`Bandstand: ${error.message}`);
  process.exitCode = 1;
}
