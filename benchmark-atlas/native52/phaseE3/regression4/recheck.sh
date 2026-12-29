#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
mkdir -p final results checks runs logs gates
python prep.py
if [[ ${1:-} == --pixels ]]; then
 bash batch.sh
 python sensor.py
fi
python certify.py > c.log
test "$(grep -c ' OK ' c.log)" = 51
export REVISION=E3 RETEST=1
seq -w 02 52 | xargs -P 10 -I{} bash -ec 'bash verify.sh "$1" >final/"$1".log 2>&1 && echo "$1"' _ {} >final.log
python certify.py > c.log
test "$(grep -c ' OK ' c.log)" = 51
python compare3.py
python publish.py
python ../../gallery.py
python audit_release.py
node test.mjs
