set -euo pipefail
export OPENBLAS_NUM_THREADS=1 RUN=test
sha256sum -c --quiet lock.sha256
sha256sum -c --quiet secondary.sha256
python timing.py >timing.log
python diagnostics.py >diagnostics.log
node test-blind.mjs >test/browser.log 2>&1
find test/base -type f -print0 |sort -z|xargs -0 sha256sum >test/raw.sha256
sha256sum test/*.json test/*.csv test/summary.html test/optical/*.out >>test/raw.sha256
sha256sum -c test/raw.sha256 --quiet
