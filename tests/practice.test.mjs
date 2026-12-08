import { test } from 'node:test';
import assert from 'node:assert/strict';
import { practiceId, practiceSlot, practiceSlots } from '../js/practice.js';
import { loadProgress, saveProgress } from '../js/storage.js';
import { shareText } from '../js/share.js';
import { readData, validatePractice } from '../scripts/validate-data.mjs';

test('practice ids are told apart from daily puzzle numbers', () => {
  assert.equal(practiceSlot(practiceId(3)), 3);
  assert.equal(practiceSlot(3), null);
  assert.deepEqual(practiceSlots(['a', 'b']), [1, 2]);
});

test('practice progress never overwrites a daily puzzle', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  saveProgress({ number: 1, answerId: 'a', guesses: ['b'], hints: [], gaveUp: false }, storage);
  const practised = { number: practiceId(1), answerId: 'z', guesses: ['z'], hints: [], gaveUp: false };
  saveProgress(practised, storage);
  assert.deepEqual(loadProgress(1, 'a', storage).guesses, ['b']);
  assert.deepEqual(loadProgress(practiceId(1), 'z', storage).guesses, ['z']);
});

test('a shared practice result says it was practice', () => {
  const answer = {
    id: 'a', year: 2000, genres: ['Action'], platforms: ['PC'], series: null, studio: 'S', parent: null,
    metacritic: 80, pegi: 12, cast: [],
  };
  const text = shareText({
    label: 'Practice 2', guessedGames: [answer], answer, won: true, hintsUsed: 0, url: 'u',
  });
  assert.ok(text.startsWith('Game Guesser Practice 2 1/10\n'));
});

test('there are seven practice games, none due soon as a daily answer', () => {
  const practice = readData('practice.json');
  assert.equal(practice.length, 7);
  assert.deepEqual(validatePractice(practice, readData('games.json')), []);
  const schedule = readData('schedule.json');
  for (const id of practice) assert.ok(schedule.indexOf(id) >= 100, 'too early in the schedule');
});
