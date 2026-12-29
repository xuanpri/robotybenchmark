set -euo pipefail
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
mkdir -p "$RUN"
cat affected|xargs -P12 -n1 python generate.py "$1" >"$RUN/generation.log" 2>&1
test "$(grep -c ' OK ' "$RUN/generation.log")" = 52
