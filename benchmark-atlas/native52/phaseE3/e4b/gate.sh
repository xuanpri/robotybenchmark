set -euo pipefail
export PAGES=5 OPENBLAS_NUM_THREADS=1
sha256sum --quiet -c lock.sha256
test ! -e gate-new
mkdir gate-new
sha256sum latest.py culled.mjs gate.sh occlusion.js lock.sha256 >gate-new/lock.sha256
python -c 'import secrets;print(1100000000+secrets.randbelow(100000000))' >gate-new/seed
RUN=gate-new python latest.py "$(cat gate-new/seed)" 07 >gate-new/generation.log
for dir in test confirm;do
 mkdir -p "gate-$dir/base/07"
 cp "$dir/base/07/"{sampling,worlds}.json "gate-$dir/base/07/"
done
for dir in gate-test gate-confirm gate-new;do
 export RUN="$dir"
 node culled.mjs 07 >"$dir/render.log" 2>&1
 python blind.py 07 >"$dir/solve.log" 2>&1
 python audit_all.py 07 >"$dir/audit.log" 2>&1
done
sha256sum --quiet -c gate-new/lock.sha256
