set -euo pipefail
export PAGES=5 OPENBLAS_NUM_THREADS=1
sha256sum --quiet -c lock.sha256
test ! -e door-new
mkdir door-new
sha256sum latest.py door.mjs door.sh door.js lock.sha256 >door-new/lock.sha256
python -c 'import secrets;print(1000000000+secrets.randbelow(100000000))' >door-new/seed
RUN=door-new python latest.py "$(cat door-new/seed)" 07 >door-new/generation.log
for dir in test confirm;do
 mkdir -p "door-$dir/base/07"
 cp "$dir/base/07/"{sampling,worlds}.json "door-$dir/base/07/"
done
for dir in door-test door-confirm door-new;do
 export RUN="$dir"
 node door.mjs 07 >"$dir/render.log" 2>&1
 python blind.py 07 >"$dir/solve.log" 2>&1
 python audit_all.py 07 >"$dir/audit.log" 2>&1
done
sha256sum --quiet -c door-new/lock.sha256
