// Plain CSS custom properties and a Tailwind v4 theme on top of them.
import { meta, fonts, radius, bands, ink, modes } from "../src/palette.mjs";

const HEADER = `/* ${meta.name}: generated from src/palette.mjs. Do not edit by hand. */\n`;
const font = (list) => list.map((f) => (/\s/.test(f) ? `"${f}"` : f)).join(", ");
const value = (v) => (v.startsWith("@") ? `var(--${v.slice(1)})` : v);
// --bands and --graph-paper reference other variables, so they are repeated in
// every block: a var() is resolved where it is declared, not where it is used.
const derived =
  `  --bands: linear-gradient(to right, ${bands.map((b, i) => `var(--${b}) ${i * 25}% ${(i + 1) * 25}%`).join(", ")});\n` +
  `  --graph-paper: linear-gradient(to right, color-mix(in srgb, var(--grid-line) 23%, transparent) 1px, transparent 1px), ` +
  `linear-gradient(to bottom, color-mix(in srgb, var(--grid-line) 23%, transparent) 1px, transparent 1px);\n`;
const block = (selector, mode, extra = "") =>
  `${selector} {\n  color-scheme: ${mode};\n${extra}` +
  Object.entries(modes[mode].ui).map(([k, v]) => `  --${k}: ${value(v)};`).join("\n") +
  "\n" + derived + "}\n";

const shared =
  `  --radius: ${radius};\n` +
  `  --font-sans: ${font(fonts.sans)};\n` +
  `  --font-mono: ${font(fonts.mono)};\n` +
  Object.entries(ink).map(([k, v]) => `  --${k}: ${v};`).join("\n") + "\n";

// Light by default; dark with class="dark" or data-theme="dark" on any ancestor.
const vars =
  block(`:root, [data-theme="light"]`, "light", shared) + "\n" +
  block(`.dark, [data-theme="dark"]`, "dark");

// Same, but follows the OS unless a class/attribute forces a mode.
const auto =
  vars + "\n" +
  `@media (prefers-color-scheme: dark) {\n` +
  block(`:root:not(.light):not([data-theme="light"])`, "dark").replace(/^/gm, "  ").trimEnd() +
  "\n}\n";

const colourNames = [...Object.keys(modes.light.ui), ...Object.keys(ink)];

const tailwind = `${HEADER}/* Tailwind v4. Use: @import "tailwindcss"; @import "<path>/bandstand.css"; */

${vars}
@custom-variant dark (&:where(.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *));

@theme inline {
  --font-sans: ${font(fonts.sans)};
  --font-mono: ${font(fonts.mono)};
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
  --shadow-hard-sm: 2px 2px var(--shadow);
  --shadow-hard: 3px 3px var(--shadow);
${colourNames.map((k) => `  --color-${k}: var(--${k});`).join("\n")}
}

@layer base {
  *, ::before, ::after { border-color: var(--border); }
}

/* Graph-paper background and four-colour stripe. */
@utility bg-graph-paper {
  background-image: var(--graph-paper);
  background-size: 24px 24px;
}
@utility bands-top {
  background-image: var(--bands);
  background-size: 100% 0.35rem;
  background-repeat: no-repeat;
}
`;

export default () => [
  { path: "css/bandstand.css", content: HEADER + vars },
  { path: "css/bandstand.auto.css", content: HEADER + auto },
  { path: "tailwind/bandstand.css", content: tailwind },
];
