// Android (views drawn in code, no AndroidX needed). Copy dist/android/* into app/src/main/:
//   java/bandstand/Bandstand.kt          ARGB colour constants for both modes, ink, bands, font loaders
//   res/values{,-night}/bandstand_colors.xml   the same colours for XML (themes, drawables, launcher icon)
//   assets/bandstand/                    Space Grotesk + Space Mono, with their OFL licence (ships in the APK)
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { meta, radius, bands, ink, modes } from "../src/palette.mjs";
import { resolved } from "../src/lib.mjs";

const FONTS = join(dirname(fileURLToPath(import.meta.url)), "..", "fonts");
const constName = (k) => k.toUpperCase().replace(/-/g, "_");
const resName = (k) => `bandstand_${k.replace(/-/g, "_")}`;
const argb = (hex) => `0xFF${hex.slice(1).toUpperCase()}.toInt()`;
const radiusDp = parseFloat(radius) * 16; // rem -> dp at Android's 16dp base

// One-line descriptions shown in the IDE for the less obvious tokens.
const DOCS = {
  background: "Page background.",
  card: "Raised panels and cards.",
  popover: "Menus, dialogs and anything floating above cards.",
  primary: "The main action colour (plum in light, cream in dark). Text on it uses PRIMARY_FOREGROUND.",
  muted: "Hover and quiet fills.",
  accent: "Selected items (plum in dark, blush in light).",
  outline: "The 1.5dp outline around cards and controls.",
  shadow: "Hard offset shadow, drawn 3dp right and down, with no blur.",
  hero: "Header band at the top of a card.",
  "panel-alt": "An alternative quiet panel.",
  readout: "The dark instrument-panel surface, dark in both modes (terminals, live values).",
  "readout-ink": "Text on READOUT.",
  sun: "Band colour. Use as a fill with Ink.INK on top.",
  orange: "Band colour. Use as a fill with Ink.INK on top.",
  pink: "Band colour. Use as a fill with Ink.INK on top.",
  teal: "Band colour. Use as a fill with Ink.INK on top.",
  purple: "Accent fill, used like the band colours.",
  positive: "Success text. POSITIVE_FILL is its background.",
  "grid-line": "Graph-paper lines: draw at about 23% alpha, every 24dp.",
};

function kotlin() {
  const mode = (name) => {
    const { ui } = resolved(name);
    const body = Object.keys(modes[name].ui)
      .map((k) => `${DOCS[k] ? `        /** ${DOCS[k]} */\n` : ""}        const val ${constName(k)}: Int = ${argb(ui[k])}`)
      .join("\n");
    return `    /** ${name === "dark" ? "Dark" : "Light"} mode. */\n    object ${name === "dark" ? "Dark" : "Light"} {\n${body}\n    }`;
  };
  const bandList = (name) => `intArrayOf(${bands.map((b) => `${name}.${constName(b)}`).join(", ")})`;
  return `// ${meta.name}: generated from src/palette.mjs in the bandstand repo. Do not edit by hand.
package bandstand

import android.content.Context
import android.graphics.Typeface

/**
 * The ${meta.name} palette for Android views drawn in code. All colours are opaque ARGB ints.
 *
 * [Dark] and [Light] use the same names as Bandstand's CSS variables, for example
 * [Dark.CARD_FOREGROUND] corresponds to \`--card-foreground\`.
 * The look: outlined cards (1.5dp [Dark.OUTLINE]), hard offset shadows (3dp, no blur, [Dark.SHADOW]),
 * the four [bands] as a stripe along the top of a hero card, and band-coloured fills with [Ink.INK] text.
 */
object ${meta.name} {
    /** Corner radius of controls. Cards use this plus 4dp. */
    const val RADIUS_DP: Float = ${radiusDp}f

${mode("dark")}

${mode("light")}

    /** Dark text and outline for anything on a band-coloured fill. The same in both modes. */
    object Ink {
${Object.entries(ink).map(([k, v]) => `        const val ${constName(k)}: Int = ${argb(v)}`).join("\n")}
    }

    /** The four colour bands, in stripe order: ${bands.join(", ")}. */
    fun bands(dark: Boolean = true): IntArray = if (dark) ${bandList("Dark")} else ${bandList("Light")}

    /** [colour] with its opacity set to [alpha] (0 for transparent, 1 for opaque). */
    fun withAlpha(colour: Int, alpha: Float): Int = ((alpha.coerceIn(0f, 1f) * 255 + 0.5f).toInt() shl 24) or (colour and 0xFFFFFF)

    private val fonts = HashMap<String, Typeface>()

    /** Space Grotesk at [weight] (300..700), from assets/bandstand. Falls back to the system sans. */
    fun sans(ctx: Context, weight: Int = 400): Typeface = font("sans-$weight") {
        Typeface.Builder(ctx.assets, "bandstand/SpaceGrotesk-Variable.ttf")
            .setFontVariationSettings("'wght' ${"${weight.coerceIn(300, 700)}"}")
            .setWeight(weight.coerceIn(300, 700))
            .build()
    } ?: Typeface.create(Typeface.SANS_SERIF, if (weight >= 600) Typeface.BOLD else Typeface.NORMAL)

    /** Space Mono, regular or bold, from assets/bandstand. Falls back to the system monospace. */
    fun mono(ctx: Context, bold: Boolean = false): Typeface = font(if (bold) "mono-bold" else "mono") {
        Typeface.createFromAsset(ctx.assets, if (bold) "bandstand/SpaceMono-Bold.ttf" else "bandstand/SpaceMono-Regular.ttf")
    } ?: Typeface.create(Typeface.MONOSPACE, if (bold) Typeface.BOLD else Typeface.NORMAL)

    private fun font(key: String, load: () -> Typeface): Typeface? =
        synchronized(fonts) { fonts[key] ?: runCatching(load).getOrNull()?.also { fonts[key] = it } }
}
`;
}

const colorsXml = (name) => {
  const { ui } = resolved(name);
  const rows = [
    ...Object.keys(modes[name].ui).map((k) => [resName(k), ui[k]]),
    ...Object.entries(ink).map(([k, v]) => [resName(k), v]),
  ];
  return `<?xml version="1.0" encoding="utf-8"?>
<!-- ${meta.name} (${name}): generated from src/palette.mjs in the bandstand repo. Do not edit by hand. -->
<resources>
${rows.map(([n, v]) => `    <color name="${n}">#FF${v.slice(1).toUpperCase()}</color>`).join("\n")}
</resources>
`;
};

export default () => [
  { path: "android/java/bandstand/Bandstand.kt", content: kotlin() },
  { path: "android/res/values/bandstand_colors.xml", content: colorsXml("light") },
  { path: "android/res/values-night/bandstand_colors.xml", content: colorsXml("dark") },
  ...readdirSync(FONTS).map((f) => ({ path: `android/assets/bandstand/${f}`, content: readFileSync(join(FONTS, f)) })),
];
