#!/usr/bin/env bash

set -uo pipefail

mkdir -p snapshots/raw snapshots/out

routes=(
  "home|https://stellun.space/"
  "about|https://stellun.space/about"
  "launches|https://stellun.space/launches"
  "sky|https://stellun.space/sky"
  "tracker|https://stellun.space/tracker"
  "satellite|https://stellun.space/tracker/25544"
  "weather|https://stellun.space/weather"
  "conditions|https://stellun.space/conditions"
  "neo|https://stellun.space/neo"
  "deepspace|https://stellun.space/deepspace"
  "mars|https://stellun.space/mars"
  "roman|https://stellun.space/roman"
  "flow|https://stellun.space/flow"
  "intelligence|https://stellun.space/intelligence"
  "reading-list|https://stellun.space/academy?tab=resources"
  "privacy|https://stellun.space/privacy"
  "terms|https://stellun.space/terms"
  "deepspace-sun|https://stellun.space/deepspace/sun"
  "deepspace-mercury|https://stellun.space/deepspace/mercury"
  "deepspace-venus|https://stellun.space/deepspace/venus"
  "deepspace-earth|https://stellun.space/deepspace/earth"
  "deepspace-mars|https://stellun.space/deepspace/mars"
  "deepspace-jupiter|https://stellun.space/deepspace/jupiter"
  "deepspace-saturn|https://stellun.space/deepspace/saturn"
  "deepspace-uranus|https://stellun.space/deepspace/uranus"
  "deepspace-neptune|https://stellun.space/deepspace/neptune"
  "deepspace-voyager1|https://stellun.space/deepspace/voyager1"
  "deepspace-voyager2|https://stellun.space/deepspace/voyager2"
  "deepspace-newhorizons|https://stellun.space/deepspace/newhorizons"
  "deepspace-parkersolarprobe|https://stellun.space/deepspace/parkersolarprobe"
  "deepspace-jwst|https://stellun.space/deepspace/jwst"
  "deepspace-roman|https://stellun.space/deepspace/roman"
  "deepspace-juno|https://stellun.space/deepspace/juno"
)

failed=0

convert_to_jpeg() {
  local input="$1"
  local output="$2"
  local size_kb

  if ! convert "$input" -resize '1200x630^' -gravity center -extent 1200x630 \
    -strip -quality 78 "$output"; then
    return 1
  fi

  size_kb="$(du -k "$output" | cut -f1)"
  if [ "$size_kb" -gt 520 ]; then
    if ! convert "$input" -resize '1200x630^' -gravity center -extent 1200x630 \
      -strip -quality 65 "$output"; then
      return 1
    fi
  fi
}

for entry in "${routes[@]}"; do
  slug="${entry%%|*}"
  url="${entry#*|}"
  raw="snapshots/raw/${slug}.png"
  output="snapshots/out/${slug}.jpg"

  echo "::group::${slug}"
  echo "URL ${url}"
  if npx --yes playwright@1.57.0 screenshot --browser=chromium \
    --viewport-size=1200,630 --wait-for-timeout=8000 "$url" "$raw"; then
    if convert_to_jpeg "$raw" "$output"; then
      echo "OK ${slug} $(du -k "$output" | cut -f1)KB"
    else
      echo "::warning::JPEG conversion failed for ${slug}"
      failed=$((failed + 1))
      rm -f "$output"
    fi
  else
    echo "::warning::Screenshot failed for ${slug}"
    failed=$((failed + 1))
    rm -f "$output"
  fi
  echo "::endgroup::"
done

echo "::group::apod"
if apod_json="$(curl -fsSL --max-time 25 'https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY')"; then
  media_type="$(jq -r '.media_type // empty' <<<"$apod_json")"
  image_url="$(jq -r '.hdurl // .url // empty' <<<"$apod_json")"
  if [ "$media_type" = "image" ] && [ -n "$image_url" ]; then
    echo "Fetching APOD image"
    if curl -fsSL --max-time 90 -o snapshots/raw/apod-source.bin "$image_url"; then
      if convert_to_jpeg snapshots/raw/apod-source.bin snapshots/out/apod.jpg; then
        echo "OK apod $(du -k snapshots/out/apod.jpg | cut -f1)KB"
      else
        echo "::warning::APOD JPEG conversion failed; skip apod.jpg"
        rm -f snapshots/out/apod.jpg
      fi
    else
      echo "::warning::APOD image download failed; skip apod.jpg"
    fi
  else
    echo "::warning::APOD is not an image; skip apod.jpg"
  fi
else
  echo "::warning::NASA APOD API unavailable; skip apod.jpg"
fi
echo "::endgroup::"

echo "Route soft failures: ${failed}"
find snapshots/out -maxdepth 1 -type f -name '*.jpg' -print

if ! compgen -G "snapshots/out/*.jpg" >/dev/null; then
  echo "::error::No JPEGs produced"
  exit 1
fi
