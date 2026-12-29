set -eu
export PAGES=5
node unseen01.mjs 01 >holdout/01.log 2>&1 &
seq -w 02 52 |xargs -n13 -P4 bash -ec 'node unseen.mjs "$@" >holdout/"$1".log 2>&1' _
wait
