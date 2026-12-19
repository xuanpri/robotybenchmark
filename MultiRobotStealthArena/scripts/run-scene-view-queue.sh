#!/usr/bin/env bash
set -eu

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
batch='results/scene-variants/scene-screenshot-model-comparison-2026-12-18'
case "${1:-}" in
    sol62) output="$batch/sol62-scene4"; export SCENE_BATCH_MODEL=gpt-6.2-sol SCENE_BATCH_SCENES=4 SCENE_BATCH_RUNS=8 SCENE_BATCH_STREAM=0 ;;
    astra63) output="$batch/astra63-scenes1-4"; export SCENE_BATCH_MODEL=gpt-6.3-astra SCENE_BATCH_SCENES=1,2,3,4 SCENE_BATCH_RUNS=5 SCENE_BATCH_STREAM=1 ;;
    *) echo 'Usage: run-scene-view-queue.sh sol62|astra63 [--preflight]' >&2; exit 2 ;;
esac

queue_state=${TECH9999_QUEUE_DIR:-"$HOME/.local/share/tech9999-experiment-queue"}
export PATH="$HOME/miniconda3/bin:$PATH"
export NODE_PATH="$queue_state/browser/node_modules"
export CHROME_BIN="$queue_state/browser/chromium"
export SCENE_BATCH_QUEUE_PAUSE_FILE="$queue_state/paused"
export SCENE_BATCH_CONCURRENCY=1 SCENE_BATCH_GATEWAY_CONCURRENCY=1 SCENE_BATCH_GATEWAY_FAILURE_LIMIT=3 SCENE_BATCH_TIMEOUT_MS=260000
mkdir -p -- "$output"
status=0
flock -n "$output/runner.lock" "$HOME/miniconda3/envs/codex-env/bin/node" --import tsx scripts/scene-123-sol62.ts \
    "$HOME/.codex/config.toml" "$output" "${2:---resume}" || status=$?

if [[ ${2:-} != --preflight ]]; then
    python3 scripts/report-scene-view-comparison.py "$batch"
fi
exit "$status"
