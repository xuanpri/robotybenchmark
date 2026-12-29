#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
if [ "${1:-}" = "--render" ]; then
  ids=$(python -c 'from common import *;print(" ".join(s for s in sites if (V/"base"/s/"0.gz").exists()))')
  FORCE=1 node render.mjs $ids
  CHART=1 node brake.mjs
fi
if [ "${1:-}" != "--evidence-only" ]; then
  python run.py
fi
python validate-release.py
python publish.py
python ../../gallery.py
node test.mjs
python summary.py
python finalcheck.py
