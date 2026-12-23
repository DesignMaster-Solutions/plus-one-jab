#!/bin/sh
# Six starter-data photos for the demo animals. Git-ignored: the host allows showing them in the demo, not handing them out.
# Needs `kaggle` logged in with the petfinder-adoption-prediction rules accepted. Usage: sh src/photos.sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p site/photos data/photos
while read -r name pet; do
  file="data/photos/$pet-1.jpg"
  [ -s "$file" ] || kaggle competitions download petfinder-adoption-prediction -f "train_images/$pet-1.jpg" -p "data/photos/$pet" -q </dev/null
  [ -s "$file" ] || cp "$(find "data/photos/$pet" -name '*.jpg' | head -1)" "$file"
  magick "$file" -auto-orient -resize "560x560>" -strip -quality 78 "site/photos/$name.webp"
done <<'LIST'
biscuit 13264f4f4
kopi b488dc067
tofu 1cd363542
rambo 72c626d6c
mochi f319a49de
boss 7983db8d9
LIST
