#!/bin/sh
set -eu
cd "$(dirname "$0")"
repo=../upstream/miniworld
rev=c660156dd73994e55ad81a4e2925582399446aba
if [ ! -d "$repo/.git" ]; then
 git clone --depth 1 https://github.com/Farama-Foundation/Miniworld.git "$repo"
 git -C "$repo" fetch --depth 1 origin "$rev"
 git -C "$repo" checkout --detach "$rev"
fi
test "$(git -C "$repo" rev-parse HEAD)" = "$rev" || { echo 'Unexpected MiniWorld revision'; exit 1; }
