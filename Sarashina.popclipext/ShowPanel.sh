#!/bin/bash

case "$1" in
  translation) panel=TranslationPanel.ts ;;
  speech) panel=SpeechPanel.ts ;;
  *) exit 1 ;;
esac
shift

# Keep the result on stdin and wait only for the panel's ready signal.
exec 3<&0
IFS= read -r status < <(exec /usr/bin/osascript -l JavaScript "$(dirname "$0")/$panel" "$@" <&3 3<&- 2>/dev/null)
if [[ "$status" != ready ]]; then
  echo "結果ウィンドウを表示できませんでした。" >&2
  exit 1
fi
