#!/bin/sh
set -eu
cd "$(dirname "$0")"
repo=../upstream/ravens
rev=4752ffab487ebd387781ad7890aa540ae2780970
if [ ! -d "$repo/.git" ]; then
 git clone --depth 1 https://github.com/google-research/ravens.git "$repo"
 git -C "$repo" fetch --depth 1 origin "$rev"
 git -C "$repo" checkout --detach "$rev"
fi
test "$(git -C "$repo" rev-parse HEAD)" = "$rev" || { echo 'Unexpected Ravens revision'; exit 1; }
