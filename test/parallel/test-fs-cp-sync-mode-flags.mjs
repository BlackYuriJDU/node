// This tests that cpSync copies a nested folder structure with mode flags.
// This test is based on fs.promises.copyFile() with `COPYFILE_FICLONE_FORCE`.
import { mustNotMutateObjectDeep } from '../common/index.mjs';
import { nextdir, assertDirEquivalent } from '../common/fs.js';
import assert from 'node:assert';
import { cpSync, constants } from 'node:fs';
import tmpdir from '../common/tmpdir.js';
import fixtures from '../common/fixtures.js';

tmpdir.refresh();

const src = fixtures.path('copy/kitchen-sink');
const mode = constants.COPYFILE_FICLONE_FORCE;

function copy(filter) {
  const dest = nextdir();
  const options = { recursive: true, mode };
  if (filter !== undefined) options.filter = filter;
  try {
    cpSync(src, dest, mustNotMutateObjectDeep(options));
    return { dest };
  } catch (err) {
    return { err };
  }
}

// The C++ fast path (no filter) and the JavaScript walk (filter) must honor
// `mode` the same way.
const fast = copy();
const walk = copy(() => true);

assert.strictEqual(fast.err === undefined, walk.err === undefined);
for (const { err } of [fast, walk]) {
  if (err !== undefined) {
    // If the platform does not support `COPYFILE_FICLONE_FORCE`,
    // it should enter this path.
    assert.strictEqual(err.syscall, 'copyfile');
    assert(err.code === 'ENOTSUP' || err.code === 'ENOTTY' ||
      err.code === 'ENOSYS' || err.code === 'EXDEV');
  }
}

// If the platform supports `COPYFILE_FICLONE_FORCE`, both copies should have
// produced an equivalent tree.
if (fast.err === undefined) {
  assertDirEquivalent(src, fast.dest);
  assertDirEquivalent(src, walk.dest);
}
