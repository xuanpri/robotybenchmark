set -euo pipefail
cd "$(dirname "$0")"
export RUN=${RUN:-test} PAGES=5
sha256sum -c lock.sha256
node oven.mjs 01 >"$RUN"/01.log 2>&1 &
pid=$!
seq -w 02 52 | xargs -P6 -n 3 bash -ec 'node render.mjs "$@" >>"$RUN"/"$1".log 2>&1' _
wait "$pid"
test "$(find "$RUN/base" -maxdepth 2 -name '*.gz'|wc -l)" = 260
