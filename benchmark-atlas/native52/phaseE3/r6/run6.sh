set -euo pipefail
cd "$(dirname "$0")"
export RUN=${RUN:-test} PAGES=5 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
sha256sum --quiet -c lock.sha256
cat affected | xargs -P5 -n1 bash -ec 'node render.mjs "$1" >>"$RUN"/"$1".log 2>&1' _
test "$(find "$RUN/base" -maxdepth 2 -name '*.gz'|wc -l)" = 35
python blind.py $(cat affected) >"$RUN"/solve.log 2>&1
python photo.py export
RGB="$PWD/$RUN/optical" node photo.mjs >"$RUN/photo.log" 2>&1
python photo.py apply
python audit_all.py $(cat affected) >"$RUN"/gates.log 2>&1
python verify_predictions.py
python publish6.py
python archive_test.py
python residual.py
python metric.py
