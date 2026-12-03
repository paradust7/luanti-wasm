// Device worker for the volume storage mode (see volume_backend.cpp).
//
// Owns the sync access handles on the two OPFS files that make up the volume
// (the SQLite database and its rollback journal) and performs block reads and
// writes on behalf of every thread of the module. Requests arrive through a
// slot in the module's shared memory; this worker blocks in Atomics.wait
// between them, so it never returns to its event loop once it is serving.
//
// Firefox allows only one sync access handle per file, used only by the worker
// that opened it, which is why all I/O funnels through here.

'use strict';

const FILES = ['luanti.vol', 'luanti.vol-journal'];

// Mirrors struct DevReq in volume_backend.cpp.
const STATE = 0, OP = 1, FID = 2, RESULT = 3, PTR = 4, LEN = 5, READY = 8;
const OFFSET_BYTES = 24;
const ERROR_BYTES = 40, ERROR_LEN = 256;
const OP_READ = 1, OP_WRITE = 2, OP_TRUNCATE = 3, OP_SIZE = 4, OP_FLUSH = 5;
const DEV_FAILED = -1, DEV_QUOTA = -2;

// Opens a sync access handle on each file, or throws. On failure, any handle
// that did open is closed again.
async function openAll(root) {
    const handles = [];
    try {
        for (const name of FILES) {
            const fh = await root.getFileHandle(name, { create: true });
            handles.push(await fh.createSyncAccessHandle());
        }
    } catch (err) {
        for (const h of handles) {
            h.close();
        }
        throw err;
    }
    return handles;
}

// Set while waiting for the page to answer askRetry().
let answerRetry = null;

// Asks the page how long to keep trying while the volume's files are held by
// someone else. Only the page can tell (from localStorage, which workers
// cannot read) whether another page let go of the volume a moment ago, in
// which case its handles are most likely still on their way to being closed.
// Otherwise it is a window still running Luanti, and the answer is 0.
function askRetry() {
    return new Promise((resolve) => {
        answerRetry = resolve;
        postMessage({ cmd: 'busy' });
    });
}

async function openWithRetry() {
    const root = await navigator.storage.getDirectory();
    let deadline = null;
    let delay = 25;
    for (;;) {
        try {
            return await openAll(root);
        } catch (err) {
            if (!(err && err.name == 'NoModificationAllowedError')) {
                throw err;
            }
            if (deadline === null) {
                deadline = performance.now() + await askRetry();
            }
            if (performance.now() >= deadline) {
                throw err;
            }
        }
        // The last try comes right at the deadline, so that the whole time
        // the page asked for is used.
        await new Promise((resolve) => setTimeout(resolve,
            Math.min(delay, Math.max(0, deadline - performance.now()))));
        delay = Math.min(delay * 2, 500);
    }
}

// The first message starts the worker; later ones answer askRetry().
onmessage = (e) => {
    if (e.data && e.data.cmd == 'retry') {
        if (answerRetry) {
            const resolve = answerRetry;
            answerRetry = null;
            resolve(e.data.ms);
        }
        return;
    }
    start(e.data);
};

async function start(data) {
    const { buffer, addr } = data;
    const i32 = new Int32Array(buffer, addr, 10);
    const f64 = new Float64Array(buffer, addr + OFFSET_BYTES, 1);
    let handles;
    try {
        handles = await openWithRetry();
    } catch (err) {
        console.error('volworker: could not open the volume:', err);
        // Only one handle may be open on a file, so after retrying for as
        // long as the page asked, this means another window or tab has it
        // open.
        // The launcher looks for this text (VOLUME_BUSY_REASON) to say so.
        const why = (err && err.name == 'NoModificationAllowedError')
            ? 'it is in use by another window or tab'
            : `${err && err.name}: ${err && err.message}`;
        const bytes = new TextEncoder().encode(why).subarray(0, ERROR_LEN - 1);
        const dst = new Uint8Array(buffer, addr + ERROR_BYTES, ERROR_LEN);
        dst.fill(0);
        dst.set(bytes);
        Atomics.store(i32, READY, -1);
        Atomics.notify(i32, READY);
        return;
    }
    Atomics.store(i32, READY, 1);
    Atomics.notify(i32, READY);
    serve(buffer, i32, f64, handles);
}

function serve(buffer, i32, f64, handles) {
    // Whether the handles accept views of shared memory. If not, data is
    // copied through a private buffer.
    let shared = true;
    let bounce = new Uint8Array(65536);
    const bounceOf = (len) => {
        if (bounce.length < len) bounce = new Uint8Array(len);
        return bounce.subarray(0, len);
    };
    for (;;) {
        let s;
        while ((s = Atomics.load(i32, STATE)) !== 1) {
            Atomics.wait(i32, STATE, s);
        }
        const op = i32[OP], h = handles[i32[FID]];
        const ptr = i32[PTR] >>> 0, len = i32[LEN];
        const at = f64[0];
        let result = 0;
        try {
            if (op === OP_READ) {
                if (shared) {
                    try {
                        result = h.read(new Uint8Array(buffer, ptr, len), { at });
                    } catch (err) {
                        if (!(err instanceof TypeError)) throw err;
                        shared = false;
                    }
                }
                if (!shared) {
                    const b = bounceOf(len);
                    result = h.read(b, { at });
                    new Uint8Array(buffer, ptr, result).set(b.subarray(0, result));
                }
            } else if (op === OP_WRITE) {
                if (shared) {
                    try {
                        result = h.write(new Uint8Array(buffer, ptr, len), { at });
                    } catch (err) {
                        if (!(err instanceof TypeError)) throw err;
                        shared = false;
                    }
                }
                if (!shared) {
                    const b = bounceOf(len);
                    b.set(new Uint8Array(buffer, ptr, len));
                    result = h.write(b, { at });
                }
            } else if (op === OP_TRUNCATE) {
                h.truncate(at);
            } else if (op === OP_SIZE) {
                f64[0] = h.getSize();
            } else if (op === OP_FLUSH) {
                h.flush();
            }
        } catch (err) {
            console.error('volworker: op', op, 'failed:', err);
            // DEV_QUOTA when the origin's storage quota is used up, so that
            // the player is told what went wrong; DEV_FAILED otherwise.
            result = (err && err.name === 'QuotaExceededError') ? DEV_QUOTA : DEV_FAILED;
            if (op === OP_SIZE) f64[0] = result;
        }
        i32[RESULT] = result;
        Atomics.store(i32, STATE, 2);
        Atomics.notify(i32, STATE);
    }
}
