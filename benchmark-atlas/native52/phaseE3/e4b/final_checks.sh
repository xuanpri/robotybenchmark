set -euo pipefail
export OPENBLAS_NUM_THREADS=1 RUN=test
sha256sum -c --quiet lock.sha256
sha256sum -c --quiet secondary.sha256
python timing.py >timing.log
python diagnostics.py >diagnostics.log
python evidence_pairs.py >anchors.log
python crosscheck.py
python make_links.py
python ../../gallery.py
node main-gallery-test.mjs >main-browser.log 2>&1
node test-blind.mjs >test/browser.log 2>&1
for dir in test;do
 find "$dir/base" -type f -print0 |sort -z|xargs -0 sha256sum >"$dir/raw.sha256"
 sha256sum "$dir"/*.json "$dir"/*.csv "$dir"/summary.html >>"$dir/raw.sha256"
 if [[ "$dir" == test ]];then sha256sum test/optical/*.out test/precision/*.out >>test/raw.sha256;fi
 sha256sum -c "$dir/raw.sha256" --quiet
done
