set -euo pipefail
cd "$(dirname "$0")"
export RUN=${RUN:-test} PAGES=5 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
sha256sum --quiet -c lock.sha256
node oven.mjs 01 >"$RUN"/01.log 2>&1 &
pid=$!
(echo 20 35 25 28 32 31 52 46 44;seq -w 02 51|grep -vE '^(20|25|28|31|32|35|44|46)$') | xargs -P6 -n 3 bash -ec 'node render.mjs "$@" >>"$RUN"/"$1".log 2>&1' _
wait "$pid"
test "$(find "$RUN/base" -maxdepth 2 -name '*.gz'|wc -l)" = 260
