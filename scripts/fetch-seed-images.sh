#!/usr/bin/env bash
# Fetch seed images for the MARSHALL demo catalog via z-ai image-search.
set -u
cd /home/z/my-project
OUT=/tmp/seed-imgs
mkdir -p "$OUT" public/uploads/seed

declare -A QUERIES=(
  [banner1]="modern home appliances showroom interior with refrigerators and washing machines"
  [banner2]="bright modern kitchen with premium home appliances"
  [banner3]="home electronics store interior with TV display wall"
  [store-story]="appliance store salesperson presenting refrigerator to customer"
  [kitchen-story]="cozy modern kitchen interior with stainless steel appliances"
  [fridge]="stainless steel side by side refrigerator in modern kitchen"
  [washer]="front load washing machine white background product photo"
  [tv]="4k smart led television on tv stand living room"
  [microwave]="microwave oven product photo white background"
  [dishwasher]="built-in dishwasher product photo kitchen"
  [stove]="gas cooking range oven stainless steel product photo"
  [vacuum]="cordless vacuum cleaner product photo"
  [ac]="split air conditioner indoor unit on wall"
  [kettle]="electric kettle stainless steel product photo"
  [cooker]="electric rice cooker product photo white background"
)

pids=()
for key in "${!QUERIES[@]}"; do
  z-ai image-search -q "${QUERIES[$key]}" --count 2 --no-rank --gl us -o "$OUT/$key.json" &
  pids+=($!)
done
for p in "${pids[@]}"; do wait "$p"; done

# Extract first reachable OSS url and download as jpg
for key in "${!QUERIES[@]}"; do
  url=$(python3 -c "
import json,sys
try:
    d=json.load(open('$OUT/$key.json'))
    for r in d.get('results',[]):
        u=r.get('original_url','')
        if u: print(u); break
except Exception: pass
" 2>/dev/null)
  if [ -n "$url" ]; then
    curl -sL --max-time 60 -o "public/uploads/seed/$key.jpg" "$url" && echo "OK  $key  <- $url"
  else
    echo "MISS $key"
  fi
done
ls -la public/uploads/seed/ | head -25
