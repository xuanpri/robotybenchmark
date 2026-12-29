set -eu
cd "$(dirname "$0")"
until [[ $(find test/base -name checks.json |wc -l) -eq 52 ]];do sleep 10;done
bash assemble.sh
