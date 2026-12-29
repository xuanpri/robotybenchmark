set -eu
until test -s aux/163.npz;do sleep 3; done
python predict.py 16 >>final.log
python score.py >scores.log
python verify.py >verify.log
python report.py
python review.py
cat summary.csv; tail -2 verify.log
