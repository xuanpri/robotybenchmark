#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p upstream
fetch() {
  dir=upstream/${1##*/}
  if [ ! -d "$dir/.git" ]; then
    git clone --no-checkout --depth 1 "https://github.com/$1.git" "$dir"
    git -C "$dir" fetch --depth 1 origin "$2"
    git -C "$dir" checkout --detach "$2"
  fi
  test "$(git -C "$dir" rev-parse HEAD)" = "$2" || { echo "Check revision in $dir"; exit 1; }
}
fetch bold-lab-ai/JaxMARL 3f4f3d3fc5de08cf179b6dae7db68d40abe85b5f
fetch MultiAgentLearning/playground 5315f6da378f495737dfe34a4ba7f50c84423ce7
fetch danijar/crafter e04542a2159f1aad3d4c5ad52e8185717380ee3a
