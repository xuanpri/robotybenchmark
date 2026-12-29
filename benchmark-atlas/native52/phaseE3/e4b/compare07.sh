set -eu
mkdir -p gate-door-new/base/07 ungated/base/07
cp door-new/base/07/{sampling,worlds}.json gate-door-new/base/07/
cp gate-new/base/07/{sampling,worlds}.json ungated/base/07/
RUN=gate-door-new node culled.mjs 07 >gate-door-new/render.log 2>&1 &
one=$!
RUN=ungated node render.mjs 07 >ungated/render.log 2>&1
wait "$one"
RUN=gate-door-new python blind.py 07 >gate-door-new/solve.log
RUN=gate-door-new python audit_all.py 07 >gate-door-new/audit.log
