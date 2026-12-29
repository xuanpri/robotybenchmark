set -euo pipefail
cd "$(dirname "$0")"
export RUN=test OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
test ! -e test
sha256sum -c lock.sha256
python -c 'import secrets;print(100000000+secrets.randbelow(100000000))' >test-seed
bash launch.sh "$(cat test-seed)"
python verify_seeds.py
