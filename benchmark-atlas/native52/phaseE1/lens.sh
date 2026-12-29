set -eu
node phaseE1/capture.mjs "$@"
for sid in "$@"; do NEW=1 node phaseE1/render.mjs "${sid}2" "${sid}3"; done
