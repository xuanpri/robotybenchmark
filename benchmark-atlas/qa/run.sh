#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p qa/worlds qa/raw qa/motion
sh qa/enum.sh >qa/enum.log
node qa/motion.mjs >qa/motion.log
node qa/scan.mjs >qa/render.log
node qa/pause.mjs >qa/pause.log
"${PYTHON:-python3}" qa/report.py
"${PYTHON:-python3}" qa/page.py
node qa/check.mjs >qa/check.log
