set -euo pipefail
cd ../r4
sha256sum --quiet -c test/raw.sha256
python verify_dev.py
