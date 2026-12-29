set -eu
cd "$(dirname "$0")/.."
export OPENBLAS_NUM_THREADS=1
python phaseE2/pixels.py
python phaseE2/geometry.py
python phaseE2/special.py
python phaseE2/report.py
