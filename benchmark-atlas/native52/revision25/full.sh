set -eu
export PATH="$HOME/miniconda3/envs/opsd/bin:$PATH"
cd phaseC
python predict.py 08 10 11 12 13 16 24 28 >../revision25/run1.log 2>&1 & a=$!
python predict.py 30 33 37 43 46 51 >../revision25/run2.log 2>&1 & b=$!
python predict.py 02 03 05 06 07 09 14 17 18 19 20 21 22 23 25 26 27 29 31 32 34 36 39 40 41 44 45 47 48 52 >../revision25/control.log 2>&1 & c=$!
wait $a;wait $b;wait $c
