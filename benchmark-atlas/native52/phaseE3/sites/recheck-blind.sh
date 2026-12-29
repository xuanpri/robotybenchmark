#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
sha256sum -c holdout/lock.sha256
if [[ ${1:-} == --generate ]]; then
 # Deterministically reconstruct the same draws. Never overwrite a completed result.
 python holdout.py
 bash render-blind.sh
 python blind.py
fi
python verify_predictions.py
python generalize.py
node test-blind.mjs
