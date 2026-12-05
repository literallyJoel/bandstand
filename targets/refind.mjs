// rEFInd boot menu theme (dark only): background, icons, selection and a
// bitmap font, rendered from SVG. Needs the optional @resvg/resvg-js package.
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { resolved } from "../src/lib.mjs";
import { ink } from "../src/palette.mjs";

const FONTS = join(dirname(fileURLToPath(import.meta.url)), "..", "fonts");

export default async () => {
  let Resvg;
  try {
    ({ Resvg } = await import("@resvg/resvg-js"));
  } catch {
    console.warn("  refind: skipped (run `npm install` to get @resvg/resvg-js)");
    return null;
  }
  const out = [];
  const { ui } = resolved("dark");
  const C = {
    bg: ui.background, fg: ui.foreground, card: ui.card, popover: ui.popover,
    muted: ui.muted, mutedFg: ui["muted-foreground"], accent: ui.accent, outline: ui.outline,
    shadow: ui.shadow, grid: ui["grid-line"], hero: ui.hero, readout: ui.readout,
    readoutInk: ui["readout-ink"], primary: ui.primary, ring: ui.ring, activeInk: ink.ink,
    activeBorder: ink["ink-outline"],
    orange: ui.orange, sun: ui.sun, pink: ui.pink, teal: ui.teal, purple: ui.purple,
  };
  // rEFInd inverts the font bitmap on dark banners, so draw it in the inverse of the foreground.
  const fontInk = "#" + [1, 3, 5].map((i) => (255 - parseInt(C.fg.slice(i, i + 2), 16)).toString(16).padStart(2, "0")).join("");
  const fontFiles = ["SpaceMono-Bold.ttf", "SpaceMono-Regular.ttf", "SpaceGrotesk-Variable.ttf"].map((f) => join(FONTS, f));
  const render = (svg, file, width) => {
    const r = new Resvg(svg, {
      fitTo: width ? { mode: "width", value: width } : { mode: "original" },
      font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "Space Mono" },
    });
    out.push({ path: `refind/bandstand/${file}`, content: r.render().asPng() });
  };
  const BANDS = [C.orange, C.sun, C.pink, C.teal];
  const bands = (x, y, w, h) =>
    BANDS.map((c, i) => `<rect x="${x + (w / 4) * i}" y="${y}" width="${w / 4 + 0.5}" height="${h}" fill="${c}"/>`).join("");

  // ---------- Background 1920x1080 ----------
  {
    const W = 1920, H = 1080;
    let grid = "";
    for (let x = 0; x <= W; x += 48) grid += `<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`;
    for (let y = 0; y <= H; y += 48) grid += `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="${C.bg}"/>
    <g stroke="${C.grid}" stroke-opacity="0.16" stroke-width="1.5">${grid}</g>
    ${bands(0, 0, W, 10)}
    <!-- header card -->
    <rect x="102" y="102" width="560" height="150" rx="22" fill="${C.shadow}"/>
    <rect x="96" y="96" width="560" height="150" rx="22" fill="${C.hero}" stroke="${C.outline}" stroke-width="3"/>
    <clipPath id="hc"><rect x="96" y="96" width="560" height="150" rx="22"/></clipPath>
    <g clip-path="url(#hc)">${bands(96, 96, 560, 10)}</g>
    <text x="132" y="156" font-family="Space Mono" font-weight="700" font-size="20" letter-spacing="3.5" fill="${C.sun}">BOOT · SELECT</text>
    <text x="130" y="212" font-family="Space Grotesk" font-weight="700" font-size="44" fill="${C.fg}">Choose a system</text>
    <!-- footer hints -->
    <g font-family="Space Mono" font-size="20" fill="${C.mutedFg}">
      ${[["← →", "choose"], ["ENTER", "boot"], ["10s", "auto-boots last choice"]].map(([k, l], i) => {
        const x = 96 + i * 250;
        const kw = k.length * 13 + 28;
        return `<rect x="${x + 3}" y="${H - 107}" width="${kw}" height="40" rx="9" fill="${C.shadow}"/>
        <rect x="${x}" y="${H - 110}" width="${kw}" height="40" rx="9" fill="${C.muted}" stroke="${C.outline}" stroke-width="2"/>
        <text x="${x + kw / 2}" y="${H - 83}" text-anchor="middle" font-weight="700" fill="${C.fg}">${k}</text>
        <text x="${x + kw + 14}" y="${H - 83}">${l}</text>`;
      }).join("")}
    </g>
    <text x="${W - 96}" y="${H - 83}" text-anchor="end" font-family="Space Mono" font-size="18" fill="${C.grid}">rEFInd</text>
  </svg>`;
    render(svg, "background.png");
  }

  // ---------- OS icons 256x256 ----------
  function osIcon(file, label, glyph) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect x="22" y="22" width="222" height="222" rx="28" fill="${C.shadow}"/>
    <rect x="14" y="14" width="222" height="222" rx="28" fill="${C.card}" stroke="${C.outline}" stroke-width="3"/>
    <clipPath id="c"><rect x="14" y="14" width="222" height="222" rx="28"/></clipPath>
    <g clip-path="url(#c)">${bands(14, 14, 222, 9)}</g>
    ${glyph}
    <text x="125" y="208" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="26" fill="${C.fg}">${label}</text>
  </svg>`;
    render(svg, `icons/${file}`);
  }
  // Windows: four tiles in the band colours
  const win = [[0, 0, C.orange], [1, 0, C.sun], [0, 1, C.pink], [1, 1, C.teal]]
    .map(([i, j, c]) => `<rect x="${79 + i * 50}" y="${48 + j * 50}" width="44" height="44" rx="7" fill="${c}" stroke="${C.activeBorder}" stroke-width="2"/>`).join("");
  osIcon("os_win.png", "Windows", win);
  osIcon("os_win8.png", "Windows", win);
  // Linux / Pop!_OS: a terminal readout
  const term = `
    <rect x="63" y="46" width="124" height="104" rx="14" fill="${C.readout}" stroke="${C.outline}" stroke-width="2.5"/>
    <circle cx="81" cy="62" r="5" fill="${C.orange}"/><circle cx="97" cy="62" r="5" fill="${C.sun}"/><circle cx="113" cy="62" r="5" fill="${C.teal}"/>
    <path d="M84 92 L104 108 L84 124" fill="none" stroke="${C.sun}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="114" y="118" width="40" height="9" rx="4.5" fill="${C.primary}"/>`;
  for (const f of ["os_linux.png", "os_pop.png", "os_unknown.png"]) osIcon(f, f === "os_unknown.png" ? "Other" : "Pop!_OS", term);

  // ---------- Selection highlights ----------
  function selection(file, size, rx, stroke) {
    const s = size, o = Math.round(s * 0.025);
    render(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}">
    <rect x="${o + stroke}" y="${o + stroke}" width="${s - o - stroke * 2}" height="${s - o - stroke * 2}" rx="${rx}" fill="${C.shadow}"/>
    <rect x="${stroke}" y="${stroke}" width="${s - o - stroke * 2}" height="${s - o - stroke * 2}" rx="${rx}" fill="${C.sun}" stroke="${C.activeBorder}" stroke-width="${stroke}"/>
  </svg>`, file);
  }
  selection("selection_big.png", 288, 36, 3);
  selection("selection_small.png", 64, 14, 2);

  // ---------- Tool icons 48x48 ----------
  function tool(file, glyph) {
    render(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48">
    <rect x="5" y="5" width="40" height="40" rx="10" fill="${C.shadow}"/>
    <rect x="2" y="2" width="40" height="40" rx="10" fill="${C.muted}" stroke="${C.outline}" stroke-width="1.5"/>
    <g fill="none" stroke="${C.fg}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${glyph}</g>
  </svg>`, `icons/${file}`);
  }
  tool("func_shutdown.png", `<path d="M15.5 15.5 A10 10 0 1 0 28.5 15.5"/><line x1="22" y1="11" x2="22" y2="22"/>`);
  tool("func_reset.png", `<path d="M31 17 A10 10 0 1 0 32 25"/><path d="M32 10 V17 H25"/>`);
  tool("func_firmware.png", `<rect x="14" y="14" width="16" height="16" rx="2"/><path d="M18 10v4M26 10v4M18 30v4M26 30v4M10 18h4M10 26h4M30 18h4M30 26h4"/>`);
  tool("func_about.png", `<circle cx="22" cy="22" r="10"/><line x1="22" y1="21" x2="22" y2="27"/><circle cx="22" cy="16.5" r="0.6" fill="${C.fg}"/>`);

  // Volume/OS badges are hidden; give rEFInd a blank badge just in case.
  render(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"></svg>`, "icons/vol_internal.png");

  // ---------- Bitmap font (ASCII 32..126 + 1 fallback glyph = 96 cells) ----------
  {
    const cw = 16, h = 30, n = 96;
    let glyphs = "";
    for (let i = 0; i < n; i++) {
      const code = 32 + i;
      if (code === 127) continue;
      const ch = String.fromCharCode(code).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
      glyphs += `<text x="${i * cw + cw / 2}" y="22" text-anchor="middle">${ch}</text>`;
    }
    render(`<svg xmlns="http://www.w3.org/2000/svg" width="${cw * n}" height="${h}">
    <g font-family="Space Mono" font-weight="700" font-size="26" fill="${fontInk}" xml:space="preserve">${glyphs}</g>
  </svg>`, "font.png");
  }

  out.push({
    path: "refind/bandstand/theme.conf",
    content: `# Bandstand: a rEFInd theme (generated). Copy this folder to <ESP>/EFI/refind/themes/bandstand
# and add \`include themes/bandstand/theme.conf\` to refind.conf.
icons_dir themes/bandstand/icons
banner themes/bandstand/background.png
banner_scale fillscreen
selection_big themes/bandstand/selection_big.png
selection_small themes/bandstand/selection_small.png
font themes/bandstand/font.png
big_icon_size 256
small_icon_size 48
hideui hints,badges
`,
  });
  return out;
};
