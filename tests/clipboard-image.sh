#!/bin/bash
set -eu

cd "$(dirname "$0")/.."
workdir=$(mktemp -d)
trap 'rm -rf "$workdir"' EXIT

# Exercise the real reader without replacing the user's clipboard.
sed 's/const board = \$.NSPasteboard.generalPasteboard;/const board = $.NSPasteboard.pasteboardWithUniqueName; board.setStringForType($.NSProcessInfo.processInfo.environment.objectForKey("FIGURE_HTML"), "public.html");/' \
  Sarashina.popclipext/ClipboardImage.ts > "$workdir/reader.js"

read_html() {
  FIGURE_HTML="$1" /usr/bin/osascript -l JavaScript "$workdir/reader.js" "$workdir/image.png"
}

url='https://example.org/figure.png'
resolved=$(read_html "<html><body><img src='$url'></body></html>")
[[ "$resolved" == "$url" ]]
for invalid in "<img src='$url'><img src='$url'>" "<p>caption</p><img src='$url'>" "<img src='file:///tmp/figure.png'>"; do
  if read_html "$invalid" >/dev/null 2>&1; then
    exit 1
  fi
done
