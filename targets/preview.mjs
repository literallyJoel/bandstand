// dist/preview.html shows UI swatches, code and terminal colours in both modes.
import { meta } from "../src/palette.mjs";
import { semantic } from "../src/lib.mjs";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// A tiny code sample, pre-tokenised as [syntax role, text].
const CODE = [
  [["comment", "// Bring the band in on the downbeat"]],
  [["keyword", "export async function "], ["function", "strikeUp"], ["punctuation", "("], ["parameter", "band"], ["punctuation", ": "], ["type", "Band"], ["punctuation", ", "], ["parameter", "tempo"], ["operator", " = "], ["number", "120"], ["punctuation", ") {"]],
  [["keyword", "  const "], ["variable", "bars"], ["operator", " = "], ["variable", "band"], ["punctuation", "."], ["property", "setlist"], ["punctuation", "."], ["function", "filter"], ["punctuation", "(("], ["parameter", "s"], ["punctuation", ") "], ["operator", "=>"], ["regexp", " /^march/i"], ["punctuation", "."], ["function", "test"], ["punctuation", "("], ["parameter", "s"], ["punctuation", "));"]],
  [["keyword", "  if "], ["punctuation", "("], ["variable", "bars"], ["punctuation", "."], ["property", "length"], ["operator", " === "], ["number", "0"], ["punctuation", ") "], ["keyword", "return "], ["constant", "null"], ["punctuation", ";"]],
  [["keyword", "  await "], ["variable", "band"], ["punctuation", "."], ["function", "play"], ["punctuation", "("], ["string", "`Encore"], ["escape", "\\n"], ["string", "`"], ["punctuation", ", { "], ["property", "loud"], ["punctuation", ": "], ["constant", "true"], ["punctuation", " });"]],
  [["punctuation", "}"]],
];

const TERM = [
  [["fg", "$ "], ["green", "git"], ["fg", " status --short"]],
  [["yellow", " M"], ["fg", " src/palette.mjs"]],
  [["green", "A "], ["fg", " targets/zed.mjs"]],
  [["red", " D"], ["fg", " old-theme.json"]],
  [["fg", "$ "], ["green", "npm"], ["fg", " run build"]],
  [["blue", "info"], ["fg", " built "], ["magenta", "dist/"], ["fg", " in "], ["cyan", "42ms"]],
];

function panel(mode) {
  const s = semantic(mode);
  const copyAttributes = (name, value) =>
    `type="button" data-hex="${value}" aria-label="Copy ${mode} ${name} ${value}" title="Copy ${value}"`;
  const swatch = (name, value) =>
    `<button class="sw" ${copyAttributes(name, value)}><span aria-hidden="true" style="background:${value}"></span><b>${name}</b><code>${value}</code></button>`;
  const code = CODE.map((line) => line.map(([k, t]) => `<span style="color:${s.syntax[k]}${k === "comment" ? ";font-style:italic" : ""}">${esc(t)}</span>`).join("")).join("\n");
  const term = TERM.map((line) => line.map(([k, t]) => `<span style="color:${k === "fg" ? s.term.fg : s.term.ansi[k]}">${esc(t)}</span>`).join("")).join("\n");
  const ansiRow = (bright) =>
    ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"]
      .map((name) => {
        const value = s.term.ansi[bright ? `bright${name[0].toUpperCase()}${name.slice(1)}` : name];
        return `<button ${copyAttributes(`terminal ${bright ? "bright " : ""}${name}`, value)} style="background:${value}"></button>`;
      }).join("");
  return `<section style="--bg:${s.bg};--fg:${s.fg};--muted:${s.fgMuted};--card:${s.surface};--outline:${s.outline};--shadow:${s.shadow};--hero:${s.hero};--grid:${s.ui["grid-line"]};--o:${s.ui.orange};--s:${s.ui.sun};--p:${s.ui.pink};--t:${s.ui.teal}">
  <header><span class="bands"></span><small>${mode}</small><h2>${meta.name} ${mode === "dark" ? "Dark" : "Light"}</h2></header>
  <h3>Interface</h3><div class="grid">${Object.entries(s.ui).map(([k, v]) => swatch(k, v)).join("")}</div>
  <h3>Code</h3><pre class="card" style="background:${s.bg}">${code}</pre>
  <h3>Terminal (readout)</h3><pre class="card" style="background:${s.term.bg}">${term}</pre>
  <div class="ansi">${ansiRow(false)}</div><div class="ansi">${ansiRow(true)}</div>
</section>`;
}

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bandstand Palette</title>
<style>
  body { margin: 0; font-family: "Space Grotesk", system-ui, sans-serif; background: ${semantic("light").bg}; }
  main { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 36rem), 1fr)); }
  .copy-hint { grid-column: 1 / -1; margin: 0; padding: 0.75rem 16px; font-size: 0.85rem; color: ${semantic("light").fgMuted}; }
  section { padding: 1.5rem 16px 2rem; background: var(--bg) linear-gradient(to right, color-mix(in srgb, var(--grid) 23%, transparent) 1px, transparent 1px) 0 0 / 24px 24px; color: var(--fg); min-width: 0; }
  header { position: relative; overflow: hidden; padding: 1.1rem 1rem 0.9rem; background: var(--hero); border: 1.5px solid var(--outline); border-radius: 0.9rem; box-shadow: 3px 3px var(--shadow); }
  .bands { position: absolute; inset: 0 0 auto; height: 0.35rem; background: linear-gradient(to right, var(--o) 0 25%, var(--s) 25% 50%, var(--p) 50% 75%, var(--t) 75%); }
  small { text-transform: uppercase; letter-spacing: 0.13em; font-weight: 700; font-size: 0.75rem; color: var(--muted); }
  h2 { margin: 0.2rem 0 0; font-size: 2rem; letter-spacing: -0.055em; }
  h3 { margin: 1.4rem 0 0.6rem; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.13em; color: var(--muted); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr)); gap: 0.35rem; }
  [data-hex] { padding: 0; border: 0; background: transparent; color: inherit; font: inherit; text-align: start; cursor: pointer; }
  [data-hex]:is(:hover, :focus-visible) { position: relative; z-index: 1; outline: 2px solid var(--outline); outline-offset: 1px; }
  .sw { display: grid; grid-template-columns: 1.6rem 1fr; column-gap: 0.5rem; align-items: center; font-size: 0.78rem; border-radius: 0.4rem; }
  .sw span { grid-row: span 2; width: 1.6rem; height: 1.6rem; border-radius: 0.4rem; border: 1px solid var(--outline); }
  .sw code { font: 0.7rem "Space Mono", ui-monospace, monospace; color: var(--muted); }
  .card { margin: 0; padding: 0.9rem 1rem; border: 1.5px solid var(--outline); border-radius: 0.65rem; box-shadow: 3px 3px var(--shadow); font: 0.8rem/1.6 "Space Mono", ui-monospace, monospace; overflow-x: auto; }
  .ansi { display: flex; margin-top: 0.4rem; } .ansi button { flex: 1; min-height: 24px; }
  .ansi button:first-child { border-radius: 0.3rem 0 0 0.3rem; } .ansi button:last-child { border-radius: 0 0.3rem 0.3rem 0; }
  #copy-status { position: fixed; inset: auto 1rem 1rem auto; z-index: 2; pointer-events: none; }
  #copy-status:not(:empty) { padding: 0.5rem 0.75rem; border-radius: 0.4rem; background: ${semantic("dark").term.bg}; color: ${semantic("dark").term.fg}; }
</style></head>
<body><main>
<p class="copy-hint">Select a swatch to copy its hex value.</p>
${panel("light")}
${panel("dark")}
</main>
<div id="copy-status" role="status"></div>
<script>
  const copyStatus = document.querySelector("#copy-status");
  let dismiss;
  document.querySelector("main").addEventListener("click", async (event) => {
    const swatch = event.target.closest("button[data-hex]");
    if (!swatch) return;
    const hex = swatch.dataset.hex;
    let message;
    try {
      await navigator.clipboard.writeText(hex);
      message = "Copied " + hex;
    } catch {
      message = "Could not copy " + hex;
    }
    clearTimeout(dismiss);
    copyStatus.textContent = message;
    dismiss = setTimeout(() => { copyStatus.textContent = ""; }, 1800);
  });
</script>
</body></html>
`;

export default () => [{ path: "preview.html", content: html }];
