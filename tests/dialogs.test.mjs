import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isOutside } from '../js/dialogs.js';

const box = { left: 100, right: 400, top: 50, bottom: 350 };

test('points inside a box, including its edges, are not outside', () => {
  assert.equal(isOutside(box, 250, 200), false);
  assert.equal(isOutside(box, 100, 50), false);
  assert.equal(isOutside(box, 400, 350), false);
});

test('points beyond any side are outside', () => {
  for (const [x, y] of [[99, 200], [401, 200], [250, 49], [250, 351], [0, 0]]) {
    assert.equal(isOutside(box, x, y), true, `${x},${y}`);
  }
});

test('the page loads the click-away script on its own', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(page.includes('src="js/dialogs.js"'));
});
