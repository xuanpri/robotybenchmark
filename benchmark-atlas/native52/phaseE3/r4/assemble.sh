#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export OPENBLAS_NUM_THREADS=1 RUN=test
sha256sum -c lock.sha256
python verify_seeds.py
python verify_predictions.py
python publish4.py
python archive_test.py
python ../../gallery.py
python ../sites/audit_release.py
python ../sites/compare3.py
