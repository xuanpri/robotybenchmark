set -euo pipefail
cd "$(dirname "$0")"
export REVISION=E3 RETEST=1 OPENBLAS_NUM_THREADS=1
ids=$(python affected.py)
python certify.py $ids >updated.log
test "$(grep -c ' OK ' updated.log)" = 27
echo "$ids" | xargs -P10 -n1 bash -ec 'bash verify.sh "$1" >final/"$1".log 2>&1 && echo "$1"' _ >fixed.log
python certify.py $ids >updated.log
test "$(grep -c ' OK ' updated.log)" = 27
