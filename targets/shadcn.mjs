// shadcn reads registry.json directly from the root of the GitHub repository.
import { meta, fonts, radius, ink } from "../src/palette.mjs";
import { resolved, font } from "../src/lib.mjs";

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
};

export default function shadcn() {
  const registry = {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: meta.slug,
    homepage: "https://github.com/literallyJoel/bandstand",
    items: [theme],
  };
  return [{ path: "registry.json", content: JSON.stringify(registry, null, 2) + "\n" }];
}
