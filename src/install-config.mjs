// Edit only the configuration needed to select Bandstand.
import { applyEdits, modify, parse } from "jsonc-parser";
import lua from "luaparse";
import { getStaticTOMLValue, parseTOML } from "toml-eslint-parser";
import { constants, copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

export const themes = { light: "Bandstand Light", dark: "Bandstand Dark" };
const backupPaths = [];

export const takeBackups = () => backupPaths.splice(0);

/** Stage the new file beside the destination, then replace it in one rename. */
export function replaceFile(dest, write) {
  mkdirSync(dirname(dest), { recursive: true });
  const staging = mkdtempSync(join(dirname(dest), ".bandstand-"));
  const next = join(staging, basename(dest));
  try {
    write(next);
    const previous = lstatSync(dest, { throwIfNoEntry: false });
    if (previous) {
      const backup = dest + "." + basename(staging).slice(".bandstand-".length) + ".bak";
      if (previous.isSymbolicLink()) symlinkSync(readlinkSync(dest), backup);
      else copyFileSync(dest, backup, constants.COPYFILE_EXCL);
      backupPaths.push(backup);
    }
    renameSync(next, dest);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

export function readConfig(path, initial = "") {
  const existing = lstatSync(path, { throwIfNoEntry: false });
  const target = existing?.isSymbolicLink() ? realpathSync(path) : path;
  const text = existing ? readFileSync(target, "utf8") : initial;
  return { target, text, eol: text.includes("\r\n") ? "\r\n" : "\n" };
}

export function writeConfig({ target, text }, updated) {
  if (text === updated) return;
  const mode = lstatSync(target, { throwIfNoEntry: false })?.mode ?? 0o600;
  replaceFile(target, (next) => writeFileSync(next, updated, { mode }));
}

export function editJsonConfig(path, changes) {
  const file = readConfig(path, "{}\n");
  const errors = [];
  const bom = file.text.startsWith("\uFEFF") ? "\uFEFF" : "";
  const text = file.text.slice(bom.length);
  const current = parse(text, errors, { allowTrailingComma: true, allowEmptyContent: true });
  if (errors.length || (current !== undefined && (!current || typeof current !== "object" || Array.isArray(current)))) {
    throw new Error(`Invalid JSON settings at ${path}.`);
  }
  const formattingOptions = { tabSize: 2, insertSpaces: true, eol: file.eol };
  let updated = current === undefined ? text + file.eol + "{}" + file.eol : text;
  for (const [key, value] of changes(current ?? {})) {
    updated = applyEdits(updated, modify(updated, key, value, { formattingOptions }));
  }
  writeConfig(file, bom + updated);
}

export function activateZed(path) {
  editJsonConfig(path, (current) => current.theme && typeof current.theme === "object" && !Array.isArray(current.theme)
    ? Object.entries(themes).map(([mode, name]) => [["theme", mode], name])
    : [[["theme"], { mode: "system", ...themes }]]);
}

export function activateEditor(path, appearance) {
  editJsonConfig(path, () => [
    [["workbench.colorTheme"], themes[appearance]],
    [["workbench.preferredLightColorTheme"], themes.light],
    [["workbench.preferredDarkColorTheme"], themes.dark],
  ]);
}

export function setInclude(path, include, previous = [include]) {
  const file = readConfig(path);
  const lines = file.text.split(/\r?\n/).filter((line) => !previous.includes(line.trim()));
  while (lines.at(-1) === "") lines.pop();
  lines.push(include, "");
  writeConfig(file, lines.join(file.eol));
}

const keyNames = (node) => node.key.keys.map((key) => key.name ?? key.value);
const hasKey = (node, ...keys) => node && keyNames(node).join("\0") === keys.join("\0");
const replaceRange = (text, [start, end], replacement) => text.slice(0, start) + replacement + text.slice(end);

function appendImport(file, ast, array, value) {
  const last = array.elements.at(-1);
  const close = array.range[1] - 1;
  const lineStart = file.text.lastIndexOf("\n", close - 1) + 1;
  const indent = file.text.slice(lineStart, close);
  if (lineStart > (last?.range[1] ?? array.range[0]) && /^[\t ]*$/.test(indent)) {
    const trailingComma = last && ast.tokens.some((token) =>
      token.value === "," && token.range[0] >= last.range[1] && token.range[0] < close);
    const line = `${indent}  ${value},${file.eol}`;
    const updated = replaceRange(file.text, [lineStart, lineStart], line);
    // Add the separator at the previous value, before any inline comment.
    return last && !trailingComma ? replaceRange(updated, [last.range[1], last.range[1]], ",") : updated;
  }
  const index = last?.range[1] ?? close;
  return replaceRange(file.text, [index, index], (last ? ", " : "") + value);
}

export function activateAlacritty(path, themeFile) {
  const file = readConfig(path);
  const ast = parseTOML(file.text);
  const current = getStaticTOMLValue(ast);
  const top = ast.body[0].body;
  const general = top.find((entry) => entry.type === "TOMLTable" && hasKey(entry, "general"));
  const entry = general?.body.find((node) => hasKey(node, "import"))
    ?? top.find((node) => node.type === "TOMLKeyValue" && hasKey(node, "general", "import"));
  // TOML basic strings accept escaped backslashes. Use a shell-independent absolute path.
  const value = JSON.stringify(themeFile);
  let updated;
  if (entry?.value.type === "TOMLArray" && Array.isArray(current.general.import)) {
    const last = entry.value.elements.at(-1);
    if (last?.value === themeFile) return Boolean(current.colors);
    const previousBandstand = last?.kind === "string" && ["light", "dark"].some((mode) =>
      last.value === join(dirname(themeFile), `bandstand-${mode}.toml`));
    updated = previousBandstand
      ? replaceRange(file.text, last.range, value)
      : appendImport(file, ast, entry.value, value);
  } else if (entry || current.import !== undefined || current.general?.import !== undefined || (current.general && !general)) {
    throw new Error("The existing Alacritty import format needs a manual edit.");
  } else if (general) {
    const lineEnd = file.text.indexOf("\n", general.range[0]);
    const index = lineEnd < 0 ? file.text.length : lineEnd + 1;
    const line = `import = [${value}]`;
    const addition = lineEnd < 0 ? file.eol + line + file.eol : line + file.eol;
    updated = replaceRange(file.text, [index, index], addition);
  } else {
    updated = `general.import = [${value}]${file.eol}` + file.text;
  }
  parseTOML(updated);
  writeConfig(file, updated);
  return Boolean(current.colors);
}

export function activateWezTerm(path, appearance, schemeDir) {
  const file = readConfig(path, "return {}\n");
  const options = { luaVersion: "5.3", comments: false, ranges: true };
  const result = lua.parse(file.text, options).body.at(-1);
  if (result?.type !== "ReturnStatement" || result.arguments.length !== 1) {
    throw new Error("WezTerm configuration needs a manual edit to choose its colour scheme.");
  }
  const expression = result.arguments[0];
  const original = file.text.slice(...expression.range);
  const marker = "(function(config, scheme, directory) -- Bandstand installer";
  const inputs = [themes[appearance], schemeDir].map((value) => JSON.stringify(value));
  let updated;
  if (original.startsWith(marker) && expression.type === "CallExpression" && expression.arguments.length === 3) {
    const [, themeArg, dirArg] = expression.arguments;
    updated = replaceRange(file.text, [themeArg.range[0], dirArg.range[1]], inputs.join(", "));
  } else {
    const wrapper = [
      marker,
      "  config.color_scheme = scheme",
      "  local directories = config.color_scheme_dirs or {}",
      "  for _, existing in ipairs(directories) do",
      "    if existing == directory then return config end",
      "  end",
      "  table.insert(directories, directory)",
      "  config.color_scheme_dirs = directories",
      "  return config",
      `end)(${original}, ${inputs.join(", ")})`,
    ].join(file.eol);
    updated = replaceRange(file.text, expression.range, wrapper);
  }
  lua.parse(updated, options);
  writeConfig(file, updated);
}
