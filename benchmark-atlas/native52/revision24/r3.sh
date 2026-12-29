set -eu
ids="20 28"
node phaseA/repair.mjs v24 $ids >revision24/render3.log 2>&1 &
a=$!
node phaseB/run.mjs $ids >revision24/b3.log 2>&1 &
b=$!
node phaseC/aliases.mjs >revision24/alias3.log 2>&1 &
c=$!
CHART_ROOT=revision24/refit node phaseC/chart.mjs 20 24 28 >revision24/chart3.log 2>&1 &
d=$!
wait "$a";wait "$b";wait "$c";wait "$d"
