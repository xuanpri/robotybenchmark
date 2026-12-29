set -euo pipefail
export RUN=$1 PAGES=4 OPENBLAS_NUM_THREADS=1
shift
test ! -e "$RUN"
mkdir "$RUN"
sha256sum -c --quiet lock.sha256
sha256sum additional.py additional.sh impact_fit.py apply_impact.py lock.sha256 >"$RUN/lock.sha256"
python -c 'import secrets;print(600000000+secrets.randbelow(100000000))' >"$RUN/seed"
python additional.py "$(cat "$RUN/seed")" "$@" >"$RUN/generation.log"
node render.mjs "$@" >"$RUN/render.log" 2>&1
python blind.py "$@" >"$RUN/solve.log" 2>&1
python apply_impact.py
python audit_all.py "$@" >"$RUN/audit.log" 2>&1
sha256sum -c --quiet "$RUN/lock.sha256"
