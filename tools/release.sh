#!/usr/bin/env bash
# Creates the files of a release in release/: a zip of the static files, and the notes from CHANGELOG.md.
# Usage: tools/release.sh v1.0.0
set -euo pipefail
cd "$(dirname "$0")/.."

version=$(node -p "require('./package.json').version")
if [ "${1:-}" != "v$version" ]; then
  echo "The tag is '${1:-}', but package.json has the version $version" >&2
  exit 1
fi

rm -rf release
mkdir release
# the section of this version, without its heading
awk -v heading="## $version" '$0 == heading { found = 1; next } /^## / { found = 0 } found' CHANGELOG.md > release/notes.md
if ! grep -q '[^[:space:]]' release/notes.md; then
  echo "CHANGELOG.md has no section '## $version'" >&2
  exit 1
fi

pnpm build
folder="clui-$version"
cp -r build "release/$folder"
cp docs/SETUP.md LICENSE "release/$folder/"
(cd release && zip -qr "$folder.zip" "$folder" && rm -r "$folder")
echo "Created release/$folder.zip"
