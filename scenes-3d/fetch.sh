#!/bin/sh
set -eu
cd "$(dirname "$0")"
rev=ef8cc6431ec0caea30aa9326dcf5d55d83f77391
repo=upstream/three
if [ ! -d "$repo/.git" ]; then
 git clone --filter=blob:none --depth 1 --sparse https://github.com/mrdoob/three.js.git "$repo"
 git -C "$repo" fetch --depth 1 origin "$rev"
 git -C "$repo" checkout --detach "$rev"
fi
test "$(git -C "$repo" rev-parse HEAD)" = "$rev" || { echo "Unexpected upstream commit"; exit 1; }
git -C "$repo" sparse-checkout set --no-cone /LICENSE /examples/webgl_animation_keyframes.html /examples/models/gltf/LittlestTokyo.glb /examples/models/gltf/dungeon_warkarma.glb /examples/models/gltf/space_ship_hallway.glb
