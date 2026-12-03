#!/bin/bash -eux

source common.sh

# Generate a random hash for this release
# This is used as a prefix for cache invalidation
SEEDFILE="/tmp/luanti_build_uuid_seed"
dd status=none if=/dev/urandom bs=64 count=1 > "$SEEDFILE"
md5sum -b "$SEEDFILE" > "$SEEDFILE".hash
RELEASE_UUID=`cut -b -12 "$SEEDFILE".hash`
# Clean up temp files
rm "$SEEDFILE" "$SEEDFILE".hash


RELEASE_DIR="$WWW_DIR/$RELEASE_UUID"
PACKS_DIR="$RELEASE_DIR/packs"

echo "Installing release $RELEASE_UUID into www/"
rm -rf "$WWW_DIR"
mkdir "$WWW_DIR"
mkdir "$RELEASE_DIR"
mkdir "$PACKS_DIR"

# Copy emscripten generated files
pushd "$BUILD_DIR/luanti/bin"
EMSCRIPTEN_FILES="luanti.js luanti.wasm"
for I in $EMSCRIPTEN_FILES; do
  cp "$I" "$RELEASE_DIR"
done

# Ideally this would be in RELEASE_DIR, but the way this file
# is located (see emcc --source-map-base) apparently cannot be
# relative to the .wasm file.
if [ -f luanti.wasm.map ]; then
  cp luanti.wasm.map "$RELEASE_DIR"
fi

popd

apply_substitutions() {
    local srcfile="$1"
    local dstfile="$2"
    sed "s/%__RELEASE_UUID__%/$RELEASE_UUID/g" "$srcfile" > "$dstfile"
}

# Copy static files, replacing $RELEASE_UUID with the id
pushd "$BASE_DIR/static"
apply_substitutions htaccess_toplevel   "$WWW_DIR"/.htaccess
apply_substitutions index.html  "$WWW_DIR"/index.html
apply_substitutions htaccess_release "$RELEASE_DIR"/.htaccess
apply_substitutions launcher.js "$RELEASE_DIR"/launcher.js
apply_substitutions worker.js "$RELEASE_DIR"/worker.js
apply_substitutions lockworker.js "$RELEASE_DIR"/lockworker.js
apply_substitutions volworker.js "$RELEASE_DIR"/volworker.js
popd

# The location of these are specified by absolute URL in index.html.
# This assumes $WWW_DIR is the the webserver's root folder.
pushd "$BASE_DIR/static"
cp favicon.ico favicon.png preview.png "$WWW_DIR"/
popd

# xterm.js, which is the whole interface for a server-only run. Fetching it is
# a no-op once the tarballs are in sources/, so this stays correct for a build
# started from incremental.sh as well as from build_all.sh.
"$BASE_DIR"/fetch_xterm.sh
cp -a "$SOURCES_DIR/xterm" "$RELEASE_DIR"/xterm

# Copy base file system pack
cp "$BUILD_DIR/fsroot.tar.zst" "$PACKS_DIR/base.pack"

# Copy the CA certificate pack. Unlike the others this one installs outside
# /luanti, so it is never kept in persistent storage.
cp "$BUILD_DIR/certs.tar.zst" "$PACKS_DIR/certs.pack"

echo "DONE"

# Optional script to customize deployment
# Use this to add extra data packs, deploy to webserver, etc
if [ -f deploy.sh ]; then
  ./deploy.sh "$RELEASE_UUID"
fi
