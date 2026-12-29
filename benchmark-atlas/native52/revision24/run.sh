set -eu
ids="02 20 21 23 24 25 28 31"
node phaseA/repair.mjs v24 $ids >revision24/render.log 2>&1 &
a=$!
node phaseB/run.mjs $ids >revision24/b.log 2>&1 &
b=$!
node phaseC/aliases.mjs >revision24/alias.log 2>&1 &
c=$!
CHART_ROOT=revision24/charts node phaseC/chart.mjs $ids >revision24/chart.log 2>&1 &
d=$!
wait "$a";wait "$b";wait "$c";wait "$d"
