#!/bin/bash
set -eu

# Remove temporary image data after preparing the request.
workdir=$(mktemp -d)
trap 'rm -rf "$workdir"' EXIT
image="$workdir/image.png"

source_url=$(/usr/bin/osascript -l JavaScript "$(dirname "$0")/ClipboardImage.ts" "$image")
if [[ -n "$source_url" ]]; then
  # Some browsers copy a single HTML image instead of bitmap data.
  max_bytes=$((24 * 1024 * 1024))
  /usr/bin/curl --disable --fail --silent --show-error --location --globoff \
    --proto '=https' --proto-redir '=https' --max-time 15 --max-filesize "$max_bytes" \
    --output "$workdir/original" -- "$source_url"
  /usr/bin/sips -s format png "$workdir/original" --out "$image" >/dev/null
fi
[[ -s "$image" ]] || exit 0

# Pad small or narrow selections before fitting the API pixel budget.
dimensions=$(/usr/bin/sips -g pixelWidth -g pixelHeight "$image")
read -r width height <<< "$(awk '/pixelWidth:/ {w=$2} /pixelHeight:/ {h=$2} END {print w,h}' <<< "$dimensions")"
min_side=224 # sqrt(50,176)
max_ratio=200
max_pixels=2304000
pad_width=$(( (height + max_ratio - 1) / max_ratio ))
pad_height=$(( (width + max_ratio - 1) / max_ratio ))
(( pad_width >= min_side )) || pad_width=$min_side
(( pad_height >= min_side )) || pad_height=$min_side
(( pad_width >= width )) || pad_width=$width
(( pad_height >= height )) || pad_height=$height
if (( pad_width != width || pad_height != height )); then
  /usr/bin/sips --padToHeightWidth "$pad_height" "$pad_width" "$image" >/dev/null
fi

if (( pad_width * pad_height > max_pixels )); then
  # Derive the long side from the rounded short side to preserve the aspect limit.
  read -r out_w out_h <<< "$(awk -v w="$pad_width" -v h="$pad_height" -v cap="$max_pixels" 'BEGIN {
    if (w >= h) { y=int(sqrt(cap*h/w)); x=int(y*w/h) }
    else { x=int(sqrt(cap*w/h)); y=int(x*h/w) }
    print x,y
  }')"
  /usr/bin/sips -z "$out_h" "$out_w" "$image" >/dev/null
fi

/usr/bin/base64 -i "$image"
