for s in 07 12; do
 python hunt.py $s '[12,12,0.18,0.02,5]' &
 python hunt.py $s '[14,28,0.2,0.02,10]' &
done
wait
