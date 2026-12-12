// Colour helpers and the shared "semantic" layer that editor-style targets
// (VS Code, Zed, T3 Code) map from, so they all agree on what a sidebar,
// selection or diff colour is.
import { bands, modes, ink } from "./palette.mjs";

// ---------- colour maths ----------
const toRgb = (hex) => {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const toHex = (rgb) => "#" + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");

/** Blend a towards b. amount 0 = a, 1 = b. */
export const mix = (a, b, amount) => {
  const [x, y] = [toRgb(a), toRgb(b)];
  return toHex(x.map((v, i) => v + (y[i] - v) * amount));
};

/** Append an alpha channel (0..1) as #rrggbbaa. */
export const alpha = (hex, a) => hex.slice(0, 7) + Math.round(a * 255).toString(16).padStart(2, "0");

const luminance = (hex) => {
  const c = toRgb(hex).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
export const contrast = (a, b) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

// ---------- token resolution ----------
/** Resolve "@name" references against a mode's ui tokens. */
export const resolve = (value, ui) => {
  let v = value;
  for (let i = 0; i < 5 && typeof v === "string" && v.startsWith("@"); i++) v = ui[v.slice(1)];
  return v;
};
const resolveAll = (obj, ui) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, resolve(v, ui)]));

/** A mode with every reference resolved to a hex value. */
export const resolved = (mode) => {
  const { ui, ansi, syntax } = modes[mode];
  return { ui: resolveAll(ui, ui), ansi: resolveAll(ansi, ui), syntax: resolveAll(syntax, ui) };
};

/** A font stack as a CSS font-family value. */
export const font = (list) => list.map((f) => (/\s/.test(f) ? `"${f}"` : f)).join(", ");

// CSS gradients resolve their colours where they are applied.
export const bandsGradient = `linear-gradient(to right, ${bands.map((name, i) =>
  `var(--${name}) ${i * 100 / bands.length}% ${(i + 1) * 100 / bands.length}%`
).join(", ")})`;
export const graphPaperGradient = ["right", "bottom"].map((direction) =>
  `linear-gradient(to ${direction}, color-mix(in srgb, var(--grid-line) 23%, transparent) 1px, transparent 1px)`
).join(", ");

// ---------- semantic roles ----------
/** Editor-oriented roles for one mode, derived from the canonical palette. */
export function semantic(mode) {
  const { ui, ansi, syntax } = resolved(mode);
  const dark = mode === "dark";
  const bg = ui.background;
  return {
    mode, dark, ui, ansi, syntax, ink,

    bg,
    fg: ui.foreground,
    fgMuted: ui["muted-foreground"],
    fgSubtle: mix(ui["muted-foreground"], bg, 0.35), // placeholders, line numbers
    fgDisabled: mix(ui["muted-foreground"], bg, 0.55),

    // Surfaces, lowest to highest.
    sunken: dark ? mix(bg, "#000000", 0.125) : ui["panel-alt"], // sidebars, title/status bars
    surface: ui.card,
    raised: ui.popover,
    hover: ui.muted,
    active: ui.accent,
    activeFg: ui["accent-foreground"],
    hero: ui.hero,

    border: ui.border, // strong: inputs, focused things
    borderSubtle: mix(ui.border, bg, 0.55), // dividers between panels
    outline: ui.outline,
    shadow: ui.shadow,
    focus: ui.ring,
    link: ui.link,

    // Primary actions: buttons, badges and other filled controls.
    accent: ui.primary,
    accentFg: ui["primary-foreground"],
    accentHover: dark ? mix(ui.primary, "#ffffff", 0.15) : mix(ui.primary, "#000000", 0.07),
    // Orange marks what is active: tab and panel borders, progress, peek views.
    indicator: ui.orange,
    accentText: dark ? ui.orange : ui.link, // orange that is readable as text
    cursor: dark ? ui.sun : ui.link,
    // Band colours when used as text/lines on bg (the light-mode fills are too pale).
    bandText: dark
      ? { orange: ui.orange, sun: ui.sun, pink: ui.pink, teal: ui.teal, purple: ui.purple }
      : { orange: syntax.keyword, sun: syntax.function, pink: syntax.type, teal: syntax.string, purple: syntax.number },
    // Text on a solid status fill (error/warning/success badges).
    onStatus: dark ? ink.ink : ui.card,
    secondary: ui.secondary,
    secondaryFg: ui["secondary-foreground"],

    selection: dark ? alpha(ui.accent, 0.85) : alpha(ui.accent, 0.75),
    selectionInactive: alpha(ui.accent, 0.45),
    lineHighlight: alpha(ui.muted, dark ? 0.55 : 0.6),
    wordHighlight: alpha(ui.purple, 0.25),
    findMatch: alpha(ui.sun, dark ? 0.35 : 0.55),
    findMatchActive: alpha(ui.orange, dark ? 0.55 : 0.6),

    // Status text colours (readable on bg) and their tinted surfaces.
    error: ui.destructive,
    warning: ansi.yellow,
    success: ui.positive,
    info: ansi.blue,
    errorSurface: mix(ui.destructive, bg, dark ? 0.78 : 0.82),
    warningSurface: mix(ui.sun, bg, dark ? 0.78 : 0.55),
    successSurface: ui["positive-fill"],
    infoSurface: mix(ui.purple, bg, dark ? 0.75 : 0.6),

    // Version control.
    added: dark ? ui.teal : ansi.brightGreen,
    modified: ansi.yellow,
    deleted: ui.destructive,
    renamed: ansi.blue,
    conflict: dark ? ui.orange : ansi.brightRed,
    ignored: mix(ui["muted-foreground"], bg, 0.45),

    // Integrated terminals use the dark readout panel in both editor modes.
    term: {
      bg: ui.readout,
      fg: ui["readout-ink"],
      cursor: ui.sun,
      selection: alpha(modes.dark.ui.accent, 0.9),
      ansi: resolved("dark").ansi,
    },
  };
}
