// shadcn reads registry.json directly from the root of the GitHub repository.
import { readFileSync, readdirSync } from "node:fs";
import ts from "typescript";
import { meta, fonts, radius, ink } from "../src/palette.mjs";
import { bandsGradient, font, graphPaperGradient, resolved } from "../src/lib.mjs";

const theme = {
  name: "theme",
  type: "registry:theme",
  title: meta.name,
  description: meta.description,
  cssVars: {
    theme: { "font-sans": font(fonts.sans), "font-mono": font(fonts.mono) },
    // shadcn recognises literal colours when generating Tailwind's --color-* aliases.
    light: { radius, ...ink, ...resolved("light").ui },
    dark: resolved("dark").ui,
  },
  css: {
    "@utility bg-graph-paper": { "background-image": graphPaperGradient, "background-size": "24px 24px" },
    "@utility bands-top": {
      "background-image": bandsGradient,
      "background-size": "100% 0.35rem",
      "background-repeat": "no-repeat",
    },
  },
};

const repo = "literallyJoel/bandstand";
const root = new URL("..", import.meta.url);

function itemsIn(dir) {
  const type = `registry:${dir}`;
  const folder = `registry/${dir}/`;
  const files = readdirSync(new URL(folder, root), { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .map((entry) => entry.name)
    .sort();

  return files.map((file) => {
    const path = folder + file;
    const source = readFileSync(new URL(path, root), "utf8");
    const packages = new Set();
    const items = new Set();
    for (const { fileName: spec } of ts.preProcessFile(source).importedFiles) {
      if (spec === "react") continue;
      if (spec.startsWith("@/")) {
        // Bare names resolve to shadcn's registry, even for items in this repo.
        items.add(`${repo}/${spec.split("/").at(-1)}`);
      } else {
        const parts = spec.split("/");
        packages.add(spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0]);
      }
    }
    return {
      name: file.replace(/\.tsx?$/, ""),
      type,
      dependencies: [...packages].sort(),
      registryDependencies: [...items].sort(),
      files: [{ path, type }],
    };
  });
}

export default function shadcn() {
  const registry = {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: meta.slug,
    homepage: `https://github.com/${repo}`,
    items: [theme, ...itemsIn("lib"), ...itemsIn("ui")],
  };
  return [{ path: "registry.json", content: JSON.stringify(registry, null, 2) + "\n" }];
}
