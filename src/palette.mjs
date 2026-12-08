// Bandstand: the canonical palette.
//
// Everything in dist/ is generated from this file. Change a colour here, run
// `npm run build`, and every target follows.
//
// Sections:
//   ui      Interface colours using shadcn/ui names and Bandstand-specific tokens.
//   ink     Text and outline colours for bright accent fills, shared by both modes.
//   ansi    16 terminal colours per mode. Integrated terminals use the dark set
//           on the readout surface in both editor modes.
//   syntax  Code highlighting colours for each mode.
//
// A value of "@name" refers to another ui token in the same mode. CSS targets
// keep it as var(--name); everything else resolves it to the hex.

export const meta = {
  name: "Bandstand",
  slug: "bandstand",
  author: "Joel Vivian",
  // The publisher and package name form the VSIX extension ID.
  publisher: "bandstand",
  description: "Warm cream and plum, with four colour bands: orange, sun, pink, teal.",
};

export const fonts = {
  sans: ["Space Grotesk", "system-ui", "sans-serif"],
  // Space Mono is Space Grotesk's monospaced sibling (Grotesk was derived from it).
  mono: ["Space Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
};

export const radius = "0.65rem";

// The four bands, in order. Used for the stripe along the top of cards.
export const bands = ["orange", "sun", "pink", "teal"];

export const ink = {
  ink: "#311b2b", // text on a band-coloured fill
  "ink-outline": "#523647", // outline around a band-coloured fill
  "ink-paper": "#fff1d4", // a light chip inside a band-coloured fill
};

export const modes = {
  light: {
    ui: {
      background: "#f8e9cc",
      foreground: "#332235",
      card: "#fff6e4",
      "card-foreground": "@foreground",
      popover: "#fff4dc",
      "popover-foreground": "@foreground",
      // Primary actions are a soft peach, which carries plum text better than
      // the saturated orange the bands use.
      primary: "#f9a77e",
      "primary-foreground": "#2b1b28",
      secondary: "#f7d172",
      "secondary-foreground": "#382532",
      muted: "#ecdfc4",
      "muted-foreground": "#635063",
      accent: "#f5c0b8",
      "accent-foreground": "#382532",
      destructive: "#a62d35",
      border: "#b9a386",
      "grid-line": "@border",
      input: "#ad947e",
      ring: "#6c365f",
      outline: "#523647",
      shadow: "#78505e",
      link: "#9a342c",
      hero: "#f8d8ab",
      "panel-alt": "#f1e3b1",
      sun: "#f9bf54",
      orange: "#ef7843",
      pink: "#e99aac",
      teal: "#7abeb0",
      purple: "#b9a0d9",
      readout: "#3c2a42",
      "readout-ink": "#fff0cf",
      positive: "#226552",
      "positive-fill": "#d5e9d8",
    },
    // Dark-on-cream, for terminal apps in light mode.
    ansi: {
      black: "#332235", red: "#a62d35", green: "#3d6b2c", yellow: "#8a5a00",
      blue: "#3b5a9a", magenta: "#93366a", cyan: "#1d6a66", white: "#ecdfc4",
      brightBlack: "#7a6577", brightRed: "#c0442f", brightGreen: "#226552", brightYellow: "#a8690b",
      brightBlue: "#5a4a9c", brightMagenta: "#b0457a", brightCyan: "#2f7f79", brightWhite: "#fff6e4",
    },
    syntax: {
      comment: "#7f6a7c",
      keyword: "#b4441c",
      string: "#226552",
      number: "#6b4aa0",
      constant: "#6b4aa0",
      function: "#8a5a00",
      type: "#9b3d6e",
      variable: "@foreground",
      property: "#5c4a5f",
      parameter: "#7a3f2a",
      operator: "#735e70",
      punctuation: "#735e70",
      tag: "#b4441c",
      attribute: "#8a5a00",
      regexp: "#9b3d6e",
      escape: "#6b4aa0",
      heading: "#b4441c",
    },
  },

  dark: {
    ui: {
      background: "#251b2b",
      foreground: "#faeacd",
      card: "#35263b",
      "card-foreground": "@foreground",
      popover: "#3e2c42",
      "popover-foreground": "@foreground",
      primary: "#ffb48c",
      "primary-foreground": "#311b2b",
      secondary: "#ebc069",
      "secondary-foreground": "#311d2a",
      muted: "#43324b",
      "muted-foreground": "#d4bed4",
      accent: "#674256",
      "accent-foreground": "#fff0db",
      destructive: "#ffa59e",
      border: "#b19ab1",
      "grid-line": "#8d7391",
      input: "#95738d",
      ring: "#f9bf83",
      outline: "#d4b5cd",
      shadow: "#a590aa",
      link: "#ffad94",
      hero: "#472c42",
      "panel-alt": "#453a46",
      sun: "#eebc64",
      orange: "#f18a65",
      pink: "#dc91b0",
      teal: "#84c4b1",
      purple: "#b69ad8",
      readout: "#261c30",
      "readout-ink": "#ffebce",
      positive: "#a8ddbb",
      "positive-fill": "#29473f",
    },
    // Band colours on the readout. Also used by editor terminals in light mode.
    ansi: {
      black: "#43324b", red: "#f0777a", green: "#a8d59a", yellow: "#eebc64",
      blue: "#93a9e2", magenta: "#dc91b0", cyan: "#84c4b1", white: "#e6d4c4",
      brightBlack: "#9c859f", brightRed: "#ffa59e", brightGreen: "#c2e6b5", brightYellow: "#f9d08a",
      brightBlue: "#b3c3f0", brightMagenta: "#ebb0c8", brightCyan: "#a8ddcc", brightWhite: "#fff6e4",
    },
    syntax: {
      comment: "#a08aa3",
      keyword: "#ff9862",
      string: "#84c4b1",
      number: "#b69ad8",
      constant: "#b69ad8",
      function: "#eebc64",
      type: "#dc91b0",
      variable: "@foreground",
      property: "#d4bed4",
      parameter: "#ffc9a8",
      operator: "#c3aac3",
      punctuation: "#b19ab1",
      tag: "#f18a65",
      attribute: "#eebc64",
      regexp: "#dc91b0",
      escape: "#b69ad8",
      heading: "#ff9862",
    },
  },
};
