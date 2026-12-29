set -eu
ids="24 25"
node phaseA/repair.mjs v24 $ids >revision24/render2.log 2>&1 &
a=$!
node phaseB/run.mjs $ids >revision24/b2.log 2>&1 &
b=$!
node phaseC/aliases.mjs >revision24/alias2.log 2>&1 &
c=$!
CHART_ROOT=revision24/revised node phaseC/chart.mjs $ids >revision24/chart2.log 2>&1 &
d=$!
wait "$a";wait "$b";wait "$c";wait "$d"
