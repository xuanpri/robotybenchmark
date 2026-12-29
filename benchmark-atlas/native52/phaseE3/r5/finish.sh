#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
sha256sum -c --quiet lock.sha256
python compare5.py >comparison.log
python residual.py >residual.log
python stats5.py >stats.log
test "$(find test/base -name '*.png'|wc -l)" = 18720
find test/base -type f -print0|sort -z|xargs -0 sha256sum >test/raw.sha256
sha256sum test/*.json test/*.csv >>test/raw.sha256
node main-gallery-test.mjs >main-browser.log 2>&1 &
pid=$!
node test-blind.mjs >test-browser.log 2>&1
wait "$pid"
