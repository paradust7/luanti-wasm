Luanti-wasm
=============

This is an experimental port of Luanti to the web using emscripten/WebAssembly.


System Requirements
-------------------
This has only been tested on Ubuntu 20.04.

* Ubuntu: apt-get install -y build-essential cmake tclsh

Building
---------

    cd luanti-wasm
    ./build_all.sh

Installation
------------

If the build completes successfully, the www/ directory will contain the entire application. This 
includes an `.htaccess` file which sets headers that are required (by browsers) to load the app. 
If your webserver does not recognize `.htaccess` files, you may need to set the headers in
another way. See `static/htaccess_release` for details.

Opening `index.html` launches Luanti straight away. The page shows a full-window terminal
(xterm.js) with the log while the module loads and the packs are installed, and switches to the
canvas once the game draws its first frame. If that never happens, because something failed, the
page stays on the terminal so the error can be read. A `--server` run (`?server`) has no game
window and keeps the terminal for the whole run. Launch arguments come from the URL (see
`LuantiArgs.fromQueryString()` in `static/launcher.js`).

The initial language is the browser's, applied as a default: a language already in
`minetest.conf` (one picked in-game, say) is kept. `?lang=<code>` replaces it.

Persistent Storage
------------------

Where `/luanti` lives is chosen by the page, with `LuantiLauncher.setStorage()` called straight
after the launcher is created. `index.html` takes it from the `storage` URL parameter:

    ?storage=volume   OPFS, with everything inside a single file (default, see below)
    ?storage=opfs     the origin private file system (OPFS), one OPFS file per file
    ?storage=memory   nothing is kept after the page closes

If persistent storage was asked for and cannot be used, the launcher stops and says why (through
`onerror`) rather than carrying on in memory.

With either persistent mode, a data pack is only unpacked when its contents change. (The page
does not look inside persistent storage, so the pack is still fetched; it comes from the HTTP cache
when it can.)
Each pack records the URL it was installed from (`/luanti/.packs/<name>.ver`) along with the list
of files it wrote (`/luanti/.packs/<name>.files`). Since pack URLs contain the release id and are
served immutable, a new release invalidates the packs: the files the old version wrote are removed
and the new ones unpacked, leaving worlds and installed content alone.

Values passed to `setConf()` are applied as defaults, so a setting the player later changes in-game
is not overwritten on the next launch.

Just before `main()` is called, the launcher calls `navigator.storage.persist()`. The browser may still evict the saved worlds under
storage pressure. Chrome and Safari decide whether to honor this silently, Firefox asks the user.

### opfs

What is mounted is the OPFS directory `luanti`, not the OPFS root. WasmFS has no way to root a
backend at a subdirectory, so `emsdk_wasmfs_opfs_subdir.patch` makes the OPFS backend do this.
Every file operation is a round trip to the browser, which makes installing a game or starting a
world with thousands of files slow, and very slow on Firefox.

Only one window at a time may use this mode. The page takes a lock (`static/lockworker.js`, an
exclusive sync access handle on `luanti/.lockfile`) before mounting, and asks a second window to
wait or give up.

### volume

The whole tree is kept in a SQLite database stored in the OPFS file `luanti.vol` (plus
`luanti.vol-journal`), through a WasmFS backend in `src/volume_backend.cpp` of the Luanti fork.
Only SQLite page-cache misses and writes reach OPFS, so this is about as fast as memory, on Firefox
as well as Chrome.

- `static/volworker.js` is the only worker that touches the OPFS file (Firefox allows just one
  handle per file). Block reads and writes reach it through shared memory.
- Writes are committed every half second, and whenever the page is hidden or closed. A crash loses
  at most the last half second; SQLite's journal keeps the volume itself consistent.
- Modification times are not stored: they are only correct for changes made since the page
  loaded. Luanti does not use them.
- When free space makes up a quarter of the file (and at least 32 MiB), the file is shrunk in the
  background, 16 MiB at a time.
- The device worker's handles on the volume's files are exclusive, so a second window cannot
  open the volume, and the launcher stops with an error there.

The CA certificate bundle installs to `/etc/ssl/certs`, outside of OPFS, so are unpacked (from
certs.pack) on every run.

Network Play
------------

By default, the proxy server is set to `wss://luanti.dustlabs.io:7777/` (in static/launcher.js),
which is the test development server. This is necessary for ContentDB and network play, since
websites cannot open normal TCP/UDP sockets. This proxy is located in California. There are
regional proxies which may perform better depending on your location, but until
`luanti.dustlabs.io` is officially launched, they may only be online intermittently.

North America (Dallas)    - wss://luanti-na.dustlabs.io:7777/
South America (Sao Paulo) - wss://luanti-sa.dustlabs.io:7777/
Europe (Frankfurt)        - wss://luanti-eu.dustlabs.io:7777/
Asia (Singapore)          - wss://luanti-as.dustlabs.io:7777/
Australia (Melbourne)     - wss://luanti-oc.dustlabs.io:7777/

If you wish to run your own proxy, the experimental Rust proxy is available at:

https://github.com/paradust7/lwproxy

This is a security-critical, internet-facing service, so use at your own risk.

Custom Emscripten
-----------------
The Emscripten SDK (emsdk) will be downloaded and installed the first time you build. To provide
your own instead, set $EMSDK before building (e.g. using `emsdk_env.sh`). An external Emscripten
may need to be patched by running this exactly once:

    ./apply_patches.sh /path/to/emsdk
