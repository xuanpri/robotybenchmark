set -euo pipefail
export RUN=${RUN:-test} OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
python blind.py >"$RUN/solve.log" 2>&1 &
p=$!
python audit_all.py $(grep -vE '^(20|28|52)$' affected) >"$RUN/gates.log" 2>&1 &
q=$!
until [[ -s "$RUN/20-limited.json" && -s "$RUN/28-limited.json" && -s "$RUN/52-limited.json" ]]; do sleep 5; done
python photo.py export
RGB="$PWD/$RUN/optical" node photo.mjs >"$RUN/photo.log" 2>&1
python photo.py apply
python audit_all.py 20 28 52 >"$RUN/fine.log" 2>&1
wait "$p"
wait "$q"
python verify_predictions.py
python publish6.py
python archive_test.py
python residual.py
python metric.py
