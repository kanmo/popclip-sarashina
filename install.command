#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

# Build both launchers before replacing an installed copy.
mkdir -p .build
stage=$(mktemp -d .build/shortcut.XXXXXXXX)
cleanup() {
  if [[ -e "$stage/previous.app" ]]; then
    echo "旧版の退避先: $stage/previous.app" >&2
    return
  fi
  rm -rf "$stage"
}
trap cleanup EXIT
app="Sarashina Image.app"
script="Sarashina - コピーした図を説明.scpt"
contents="$stage/$app/Contents"
mkdir -p "$contents/MacOS" "$contents/Resources"
cp Shortcut/Info.plist "$contents/"
cp Sarashina.popclipext/{ClipboardImage.ts,PrepareImage.sh,ShowPanel.sh,TranslationPanel.ts,diagram.json} "$contents/Resources/"
swiftc -swift-version 6 -module-cache-path "$PWD/.build/Modules" Shortcut/*.swift -o "$contents/MacOS/SarashinaImage"
codesign --force --sign - "$stage/$app"
osacompile -o "$stage/$script" Shortcut/Explain.applescript
if [[ "${1:-}" == --build-only ]]; then
  echo "Build OK"
  exit 0
fi

applications="$HOME/Applications"
scripts="$HOME/Library/Scripts"
mkdir -p "$applications" "$scripts"
if [[ -e "$applications/$app" ]]; then
  identifier=$(plutil -extract CFBundleIdentifier raw "$applications/$app/Contents/Info.plist")
  [[ "$identifier" == io.github.kanmo.sarashina-image ]] || exit 1
  # Stop only this helper before replacing its executable and resources.
  pkill -x -f "$applications/$app/Contents/MacOS/SarashinaImage" || true
  mv "$applications/$app" "$stage/previous.app"
fi
if ! mv "$stage/$app" "$applications/$app"; then
  if [[ -d "$stage/previous.app" ]]; then
    mv "$stage/previous.app" "$applications/$app"
  fi
  exit 1
fi
mv "$stage/$script" "$scripts/$script"
if [[ -d "$stage/previous.app" ]]; then
  rm -rf "$stage/previous.app"
fi
open -g "$applications/$app"
sh open-dev.sh
