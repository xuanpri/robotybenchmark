set -euo pipefail
cd "$(dirname "$0")"
export REVISION=E3 RETEST=1 OPENBLAS_NUM_THREADS=1
ids=$(python r3.py)
if [[ ${1:-} == --pixels ]]; then
 echo "$ids" | xargs -P10 -n1 bash -ec 'python solve.py "$1" >rerun/r3-"$1".log 2>&1 && echo "$1"' _ >pixel3.log
 python sensor.py
fi
test "$(sort -u pixel3.log|wc -l)" = 28
python certify.py $ids >cert3.log
test "$(grep -c ' OK ' cert3.log)" = 28
echo "$ids" | xargs -P10 -n1 bash -ec 'bash verify.sh "$1" >final/"$1".log 2>&1 && echo "$1"' _ >fixed3.log
python certify.py $ids >cert3.log
test "$(grep -c ' OK ' cert3.log)" = 28
