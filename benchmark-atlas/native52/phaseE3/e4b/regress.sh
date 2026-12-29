set -eu
export RUN=reg
python regress.py
python optics.py apply
python score.py 15 17 25 31 32 35 41 46 52
