#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PHASE_D_PROFILE=fixed OPENBLAS_NUM_THREADS=1
python phaseA/recheck.py
python phaseB/audit.py
python phaseC/verify.py
python phaseD/verify.py
python phaseD/audit.py
python phaseD/schedule.py
python phaseD/pairs.py
python phaseD/challenge.py
python phaseD/dual.py
python phaseD/review.py
python phaseD/check-final.py
python gallery.py
node repair/gallery-test.mjs
node phaseD/gallery-test.mjs
