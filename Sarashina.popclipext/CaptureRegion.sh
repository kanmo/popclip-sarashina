#!/bin/bash
set -eu

# Isolate simultaneous captures and remove image data on exit.
workdir=$(mktemp -d)
trap 'rm -rf "$workdir"' EXIT
image="$workdir/region.png"
/usr/sbin/screencapture -ixd -s -t png "$image" || {
  if [[ -s "$image" ]]; then exit 1; fi
  exit 0
}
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
