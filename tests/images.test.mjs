import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initials } from '../js/images.js';
import { actorArticle, infoboxFile } from '../scripts/fetch-images.mjs';
import { readData, validate, validateImages } from '../scripts/validate-data.mjs';

test('initials stand in for a missing photo', () => {
  assert.equal(initials('Troy Baker'), 'TB');
  assert.equal(initials('Samuel L. Jackson'), 'SJ');
  assert.equal(initials('Alexey'), 'A');
});

test('picture names are read from an infobox in either style', () => {
  const plain = '{{Infobox video game\n| title = X\n| image = X cover.jpg\n| alt = a\n}}';
  assert.equal(infoboxFile(plain, 'Infobox video game', 'image'), 'File:X cover.jpg');
  const linked = '{{Infobox company\n| logo = [[File:Y logo.svg|200px]]\n}}';
  assert.equal(infoboxFile(linked, 'Infobox (company|organi[sz]ation)', 'logo'), 'File:Y logo.svg');
  assert.equal(infoboxFile('no box here', 'Infobox company', 'logo'), null);
});

test('a namesake is passed over for the article that mentions the game', () => {
  const pages = new Map([
    ['Sam Smith', { text: '{{Short description|British actor}} Known for stage work.' }],
    ['Sam Smith (voice actor)', { text: 'Sam Smith voiced a character in Space Quest.' }],
  ]);
  assert.equal(actorArticle('Sam Smith', ['Space Quest (video game)'], pages), 'Sam Smith (voice actor)');
});

test('unrelated people and list pages are never used', () => {
  const pages = new Map([
    ['Sam Smith', { text: '{{Short description|American footballer}}' }],
    ['Sam Smith (actor)', { text: '{{disambiguation}} Sam Smith, actor in Space Quest' }],
  ]);
  assert.equal(actorArticle('Sam Smith', ['Space Quest'], pages), null);
});

test('the published game list, schedule and pictures are valid', () => {
  const games = readData('games.json');
  assert.deepEqual(validate(games, readData('schedule.json')), []);
  assert.deepEqual(validateImages(readData('images.json'), games), []);
});
