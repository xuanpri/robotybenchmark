date
for dir in test reproduced;do
 echo "$dir"
 find "$dir/base" -maxdepth 2 -name '*.gz'|wc -l
 wc -l "$dir/solve.log"
 find "$dir/base" -name checks.json|wc -l
 tail -c180 "$dir/gates.log"
done
tail -c200 render.log
