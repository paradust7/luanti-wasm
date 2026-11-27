#!/bin/bash -eux

BASE_DIR="$(dirname -- "$(readlink -f -- "$0")")"

cd "$BASE_DIR"

rm -rf emsdk
git clone https://github.com/emscripten-core/emsdk.git

pushd emsdk
./emsdk install 7.0.1
./emsdk activate 7.0.1
popd

./apply_patches.sh emsdk

# Rebuild library to incorporate "emsdk_align.patch"
pushd emsdk
upstream/emscripten/embuilder build libhtml5 --force
popd
