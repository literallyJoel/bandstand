// Terminal emulator colour schemes. Dark is the readout panel; light is cream.
import { meta, ink } from "../src/palette.mjs";
import { resolved, semantic } from "../src/lib.mjs";

const ANSI = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const scheme = (mode) => {
  const { ui, ansi } = resolved(mode);
  const dark = mode === "dark";
  return {
    title: `${meta.name} ${cap(mode)}`,
    file: `${meta.slug}-${mode}`,
    bg: dark ? ui.readout : ui.background,
    fg: dark ? ui["readout-ink"] : ui.foreground,
    cursor: semantic(mode).cursor,
    cursorText: dark ? ink.ink : ui.card,
    selBg: ui.accent,
    selFg: ui["accent-foreground"],
    normal: ANSI.map((c) => ansi[c]),
    bright: ANSI.map((c) => ansi[`bright${cap(c)}`]),
  };
};

const ghostty = (s) =>
  `# ${s.title}\nbackground = ${s.bg}\nforeground = ${s.fg}\ncursor-color = ${s.cursor}\ncursor-text = ${s.cursorText}\n` +
  `selection-background = ${s.selBg}\nselection-foreground = ${s.selFg}\n` +
  [...s.normal, ...s.bright].map((c, i) => `palette = ${i}=${c}`).join("\n") + "\n";

const kitty = (s) =>
  `# ${s.title}\nforeground ${s.fg}\nbackground ${s.bg}\ncursor ${s.cursor}\ncursor_text_color ${s.cursorText}\n` +
  `selection_foreground ${s.selFg}\nselection_background ${s.selBg}\nurl_color ${s.bright[4]}\n` +
  `active_tab_foreground ${ink.ink}\nactive_tab_background ${s.normal[3]}\ninactive_tab_foreground ${s.fg}\ninactive_tab_background ${s.bg}\n` +
  [...s.normal, ...s.bright].map((c, i) => `color${i} ${c}`).join("\n") + "\n";

const tomlList = (names, colors) => names.map((n, i) => `${n} = "${colors[i]}"`).join("\n");
const alacritty = (s) =>
  `# ${s.title}\n[colors.primary]\nbackground = "${s.bg}"\nforeground = "${s.fg}"\n\n` +
  `[colors.cursor]\ncursor = "${s.cursor}"\ntext = "${s.cursorText}"\n\n` +
  `[colors.selection]\nbackground = "${s.selBg}"\ntext = "${s.selFg}"\n\n` +
  `[colors.normal]\n${tomlList(ANSI, s.normal)}\n\n[colors.bright]\n${tomlList(ANSI, s.bright)}\n`;

const wezterm = (s) =>
  `[metadata]\nname = "${s.title}"\n\n[colors]\nforeground = "${s.fg}"\nbackground = "${s.bg}"\n` +
  `cursor_bg = "${s.cursor}"\ncursor_fg = "${s.cursorText}"\ncursor_border = "${s.cursor}"\n` +
  `selection_bg = "${s.selBg}"\nselection_fg = "${s.selFg}"\n` +
  `ansi = [${s.normal.map((c) => `"${c}"`).join(", ")}]\nbrights = [${s.bright.map((c) => `"${c}"`).join(", ")}]\n`;

const WT = ["black", "red", "green", "yellow", "blue", "purple", "cyan", "white"];
const windowsTerminal = (s) => ({
  name: s.title,
  background: s.bg,
  foreground: s.fg,
  cursorColor: s.cursor,
  selectionBackground: s.selBg,
  ...Object.fromEntries(WT.map((n, i) => [n, s.normal[i]])),
  ...Object.fromEntries(WT.map((n, i) => [`bright${cap(n)}`, s.bright[i]])),
});

const iterm = (s) => {
  const colour = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    return `\t<dict>\n\t\t<key>Alpha Component</key><real>1</real>\n\t\t<key>Blue Component</key><real>${b.toFixed(6)}</real>\n` +
      `\t\t<key>Color Space</key><string>sRGB</string>\n\t\t<key>Green Component</key><real>${g.toFixed(6)}</real>\n` +
      `\t\t<key>Red Component</key><real>${r.toFixed(6)}</real>\n\t</dict>`;
  };
  const entries = {
    ...Object.fromEntries([...s.normal, ...s.bright].map((c, i) => [`Ansi ${i} Color`, c])),
    "Background Color": s.bg, "Foreground Color": s.fg, "Bold Color": s.fg,
    "Cursor Color": s.cursor, "Cursor Text Color": s.cursorText,
    "Selection Color": s.selBg, "Selected Text Color": s.selFg, "Link Color": s.bright[4],
  };
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict>\n` +
    Object.entries(entries).map(([k, v]) => `\t<key>${k}</key>\n${colour(v)}`).join("\n") + "\n</dict>\n</plist>\n";
};

export default () => {
  const schemes = ["dark", "light"].map(scheme);
  return [
    ...schemes.flatMap((s) => [
      { path: `ghostty/${s.title}`, content: ghostty(s) },
      { path: `kitty/${s.file}.conf`, content: kitty(s) },
      { path: `alacritty/${s.file}.toml`, content: alacritty(s) },
      { path: `wezterm/${s.file}.toml`, content: wezterm(s) },
      { path: `iterm2/${s.title}.itermcolors`, content: iterm(s) },
    ]),
    { path: "windows-terminal/schemes.json", content: JSON.stringify(schemes.map(windowsTerminal), null, 2) + "\n" },
  ];
};
