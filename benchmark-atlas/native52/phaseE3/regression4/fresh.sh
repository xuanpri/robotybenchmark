set -eu
python refresh.py "$1"
REVISION=E3 RETEST=1 bash verify.sh "$1"
cp "results/$1/gates.json" "gates/$1.json"
python certify.py "$1"
