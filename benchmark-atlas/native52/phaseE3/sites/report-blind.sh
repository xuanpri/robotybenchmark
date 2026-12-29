set -eu
cd "$(dirname "$0")"
while [[ "$(find holdout -maxdepth 1 -name '*-*.json' |wc -l)" != 104 ]];do sleep 3;done
sha256sum -c holdout/lock.sha256
python generalize.py
python breakdown.py >breakdown.log
