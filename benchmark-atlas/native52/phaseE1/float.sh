set -eu
python phaseE1/float.py
node phaseE1/fine.mjs 163part0 163part1 163part2 163part3
cat phaseE1/fine/163part{0,1,2,3}.bin >phaseE1/fine/163.tmp
mv phaseE1/fine/163.tmp phaseE1/fine/163.bin
