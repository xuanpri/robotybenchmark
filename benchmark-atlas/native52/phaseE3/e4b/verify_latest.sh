set -euo pipefail
export RUN=${RUN:-confirm} PAGES=5 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
sha256sum --quiet -c lock.sha256
test ! -e "$RUN"
mkdir "$RUN"
sha256sum latest.py ball_count.py arm.py arm_apply.py apply_impact.py impact_fit.py wide.py wide.mjs verify_latest.sh lock.sha256 >"$RUN/lock.sha256"
python -c 'import secrets;print(800000000+secrets.randbelow(100000000))' >"$RUN/seed"
ids="07 17 29 43 50 52"
python latest.py "$(cat "$RUN/seed")" $ids >"$RUN/generation.log"
echo 52 07 50 17 29 43|xargs -n2 -P3 node render.mjs >"$RUN/render.log" 2>&1 &
renderer=$!
until [[ $(find "$RUN/base/52" -name '*.gz'|wc -l) = 5 ]]; do sleep 3;done
python blind.py 52 >"$RUN/dye.log" 2>&1
(
python photo.py export 52
RGB="$PWD/$RUN/optical" node photo.mjs >"$RUN/photo.log" 2>&1
python photo.py apply 52
python optics.py export 52-limited
RGB="$PWD/$RUN/precision" node precise.mjs >"$RUN/precise.log" 2>&1
RGB="$PWD/$RUN/precision" node wide.mjs >"$RUN/wide.log" 2>&1
python wide.py apply 52-limited
) &
dye=$!
wait "$renderer"
python ball_count.py >"$RUN/count.log" 2>&1
python blind.py 07 17 29 43 50 >"$RUN/solve.log" 2>&1
python arm_apply.py
python apply_impact.py
wait "$dye"
python audit_all.py $ids >"$RUN/audit.log" 2>&1
sha256sum --quiet -c "$RUN/lock.sha256"
