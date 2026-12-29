#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
for step in gate criteria regions; do python "$step.py" "$1"; done
