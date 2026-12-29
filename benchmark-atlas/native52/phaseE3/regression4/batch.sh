#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p logs
seq -w 02 52 | xargs -P 10 -I{} bash -ec 'python solve.py "$1" >logs/"$1".txt 2>&1; echo "$1"' _ {}
