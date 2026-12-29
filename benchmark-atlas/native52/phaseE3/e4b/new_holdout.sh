#!/usr/bin/env bash
# Independent run in a new directory only. No model calls.
set -euo pipefail
cd "$(dirname "$0")"
export RUN="${1:?Supply an unused output directory name}" OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 PAGES=5
[[ "$RUN" =~ ^[a-zA-Z0-9_-]+$ ]]
mkdir "$RUN"
sha256sum -c --quiet lock.sha256
sha256sum -c --quiet revision.sha256
python -c 'import secrets;print(1300000000+secrets.randbelow(500000000))' >"$RUN/seed"
xargs -a affected -P10 -n1 python revised.py generate "$(cat "$RUN/seed")" >"$RUN/generation.log"
python verify_seeds.py
node oven.mjs 01 >"$RUN/01.log"
node culled.mjs 07 >"$RUN/07.log"
grep -vE '^(01|07)$' affected|xargs -P5 -n3 node render.mjs >"$RUN/render.log"
python ball_count.py >"$RUN/count.log"
python blind.py >"$RUN/solve.log"
python forklift.py
python arm_apply.py
python revised.py smoke
python apply_impact.py
python photo.py export
RGB="$PWD/$RUN/optical" node photo.mjs >"$RUN/photo.log"
python photo.py apply
python optics.py export
RGB="$PWD/$RUN/precision" node precise.mjs >"$RUN/precise.log"
python optics.py apply
RGB="$PWD/$RUN/precision" node wide.mjs >"$RUN/wide.log"
python wide.py apply 52-limited
xargs -a affected -P5 -n1 python revised.py audit >"$RUN/audit.log"
python verify_predictions.py
python publish6.py
python archive_test.py
python residual.py
python diagnostics.py
python single.py >"$RUN/single.log"
python evidence_pairs.py
node test-blind.mjs >"$RUN/browser.log"
sha256sum -c --quiet revision.sha256
sha256sum -c --quiet lock.sha256
