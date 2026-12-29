set -eu
cd "$(dirname "$0")/.."
export OPENBLAS_NUM_THREADS=1 PHASE_D_PROFILE=fixed
python phaseE1/evidence.py
python phaseE1/pairs.py
python phaseE1/revalidate.py
python phaseD/check-final.py
python phaseE1/batch.py
python phaseE1/gallery.py
python phaseE1/check.py
python phaseE1/report.py
python gallery.py
node phaseE1/gallery-test.mjs
node repair/gallery-test.mjs
