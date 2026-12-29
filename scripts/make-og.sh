#!/usr/bin/env bash
# Builds public/og.webp (1200x630) from the bouquet crops.
set -euo pipefail
cd "$(dirname "$0")/.."

SERIF="${OG_SERIF:-/usr/share/fonts/liberation-serif-fonts/LiberationSerif-Regular.ttf}"
ITALIC="${OG_ITALIC:-/usr/share/fonts/liberation-serif-fonts/LiberationSerif-Italic.ttf}"
SANS="${OG_SANS:-/usr/share/fonts/liberation-sans-fonts/LiberationSans-Regular.ttf}"

magick -size 1200x630 xc:'#FBF6F1' \
  -fill '#F3DDD3' -draw 'rectangle 740,0 1199,629' \
  -stroke '#1C1718' -strokewidth 3 -draw 'line 740,0 740,629' \
  -stroke '#C39A54' -strokewidth 1 -draw 'line 744,0 744,629' -stroke none \
  \( public/hero-roses.webp -crop 500x500+45+52 +repage -resize 300x300 -gravity center -extent 300x300 -bordercolor '#1C1718' -border 3 -page +330+180 \) \
  \( public/buket/graduation-pink.webp -resize 200x200 -gravity center -extent 200x200 -bordercolor '#C39A54' -border 2 -page +790+80 \) \
  \( public/buket/engagement-ungu.webp -resize 200x200 -gravity center -extent 200x200 -bordercolor '#1C1718' -border 2 -page +970+340 \) \
  -flatten +repage -page +0+0 +gravity \
  -font "$ITALIC" -pointsize 66 -fill '#96543C' -annotate +90+120 'Maiivé Florist' \
  -font "$SERIF" -pointsize 40 -fill '#3A2620' -annotate +90+555 'Buket satin, uang, dan boneka' \
  -font "$SANS" -pointsize 20 -fill '#5B453D' -annotate +90+595 'Tigaraksa, Balaraja, Citra Raya, Kab. Tangerang' \
  -strip -quality 84 public/og.webp

magick identify public/og.webp
