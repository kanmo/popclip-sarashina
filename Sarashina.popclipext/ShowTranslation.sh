#!/bin/bash

# Keep the result on stdin and wait only for the panel's ready signal.
exec 3<&0
IFS= read -r status < <(exec "$(dirname "$0")/TranslationPanel.js" "$1" <&3 3<&- 2>/dev/null)
if [[ "$status" != ready ]]; then
  echo "結果ウィンドウを表示できませんでした。" >&2
  exit 1
fi
