// T3 Code theme (its own format: colour roles plus a CSS layer for the
// Bandstand details: graph paper, colour bands, outlined cards, hard shadows).
import { meta, fonts, modes } from "../src/palette.mjs";
import { semantic, mix, resolved } from "../src/lib.mjs";

function roles(s) {
  const { ui, ink, term } = s;
  return {
    canvas: s.bg,
    chrome: s.dark ? s.sunken : mix(s.bg, ui["panel-alt"], 0.5),
    toolbar: s.bg,
    toolbarForeground: s.fg,
    toolbarBorder: s.borderSubtle,
    toolbarControl: s.surface,
    toolbarControlForeground: s.fg,
    toolbarControlHover: s.hover,
    surface: s.surface,
    surfaceRaised: s.raised,
    surfaceOverlay: s.raised,
    text: s.fg,
    textMuted: s.fgMuted,
    border: s.borderSubtle,
    input: ui.input,
    focus: s.focus,
    accent: s.accent,
    accentForeground: s.accentFg,
    secondary: s.secondary,
    secondaryForeground: s.secondaryFg,
    muted: s.hover,
    mutedForeground: s.fgMuted,
    placeholder: s.fgSubtle,
    secondaryLabel: mix(s.fgMuted, s.bg, 0.15),
    iconMuted: mix(s.fgMuted, s.bg, 0.25),
    // T3 Code uses the *Foreground roles as status text on ordinary surfaces
    // (toasts, alerts, the context counter), not as text on a solid fill, so
    // they take the readable status colour rather than the ink for fills.
    error: s.error,
    errorForeground: s.error,
    errorSurface: s.errorSurface,
    warning: s.warning,
    warningForeground: s.warning,
    warningSurface: s.warningSurface,
    update: s.dark ? ui.teal : ui.positive,
    updateForeground: s.dark ? ui.teal : ui.positive,
    updateSurface: s.successSurface,
    accentSurface: s.active,
    accentSurfaceForeground: s.activeFg,
    messageSurface: s.hero,
    messageForeground: s.fg,
    messageAction: s.accent,
    messageActionForeground: s.accentFg,
    messageActionHover: s.accentHover,
    // File previews and diffs select syntax colours by appearance.
    codeBackground: s.dark ? ui.readout : s.bg,
    codeForeground: s.dark ? ui["readout-ink"] : s.fg,
    searchMatchBackground: ui.sun,
    searchMatchForeground: ink.ink,
    searchMatchActiveBackground: s.indicator,
    searchMatchActiveForeground: ink.ink,
    sidebar: s.sunken,
    sidebarForeground: s.fg,
    sidebarMutedForeground: mix(s.fgMuted, s.sunken, 0.15),
    sidebarControlSurface: s.surface,
    sidebarRowHover: s.dark ? s.surface : mix(s.sunken, ui.border, 0.2),
    sidebarRowActive: s.dark ? s.hover : s.hero,
    sidebarRowSelected: s.active,
    sidebarBorder: s.borderSubtle,
    terminalBackground: term.bg,
    terminalForeground: term.fg,
    terminalCursor: term.cursor,
    terminalSelection: modes.dark.ui.accent,
    terminalScrollbar: mix(term.bg, modes.dark.ui.outline, 0.3),
    terminalScrollbarHover: mix(term.bg, modes.dark.ui.outline, 0.5),
  };
}

const font = (list) => list.map((f) => (/\s/.test(f) ? `"${f}"` : f)).join(", ");

// T3 Code's CSS can't load files, so it uses the palette as literal values.
function css() {
  const vars = (m) => {
    const { ui } = resolved(m);
    return `--bs-orange: ${ui.orange}; --bs-sun: ${ui.sun}; --bs-pink: ${ui.pink}; --bs-teal: ${ui.teal};\n` +
      `  --bs-outline: ${ui.outline}; --bs-shadow: ${ui.shadow}; --bs-grid: color-mix(in srgb, ${ui["grid-line"]} 23%, transparent);`;
  };
  const card = (shadow) => `border: 1.5px solid var(--bs-outline) !important; box-shadow: ${shadow} var(--bs-shadow) !important;`;
  return `:root {
  ${vars("light")}
  --bs-bands: linear-gradient(to right, var(--bs-orange) 0 25%, var(--bs-sun) 25% 50%, var(--bs-pink) 50% 75%, var(--bs-teal) 75%);
}
.dark {
  ${vars("dark")}
  --bs-bands: linear-gradient(to right, var(--bs-orange) 0 25%, var(--bs-sun) 25% 50%, var(--bs-pink) 50% 75%, var(--bs-teal) 75%);
}
body { font-family: ${font(fonts.sans)}; }
code, pre, kbd, .chat-markdown-codeblock, [data-slot="tooltip-popup"] { font-family: ${font(fonts.mono)}; }

/* graph paper behind the chat */
[data-workspace-area="conversation"] {
  background-image: linear-gradient(to right, var(--bs-grid) 1px, transparent 1px), linear-gradient(to bottom, var(--bs-grid) 1px, transparent 1px) !important;
  background-size: 24px 24px !important;
}
/* the four colour bands across the top of the chat header */
[data-chat-header] {
  background-image: var(--bs-bands) !important;
  background-size: 100% 4px !important;
  background-repeat: no-repeat !important;
  background-position: top !important;
}
/* outlined cards with a hard offset shadow */
[data-slot="composer-host"] { ${card("3px 3px")} border-radius: 0.9rem !important; }
/* A tab attached above the composer, such as the prompt stash, moves T3 Code's
   frame from the host to the main surface below the tab, so the card follows it. */
[data-slot="composer-shell"]:has([data-composer-banner-surface="attached"]) [data-slot="composer-host"] { border-color: transparent !important; box-shadow: none !important; }
[data-slot="composer-shell"]:has([data-composer-banner-surface="attached"]) [data-chat-composer-main-surface] { ${card("3px 3px")} }
[data-slot="composer-shell"]:has([data-composer-banner-surface="attached"]) [data-chat-composer-main-surface]::after { display: none !important; }
[data-user-message-bubble] { ${card("2px 2px")} margin-right: 2px; }
[data-slot="dialog-popup"], [data-slot="popover-popup"], [data-slot="menu-popup"], [data-thread-details-card] { ${card("3px 3px")} }
.chat-markdown-codeblock { border: 1.5px solid var(--bs-outline) !important; border-radius: 0.65rem !important; }
[data-slot="switch"][data-checked], [data-slot="switch"][aria-checked="true"] { background: var(--bs-teal) !important; }

::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--bs-outline) 45%, transparent); border-radius: 999px; border: 2px solid transparent; background-clip: padding-box; }
::-webkit-scrollbar-thumb:hover { background: color-mix(in srgb, var(--bs-outline) 70%, transparent); background-clip: padding-box; }
`;
}

export default () => {
  const dark = semantic("dark"), light = semantic("light");
  const theme = {
    version: 1,
    name: meta.name,
    appearance: "dark",
    canvas: dark.bg,
    accent: dark.accent,
    colors: roles(dark),
    variants: { light: roles(light) },
    css: css(),
  };
  return [{ path: `t3code/${meta.slug}.json`, content: JSON.stringify(theme, null, 2) + "\n" }];
};
