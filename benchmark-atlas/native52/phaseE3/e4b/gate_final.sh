set -eu
export RUN=gate-final PAGES=5 OPENBLAS_NUM_THREADS=1
mkdir "$RUN"
sha256sum --quiet -c lock.sha256
sha256sum latest.py culled.mjs gate_final.sh occlusion.js forklift.py lock.sha256 >"$RUN/lock.sha256"
python -c 'import secrets;print(1200000000+secrets.randbelow(100000000))' >"$RUN/seed"
python latest.py "$(cat "$RUN/seed")" 07 >"$RUN/generation.log"
mkdir -p gate-reference/base/07
cp "$RUN/base/07/"{sampling,worlds}.json gate-reference/base/07/
RUN=gate-reference node render.mjs 07 >gate-reference/render.log 2>&1 &
pid=$!
node culled.mjs 07 >"$RUN/render.log" 2>&1
python blind.py 07 >"$RUN/solve.log"
python forklift.py
python audit_all.py 07 >"$RUN/audit.log"
wait "$pid"
sha256sum --quiet -c "$RUN/lock.sha256"
