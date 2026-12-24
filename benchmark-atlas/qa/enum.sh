#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
node --import ../MultiRobotStealthArena/node_modules/tsx/dist/loader.mjs qa/enumerate.mjs
