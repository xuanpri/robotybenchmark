set -euo pipefail
export RUN=${RUN:-test} OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
python blind.py >"$RUN/solve.log" 2>&1 &
p=$!
python audit_all.py $(grep -vE '^(20|28|32|35|46|52)$' affected) >"$RUN/gates.log" 2>&1 &
q=$!
until [[ -s "$RUN/20-limited.json" && -s "$RUN/28-limited.json" && -s "$RUN/52-limited.json" ]]; do sleep 5; done
python photo.py export
RGB="$PWD/$RUN/optical" node photo.mjs >"$RUN/photo.log" 2>&1
python photo.py apply
until [[ -s "$RUN/32-full.json" && -s "$RUN/32-limited.json" && -s "$RUN/35-full.json" && -s "$RUN/46-limited.json" ]]; do sleep 5; done
python optics.py export
RGB="$PWD/$RUN/precision" node precise.mjs >"$RUN/precise.log" 2>&1
python optics.py apply
python audit_all.py 20 28 32 35 46 52 >"$RUN/fine.log" 2>&1
wait "$p"
wait "$q"
python verify_predictions.py
python publish6.py
python archive_test.py
python residual.py
python metric.py
