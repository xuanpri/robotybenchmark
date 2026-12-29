set -eu
python phaseE1/fine.py "$@"
node phaseE1/fine.mjs "$@"
