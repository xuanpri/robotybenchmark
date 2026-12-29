#!/usr/bin/env bash
# Rebuild local synthetic RGB caches from the archived optical grids.
set -eu
cd "$(dirname "$0")/.."
export OPENBLAS_NUM_THREADS=1
keys() {
  for path in phaseE1/"$1"/*.json; do
    key=$(basename "$path" .json)
    if [[ "$1" == charts && -f phaseE1/approved/${key:0:2} ]]; then continue; fi
    if [[ "$1" == fine && ( "$key" == *part* || "$key" == 043 ) ]]; then continue; fi
    echo "$key"
  done
}
node phaseE1/render.mjs $(keys charts)
NEW=1 node phaseE1/render.mjs $(keys optics)
node phaseE1/fine.mjs $(keys fine)
node phaseE1/zoom.mjs $(keys zoom)
python phaseE1/bench.py
