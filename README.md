# Bandstand

Bandstand is a light and dark theme for code editors, terminals, and apps. **Bandstand Light** pairs warm cream with plum text. **Bandstand Dark** sets the same orange, gold, pink, and teal accents against deep plum. On the web, the palette also comes with graph paper, a four-colour stripe, and offset shadows.

| Bandstand Light | Bandstand Dark |
| --- | --- |
| ![Bandstand Light preview with cream surfaces, colour swatches, syntax highlighting, and a plum terminal](docs/screenshots/bandstand-light.png) | ![Bandstand Dark preview with plum surfaces, colour swatches, syntax highlighting, and a plum terminal](docs/screenshots/bandstand-dark.png) |

See the swatches, code sample, and terminal colours at full size in the [live palette preview](https://literallyjoel.github.io/bandstand/).

## Install

### Quick install

The installer verifies the latest release and lets you choose which apps to theme. Run it again to update. Node.js 22+ is required.

**macOS and Linux** with `curl` and `unzip`

```sh
curl -fsSL https://github.com/literallyJoel/bandstand/releases/latest/download/install.sh | sh
```

**Windows PowerShell**

```powershell
& ([scriptblock]::Create((irm -UseBasicParsing 'https://github.com/literallyJoel/bandstand/releases/latest/download/install.ps1')))
```

- `--all` or app names such as `zed ghostty` skip the picker. Use `--help` for all app names.
- `--activate` also selects the theme. `--appearance light|dark` sets the preset for apps that need one, with Dark as the default.

Optional activation works in VS Code and its variants, Zed, Ghostty, Kitty, Alacritty, WezTerm, T3 Code with its theme CLI, and Windows Terminal with one detected settings file. For other setups, the installer prints the next step.

### Manual install

Choose the download for your app from [GitHub Releases](https://github.com/literallyJoel/bandstand/releases), or build the themes from a checkout using the [development commands](#development) to get the files in `dist/`. You can also extract the all-formats ZIP and run `node install.mjs` from that folder.

### Editors

| App | Setup |
| --- | --- |
| VS Code | Use `dist/vscode/bandstand.vsix` or the VSIX download. Run **Extensions: Install from VSIX…** from the Command Palette, then use **Preferences: Color Theme** to choose **Bandstand Light** or **Bandstand Dark**. You can also install the VSIX in Cursor, VSCodium, and Windsurf. |
| Zed | Copy `dist/zed/themes/bandstand.json` or `bandstand/themes/bandstand.json` from the Zed ZIP into `~/.config/zed/themes/`. Choose **Bandstand Light** or **Bandstand Dark** from the theme selector. |
| T3 Code | Copy `dist/t3code/bandstand.json` or the T3 Code JSON download to `~/.t3/userdata/themes/bandstand.json` and select **Bandstand** in Appearance settings. |

### Terminals

Each standalone terminal has a cream light scheme and a plum dark scheme. The editors’ integrated terminal palettes use the dark readout in both modes.

Find the files in the matching app folder under `dist/` or inside the terminals ZIP.

| App | Setup |
| --- | --- |
| Ghostty | Put the theme files in Ghostty’s `themes/` directory. Set `theme = light:Bandstand Light,dark:Bandstand Dark` to follow the system appearance. |
| Kitty | Put the theme files in a `themes/` directory next to `kitty.conf` and add `include themes/bandstand-dark.conf`. Use `bandstand-light.conf` for light mode. |
| Alacritty | Put the theme files in `~/.config/alacritty/themes/` and add `import = ["~/.config/alacritty/themes/bandstand-dark.toml"]` under `[general]` in `alacritty.toml`. Use `bandstand-light.toml` for light mode. |
| WezTerm | Put the scheme files in `~/.config/wezterm/colors/` and set `config.color_scheme = "Bandstand Dark"` or `"Bandstand Light"` in your configuration. |
| iTerm2 | Import the `.itermcolors` files from **Settings → Profiles → Colors → Color Presets**, then select one of the imported presets. |
| Windows Terminal | Add the two objects from `schemes.json` to the existing `schemes` array in your settings JSON. Select a scheme under the profile’s **Appearance** settings. |

### Fonts

Bandstand uses [Space Grotesk and Space Mono](fonts/) for interface text and code. Install the bundled fonts to use them in your apps. Set `editor.fontFamily` to `Space Mono` in VS Code or `buffer_font_family` to `Space Mono` in Zed.

### Web and Tailwind CSS

The CSS ZIP contains the same `css/`, `tailwind/`, and `tokens.json` outputs as `dist/`.

Use `css/bandstand.css` for plain CSS. It defaults to light and switches to dark under `.dark` or `[data-theme="dark"]`. Use `[data-theme="light"]` for a light section, or choose `css/bandstand.auto.css` to follow the system appearance by default.

For Tailwind v4, copy `tailwind/bandstand.css` next to your main stylesheet and import it after Tailwind.

```css
@import "tailwindcss";
@import "./bandstand.css";
```

The stylesheet provides semantic utilities such as `bg-background`, `text-muted-foreground`, and `border-outline`. Use `shadow-hard`, `shadow-hard-sm`, `bg-graph-paper`, and `bands-top` for Bandstand’s visual details. The `dark:` variant follows the same dark selectors. Load Space Grotesk and Space Mono separately if you want to use `font-sans` and `font-mono` with the bundled typefaces.

For other tools, `tokens.json` contains the resolved light and dark palettes.

### shadcn/ui registry

From a React project set up with shadcn/ui, Tailwind CSS v4 and CSS variables, run this command to install the theme and a button.

```sh
npx shadcn@latest add literallyJoel/bandstand/theme literallyJoel/bandstand/button
```

The theme updates your global stylesheet and adds the `bg-graph-paper` and `bands-top` utilities. Use the `.dark` class for dark mode and load the fonts separately. Components use Base UI and install their dependencies automatically. Review prompts before replacing components you’ve customised.

Browse [all components](registry/ui/) or run `npx shadcn@latest list literallyJoel/bandstand`. To pin an item, append `#` followed by a release tag or full commit SHA to its address. Choose a revision that includes the registry. [shadcn resolves dependencies separately](https://ui.shadcn.com/docs/registry/github#dependency-refs), so Bandstand’s component dependencies still come from the default branch.

### Android

Copy the contents of `dist/android/` or the Android ZIP into your app’s `src/main/`, preserving the `java/`, `res/`, and `assets/` layout. Use `@color/bandstand_*` for resources that follow Android’s light and dark configuration, or use `bandstand.Bandstand.Light` and `bandstand.Bandstand.Dark` in Kotlin. The Kotlin helpers require Android API 26 or newer and load the fonts from `assets/bandstand/`.

### rEFInd

Copy the `bandstand` theme folder from `dist/refind/` or the rEFInd ZIP to `themes/bandstand` next to `refind.conf` on your EFI System Partition. Add this line to `refind.conf`.

```text
include themes/bandstand/theme.conf
```

From the extracted rEFInd ZIP, set `refind_dir` to the folder containing your `refind.conf` and copy the theme. The path below is an example for a Linux system with the EFI partition mounted at `/boot/efi`.

```sh
refind_dir=/boot/efi/EFI/refind
sudo mkdir -p "$refind_dir/themes"
sudo cp -R bandstand "$refind_dir/themes/"
```

## Licence

Bandstand is [MIT licensed](LICENSE). Space Grotesk, Space Mono, and the rEFInd bitmap font are under the [SIL Open Font License 1.1](fonts/OFL.txt). See [NOTICE](NOTICE) for attributions.

## Development

Use Node.js 22 or newer.

```sh
npm ci
npm run build
npm test
```

Edit `src/palette.mjs` to change the shared palette. Each mode defines UI, syntax, and ANSI colours. The shared `ink` colours provide text and outlines on bright accent fills. An `@name` value references a UI token in the same mode. `src/lib.mjs` resolves those aliases and derives shared editor roles such as selection, sidebar, and diff colours.

Run `node build.mjs zed vscode` to build just those targets. `npm test` does a strict build, checks contrast and output formats, compiles a Tailwind fixture, and type-checks and renders registry components. Build output goes into the ignored `dist/` directory, except for the committed [registry.json](registry.json). Run `node build.mjs shadcn` after changing the palette, registry items or their imports. Open `dist/preview.html` to review palette changes.

From a built checkout, run `npm run install-themes` to open the app picker, or pass app names with `npm run install-themes -- zed ghostty`. On macOS and Linux the local installer links Zed and supported terminal themes into `dist/`, so those installations pick up rebuilds from the same checkout. Use `--copy` for files that can be updated independently. Re-run the installer to update the VSIX or the copied T3 Code theme.

To add a target, create `targets/<name>.mjs` with a default export that receives `{ version, repository, license }` and returns an array of `{ path, content }` entries relative to `dist/`. Use `semantic(mode)` for shared app roles or `resolved(mode)` for the palette. Register the module in `build.mjs` and validate its output in `test/outputs.test.mjs`.
