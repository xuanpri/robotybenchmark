set -e
node phaseA/repair.mjs v25 49 42 >revision25/a.log 2>&1 & a=$!
node phaseB/run.mjs 49 42 >revision25/b.log 2>&1 & b=$!
node revision25/pair-after.mjs >revision25/new.log 2>&1 & c=$!
CHART_ROOT=revision25/charts node phaseC/chart.mjs 49 >revision25/chart.log 2>&1 & d=$!
wait $a;wait $b;wait $c;wait $d
