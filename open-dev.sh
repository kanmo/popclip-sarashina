#!/bin/sh
set -eu
cd "$(dirname "$0")"

# Copy the working tree so local edits are included in each install.
source=Sarashina.popclipext
package=.build/SarashinaDev.popclipext
mkdir -p "$package"
/usr/bin/rsync -a --delete "$source/" "$package/"

# Match the installed development extension and keep the signed release separate.
/usr/bin/sed \
  -e 's/^\/\/ name: Sarashina$/\/\/ name: Sarashina Dev/' \
  -e '/^\/\/ identifier: /s/$/.dev/' \
  "$source/Config.ts" > "$package/Config.ts"

open -a PopClip "$package"
