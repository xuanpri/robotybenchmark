set -euo pipefail
cd "$(dirname "$0")"
export RUN=${RUN:-test} PAGES=5
mkdir -p "$RUN"
sha256sum -c lock.sha256
node oven.mjs 01 >"$RUN"/01.log 2>&1 &
pid=$!
seq -w 02 52 | xargs -P5 -n 11 bash -ec 'node render.mjs "$@" >"$RUN"/"$1".log 2>&1' _
wait "$pid"
