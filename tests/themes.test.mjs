import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEMES, THEME_KEY, themeById, loadTheme, saveTheme } from '../js/themes.js';

const memory = () => {
  const store = new Map();
  return { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
};

test('the chosen background is remembered and unknown ones are ignored', () => {
  const storage = memory();
  assert.equal(loadTheme(storage), 'synthwave');
  saveTheme('plain', storage);
  assert.equal(loadTheme(storage), 'plain');
  saveTheme('nonsense', storage);
  assert.equal(loadTheme(storage), 'plain');
  storage.setItem(THEME_KEY, 'removed-theme');
  assert.equal(loadTheme(storage), THEMES[0].id);
});

test('themes without a grid have their own style, and the page reads the same key', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const css = read('../css/background.css') + read('../css/themes.css');
  for (const { id, grid } of THEMES) {
    if (!grid) assert.ok(css.includes(`data-theme='${id}'`), id);
  }
  assert.ok(read('../index.html').includes(`'${THEME_KEY}'`));
});

test('nothing animates: only the still synthwave has a grid, and it is the default', () => {
  assert.equal(THEMES[0].grid, 'still');
  assert.equal(themeById('unknown').grid, 'still');
  assert.ok(THEMES.every(({ grid }) => grid === 'still' || grid === null));
  assert.ok(!THEMES.some(({ id }) => id.includes('moving')));
});
