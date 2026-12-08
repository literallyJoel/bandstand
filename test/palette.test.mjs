// The canonical palette: complete, well-formed, consistent between modes, readable.
import { test } from "node:test";
import assert from "node:assert/strict";
import { meta, fonts, bands, ink, modes } from "../src/palette.mjs";
import { resolved, contrast } from "../src/lib.mjs";

const HEX = /^#[0-9a-f]{6}$/;
const ANSI = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"];
const ANSI_KEYS = [...ANSI, ...ANSI.map((c) => `bright${c[0].toUpperCase()}${c.slice(1)}`)];

test("metadata is filled in", () => {
  for (const k of ["name", "slug", "author", "publisher", "description"]) assert.ok(meta[k], `meta.${k}`);
  assert.match(meta.slug, /^[a-z0-9-]+$/);
  assert.ok(fonts.sans.length && fonts.mono.length);
});

test("both modes define the same tokens", () => {
  for (const section of ["ui", "ansi", "syntax"]) {
    assert.deepEqual(Object.keys(modes.light[section]).sort(), Object.keys(modes.dark[section]).sort(), section);
  }
  assert.deepEqual(Object.keys(modes.dark.ansi).sort(), [...ANSI_KEYS].sort());
});

test("every value is a lowercase #rrggbb or a reference that resolves", () => {
  for (const mode of ["light", "dark"]) {
    for (const section of ["ui", "ansi", "syntax"]) {
      for (const [k, v] of Object.entries(modes[mode][section])) {
        assert.ok(HEX.test(v) || (v.startsWith("@") && v.slice(1) in modes[mode].ui), `${mode}.${section}.${k} = ${v}`);
      }
      for (const [k, v] of Object.entries(resolved(mode)[section])) assert.match(v, HEX, `${mode}.${section}.${k} resolves to ${v}`);
    }
  }
  for (const [k, v] of Object.entries(ink)) assert.match(v, HEX, `ink.${k}`);
});

test("the bands are ui colours", () => {
  for (const b of bands) assert.ok(b in modes.light.ui, b);
});

test("text colours are readable", () => {
  for (const mode of ["light", "dark"]) {
    const { ui, syntax, ansi } = resolved(mode);
    const check = (label, fg, bg, min) => assert.ok(contrast(fg, bg) >= min, `${mode} ${label}: ${contrast(fg, bg).toFixed(2)}:1 < ${min}`);
    check("foreground", ui.foreground, ui.background, 7);
    check("muted-foreground", ui["muted-foreground"], ui.background, 4.5);
    check("readout-ink", ui["readout-ink"], ui.readout, 7);
    check("primary-foreground", ui["primary-foreground"], ui.primary, 7);
    check("secondary-foreground", ui["secondary-foreground"], ui.secondary, 4.5);
    for (const [k, v] of Object.entries(syntax)) check(`syntax.${k}`, v, ui.background, k === "comment" || k === "punctuation" ? 3 : 4.5);
    const term = mode === "dark" ? ui.readout : ui.background;
    for (const k of ANSI_KEYS.filter((k) => !["black", "white", "brightWhite"].includes(k))) check(`ansi.${k}`, ansi[k], term, 3);
  }
});
