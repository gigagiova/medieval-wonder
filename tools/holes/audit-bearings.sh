#!/usr/bin/env bash
# Run from the project root. Use a new output directory per build.
set -euo pipefail
out=${1:?Usage: bash tools/holes/audit-bearings.sh NEW_DIRECTORY [--mid]}
shift
mkdir -p "$(dirname "$out")"
mkdir "$out"
node tools/holes/bearings.mjs --test
node --import tsx tools/holes/export-surfaces.ts "$out" "$@"
node tools/holes/bearings.mjs "$out"
cxx=${CXX:-c++}
"$cxx" -O3 -std=c++17 tools/holes/islands.cpp -o "$out/islands"
"$out/islands" "$out" > "$out/islands.csv"
python3 -u tools/holes/bearing-views.py "$out"
"$cxx" -O3 -std=c++17 tools/holes/cards.cpp -o "$out/render-cards"
"$out/render-cards" "$out" < "$out/bearing-cameras.txt" > "$out/bearing-cards.txt"
mv "$out/cards" "$out/bearing-cards"
node -e 'for (const row of JSON.parse(require("fs").readFileSync(process.argv[1]))) console.log(row.face)' "$out/bearings.json" > "$out/faces"
mapfile -t faces < "$out/faces"
node --import tsx tools/holes/trace-surface.ts "$out" "${faces[@]}" > "$out/bearing-sources.txt"
python3 tools/holes/bearing-report.py "$out"
echo "Review $out/bearings.html"
