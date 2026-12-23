#!/bin/sh
set -eu
cd "$(dirname "$0")"
repo=../upstream/dm_control
rev=45eab8c8187dcc87cb460cceb336c6da6a363226
if [ ! -d "$repo/.git" ]; then
 git clone --depth 1 https://github.com/google-deepmind/dm_control.git "$repo"
 git -C "$repo" fetch --depth 1 origin "$rev"
 git -C "$repo" checkout --detach "$rev"
fi
test "$(git -C "$repo" rev-parse HEAD)" = "$rev" || { echo 'Unexpected Control Suite revision'; exit 1; }
