set -euo pipefail
cd "$(dirname "$0")"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
mkdir -p ../regression4 ../oven4 dev
if [ ! -f ../regression4/certify.py ];then
 (cd ../sites && tar --exclude=holdout --exclude=development -cf - .) | (cd ../regression4 && tar -xf -)
 cp -a ../oven/. ../oven4/
fi
(
 cd ../oven4
 python solve.py && python checkA.py && python gate.py && python verify.py
) >dev/01.log 2>&1 &
pid=$!
(
 cd ../regression4
 bash batch.sh >../r4/dev/solved.log
 python sensor.py
 python certify.py >../r4/dev/check.log
 test "$(grep -c ' OK ' ../r4/dev/check.log)" = 51
 export REVISION=E3 RETEST=1
 seq -w 02 52 | xargs -P8 -n1 bash -ec 'bash verify.sh "$1" >../r4/dev/"$1".log 2>&1 && echo "$1"' _ >../r4/dev/checked.log
 python certify.py >../r4/dev/check.log
 test "$(grep -c ' OK ' ../r4/dev/check.log)" = 51
 python publish.py
)
wait "$pid"
