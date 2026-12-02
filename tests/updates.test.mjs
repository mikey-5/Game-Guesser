import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { APP_FILES, createChecker } from '../js/update-check.js';

// A pretend browser: what it has cached, and what the server now has.
function browser(cached, server) {
  return async (path, cache) => {
    if (cache === 'no-cache' || !(path in cached)) cached[path] = server[path];
    return cached[path];
  };
}

test('matching files raise no notice', async () => {
  const check = createChecker(browser({ a: '1', b: '2' }, { a: '1', b: '2' }), ['a', 'b']);
  assert.equal(await check(), false);
});

test('one stale file among new ones is noticed', async () => {
  const check = createChecker(browser({ a: '1', b: 'old' }, { a: '1', b: 'new' }), ['a', 'b']);
  assert.equal(await check(), true);
});

test('an update published while the page is open is noticed later', async () => {
  const server = { a: '1' };
  const check = createChecker(browser({}, server), ['a']);
  assert.equal(await check(), false);
  server.a = '2';
  assert.equal(await check(), true);
  assert.equal(await check(), true, 'the page is still running the old copy');
});

test('every page, style and script file is watched', () => {
  const inFolder = (folder) =>
    readdirSync(new URL(`../${folder}`, import.meta.url)).map((name) => `${folder}/${name}`);
  const expected = ['./', ...inFolder('css'), ...inFolder('js')];
  assert.deepEqual([...APP_FILES].sort(), expected.sort());
});

test('the checker stays independent of the rest of the game', () => {
  const source = readFileSync(new URL('../js/update-check.js', import.meta.url), 'utf8');
  assert.ok(!/^import /m.test(source));
});
