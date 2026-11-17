#!/usr/bin/env bash
# Retry failed seed image searches with limited concurrency.
set -u
cd /home/z/my-project
OUT=/tmp/seed-imgs
mkdir -p "$OUT" public/uploads/seed

declare -A QUERIES=(
  [banner1]="modern home appliances showroom interior"
  [banner2]="bright modern kitchen with premium appliances"
  [banner3]="home electronics store TV display wall"
  [store-story]="appliance store salesperson presenting refrigerator"
  [kitchen-story]="cozy modern kitchen interior stainless steel appliances"
  [fridge]="stainless steel refrigerator modern kitchen"
  [tv]="4k smart led television living room"
  [microwave]="microwave oven product photo"
  [dishwasher]="built-in dishwasher kitchen product"
  [stove]="gas cooking range oven stainless steel"
  [vacuum]="cordless vacuum cleaner product"
  [ac]="split air conditioner indoor unit wall"
  [cooker]="electric rice cooker product photo"
)

for key in "${!QUERIES[@]}"; do
  if [ -s "public/uploads/seed/$key.jpg" ]; then echo "SKIP $key (have file)"; continue; fi
  ok=0
  for attempt in 1 2; do
    z-ai image-search -q "${QUERIES[$key]}" --count 2 --no-rank --gl us -o "$OUT/$key.json" && ok=1 && break
    sleep 2
  done
  url=$(python3 -c "
import json
try:
    d=json.load(open('$OUT/$key.json'))
    for r in d.get('results',[]):
        u=r.get('original_url','')
        if u: print(u); break
except Exception: pass
" 2>/dev/null)
  if [ -n "$url" ]; then
    curl -sL --max-time 60 -o "public/uploads/seed/$key.jpg" "$url" && echo "OK  $key"
  else
    echo "MISS $key (attempted=$ok)"
  fi
done
echo "---- files ----"
ls -la public/uploads/seed/
