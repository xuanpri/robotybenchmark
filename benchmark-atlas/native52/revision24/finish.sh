set -eu
export PATH="$HOME/miniconda3/envs/opsd/bin:$PATH"
while [ ! -f revision24/lift/203/index.json ] || [ ! -s revision24/result.log ]; do sleep 2; done
mv phaseC/charts/20{2,3} revision24/refit/
mv revision24/lift/20{2,3} phaseC/charts/
cd phaseC
python -c "from build import *; bank(Path('charts/202'));bank(Path('charts/203'))"
python predict.py 20
python score.py >../revision24/results-final.log
python sanity.py
python verify.py >verify.log
python regression.py >regression.log
python cues.py >cues.log
python review.py
python report.py
cat summary.csv |head -2
