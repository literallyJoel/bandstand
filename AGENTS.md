# Working on Bandstand

## Palette and targets

- Treat `src/palette.mjs` as the source of truth for both modes. Use `resolved(mode)` from `src/lib.mjs` for palette values and `semantic(mode)` for shared app roles. Put format-specific mappings in `targets/`.
- Register new targets in `build.mjs` and validate their output in `test/outputs.test.mjs`. Build output belongs in `dist/` and packaged assets belong in `release/`. Both directories are generated and ignored by Git.
- The `shadcn` target writes `registry.json` at the repo root, because shadcn's GitHub registries read it there. It is generated but committed: run `node build.mjs shadcn` after changing the palette, the target, or registry imports, or `npm test` fails on a stale file.
- Each TS or TSX file in `registry/lib/` or `registry/ui/` becomes an item. Use `@/lib/...` and `@/components/ui/...` imports between items. The target derives dependencies from imports.
- Review Light and Dark together after visual changes. Refresh the README screenshots when the displayed palette changes. Keep interaction instructions on the live preview and out of the static screenshots.

## Build and verify

Use Node.js 22 or newer.

```sh
npm ci
npm test
```

`npm test` runs a strict build, checks colour contrast, and validates the generated themes and installer. Use `node build.mjs --strict preview` to rebuild just the preview, or replace `preview` with the target names you need. After changing packaging, run `npm run release` and verify the archives and `SHA256SUMS`.

## Installer and releases

- Keep app detection, installation, and opt-in activation in the shared Node installer. The shell and PowerShell downloaders fetch and verify the release bundle before handing off to it.
- Preserve existing app settings and back up files before replacing them. When activation needs a manual step, install the theme files and give the user the app-specific setting or import path. Release installs copy files so they work after the temporary download is removed.
- Write Conventional Commit messages. Release Please uses them to propose version and changelog updates. The release workflow packages the themes and installers for GitHub Releases. The Pages workflow publishes the generated palette preview.
- Keep the README focused on how to use the theme. Put development instructions at the end and describe behaviour that the project supports.
