import { test } from 'node:test';
import assert from 'node:assert/strict';
import { logoLook } from '../js/logo-look.js';

// A small picture made from one colour, with the rest clear.
function picture(width, height, colour, { box = false, fill = 0.6 } = {}) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const inside = box || (x > width * 0.2 && x < width * (0.2 + fill) && y > height * 0.2 && y < height * 0.8);
      const i = (y * width + x) * 4;
      if (inside) data.set([...colour, 255], i);
    }
  }
  return data;
}

test('dark logos get a light backing', () => {
  assert.equal(logoLook(picture(20, 10, [10, 10, 10]), 20, 10), 'light');
});

test('bright and colourful logos get a dark backing', () => {
  assert.equal(logoLook(picture(20, 10, [255, 170, 0]), 20, 10), 'dark');
  assert.equal(logoLook(picture(20, 10, [230, 230, 240]), 20, 10), 'dark');
});

test('a picture that carries its own white box keeps a light backing', () => {
  assert.equal(logoLook(picture(20, 10, [255, 255, 255], { box: true }), 20, 10), 'light');
});

test('an almost empty picture falls back to the light backing', () => {
  assert.equal(logoLook(new Uint8ClampedArray(20 * 10 * 4), 20, 10), 'light');
});
