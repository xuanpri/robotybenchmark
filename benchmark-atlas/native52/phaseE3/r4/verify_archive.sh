#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
cd ../sites/holdout
sha256sum -c ../../r4/counterexamples/original.sha256 --quiet
echo 'All original R3 holdout hashes verified.'
