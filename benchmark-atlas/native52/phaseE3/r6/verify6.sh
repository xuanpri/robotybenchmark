set -euo pipefail
cd "$(dirname "$0")"
sha256sum --quiet -c lock.sha256
python timing.py >timing.log
python label.py
python ../../gallery.py
python ../sites/audit_release.py >main-release.log
node main-gallery-test.mjs >main-browser.log 2>&1 &
p=$!
RUN=reg node test-blind.mjs >reg/browser.log 2>&1 &
r=$!
RUN=test node test-blind.mjs >test/browser.log 2>&1
wait "$p"
wait "$r"
find test/base -type f -print0|sort -z|xargs -0 sha256sum >test/raw.sha256
sha256sum test/*.json test/*.csv test/optical/*.out >>test/raw.sha256
sha256sum -c test/raw.sha256 --quiet
