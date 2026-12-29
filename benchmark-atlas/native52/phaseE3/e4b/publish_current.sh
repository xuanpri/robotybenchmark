set -euo pipefail
export RUN=current
python current.py >current.log
python diagnostics.py >current/diagnostics.log
python ../../gallery.py
node main-gallery-test.mjs >current/main-browser.log 2>&1
RUN=confirm node test-confirm.mjs >confirm/browser.log 2>&1
node test-blind.mjs >current/browser.log 2>&1
for dir in confirm smoke gate-final gate-new gate-test gate-confirm; do
 sha256sum -c "$dir/lock.sha256" --quiet 2>/dev/null || test ! -e "$dir/lock.sha256"
 find "$dir/base" -type f -print0|sort -z|xargs -0 sha256sum >"$dir/raw.sha256"
 sha256sum "$dir"/*.json >>"$dir/raw.sha256"
 sha256sum --quiet -c "$dir/raw.sha256"
done
sha256sum current/*.csv current/summary.html confirm/summary.html >current/index.sha256
sha256sum --quiet -c current/index.sha256
