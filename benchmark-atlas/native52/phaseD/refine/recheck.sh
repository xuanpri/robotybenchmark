#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
export PHASE_D_PROFILE=fixed OPENBLAS_NUM_THREADS=1
python phaseD/refine/revalidate.py
python phaseD/refine/solve.py
python phaseD/refine/solve.py --shuffle
python phaseD/verify.py
python phaseD/challenge.py --repaired
python phaseD/refine/accept.py
python phaseD/review.py
python phaseD/check-final.py
python gallery.py
node repair/gallery-test.mjs
node phaseD/gallery-test.mjs
