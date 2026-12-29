set -euo pipefail
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
python blind.py "$@" >"$RUN"/solve.log 2>&1 &
child=$!
python audit_all.py "$@" >"$RUN"/gates.log 2>&1
wait "$child"
