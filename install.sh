#!/bin/sh
# Download and verify the latest Bandstand release, then run its installer.
set -eu

fail() {
  printf 'Bandstand: %s\n' "$*" >&2
  exit 1
}

download() {
  if [ "${BANDSTAND_GITHUB_CLI:-0}" = 1 ]; then
    gh release download --repo "$repository" --pattern "$1" --output "$2"
  else
    curl --proto '=https' --proto-redir '=https' --connect-timeout 10 -fsSL "$base/$1" -o "$2"
  fi
}

main() {
  fetcher=curl
  if [ "${BANDSTAND_GITHUB_CLI:-0}" = 1 ]; then fetcher=gh; fi
  for command in "$fetcher" node unzip; do
    command -v "$command" >/dev/null 2>&1 || fail "Install $command first."
  done
  node -e 'process.exitCode = Number(process.versions.node.split(".")[0]) < 22 ? 1 : 0' ||
    fail "Node.js 22 or newer is required."

  repository=literallyJoel/bandstand
  base=https://github.com/$repository/releases/latest/download
  work=$(mktemp -d "${TMPDIR:-/tmp}/bandstand.XXXXXX")
  trap 'rm -rf -- "$work"' EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM

  printf 'Finding the latest Bandstand release…\n'
  download SHA256SUMS "$work/SHA256SUMS" ||
    fail "Could not find a published Bandstand release. See https://github.com/literallyJoel/bandstand/releases."
  archive=$(awk '
    length($1) == 64 && $1 ~ /^[0-9a-f]+$/ && $2 ~ /^bandstand-[0-9][0-9A-Za-z.+-]*[.]zip$/ {
      print $2
      found++
    }
    END { if (found != 1) exit 1 }
  ' "$work/SHA256SUMS") || fail "The release checksum list does not identify one complete Bandstand archive."

  printf 'Downloading %s…\n' "$archive"
  download "$archive" "$work/$archive" ||
    fail "Could not download $archive. If a new release just landed, run the installer again."
  expected=$(awk -v name="$archive" '$2 == name {print $1}' "$work/SHA256SUMS")
  node -e '
    const { createHash } = require("node:crypto");
    const { readFileSync } = require("node:fs");
    const [file, expected] = process.argv.slice(1);
    const actual = createHash("sha256").update(readFileSync(file)).digest("hex");
    process.exitCode = actual === expected ? 0 : 1;
  ' "$work/$archive" "$expected" || fail "The archive checksum did not match. Try the download again."

  unzip -q "$work/$archive" -d "$work/unpacked" || fail "Could not extract the release."
  # A piped installer reads its script on stdin. Give the picker the terminal.
  if [ -t 0 ]; then
    node "$work/unpacked/install.mjs" --copy "$@"
  elif ( : </dev/tty ) 2>/dev/null; then
    node "$work/unpacked/install.mjs" --copy "$@" </dev/tty
  else
    node "$work/unpacked/install.mjs" --copy "$@" </dev/null
  fi
}

main "$@"
