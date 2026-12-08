import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareGames, summariseList } from '../js/compare.js';
import {
  puzzleNumber,
  answerIdFor,
  localDateKey,
  dateForPuzzle,
  pastPuzzleNumbers,
} from '../js/daily.js';
import {
  availableCount,
  guessesUntilNext,
  hintOptions,
  revealHint,
  shouldOfferHint,
} from '../js/hints.js';
import { searchGames } from '../js/search.js';
import { loadProgress, saveProgress, puzzleState } from '../js/storage.js';
import { shareText } from '../js/share.js';
import { extendSchedule, moveSoon } from '../scripts/make-schedule.mjs';

const game = (overrides = {}) => ({
  id: 'answer',
  title: 'Answer Game',
  aliases: [],
  year: 2015,
  genres: ['Action', 'RPG'],
  platforms: ['PlayStation', 'PC'],
  series: 'Series S',
  studio: 'Studio A',
  parent: 'Parent P',
  metacritic: 90,
  pegi: 16,
  cast: ['Ann Actor', 'Bob Voice'],
  hints: { plot: 'p', gameplay: 'g', awards: null, silly: 's' },
  ...overrides,
});

test('exact match is all green with no arrows', () => {
  const result = compareGames(game(), game());
  assert.equal(result.correct, true);
  for (const key of ['year', 'studio', 'metacritic', 'pegi']) {
    assert.equal(result[key].status, 'green');
  }
  assert.equal(result.year.direction, null);
});

test('year is yellow within 3 and points towards the answer', () => {
  const near = compareGames(game({ id: 'x', year: 2012 }), game());
  assert.deepEqual([near.year.status, near.year.direction], ['yellow', 'up']);
  const far = compareGames(game({ id: 'x', year: 2019 }), game());
  assert.deepEqual([far.year.status, far.year.direction], ['gray', 'down']);
});

test('metacritic is yellow within 5, and unscored only matches unscored', () => {
  assert.equal(compareGames(game({ metacritic: 85 }), game()).metacritic.status, 'yellow');
  assert.equal(compareGames(game({ metacritic: 84 }), game()).metacritic.status, 'gray');
  assert.equal(compareGames(game({ metacritic: null }), game()).metacritic.status, 'gray');
  const both = compareGames(game({ metacritic: null }), game({ metacritic: null }));
  assert.equal(both.metacritic.status, 'green');
});

test('PEGI is yellow one step away', () => {
  assert.equal(compareGames(game({ pegi: 18 }), game()).pegi.status, 'yellow');
  assert.equal(compareGames(game({ pegi: 12 }), game()).pegi.status, 'yellow');
  assert.equal(compareGames(game({ pegi: 7 }), game()).pegi.status, 'gray');
  assert.equal(compareGames(game({ pegi: null }), game()).pegi.status, 'gray');
});

test('studio is yellow for the same parent, never for two independents', () => {
  const sister = compareGames(game({ studio: 'Studio B' }), game());
  assert.equal(sister.studio.status, 'yellow');
  const indie = compareGames(
    game({ studio: 'Studio B', parent: null }),
    game({ parent: null }),
  );
  assert.equal(indie.studio.status, 'gray');
});

test('genres and cast are marked one by one', () => {
  const result = compareGames(game({ genres: ['RPG', 'Racing'], cast: ['Bob Voice'] }), game());
  assert.deepEqual(result.genres.map((g) => g.status), ['green', 'gray']);
  assert.deepEqual(result.cast.map((c) => c.status), ['green']);
});

test('no voiced cast is green only when neither game has one', () => {
  assert.equal(compareGames(game({ cast: [] }), game({ cast: [] })).noCastStatus, 'green');
  assert.equal(compareGames(game({ cast: [] }), game()).noCastStatus, 'gray');
  assert.equal(compareGames(game(), game()).noCastStatus, null);
});

test('an unlisted cast never matches and never counts as silent', () => {
  const unlisted = game({ id: 'x', cast: null });
  assert.equal(compareGames(unlisted, game({ cast: null })).noCastStatus, 'gray');
  assert.equal(compareGames(game({ cast: [] }), unlisted).noCastStatus, 'gray');
  assert.deepEqual(compareGames(game(), unlisted).cast.map((c) => c.status), ['gray', 'gray']);
  assert.equal(summariseList(null, null), 'gray');
  assert.ok(!hintOptions(unlisted, [unlisted], []).some((o) => o.type === 'cast'));
});

test('platforms are marked one by one, and green only when shared', () => {
  const result = compareGames(game({ platforms: ['Xbox', 'PC'] }), game());
  assert.deepEqual(result.platforms.map((p) => [p.name, p.status]), [['Xbox', 'gray'], ['PC', 'green']]);
  assert.equal(summariseList(['PC'], ['PlayStation', 'PC']), 'yellow');
});

test('a series matches when both games share one, or both are standalone', () => {
  assert.equal(compareGames(game({ id: 'x' }), game()).series.status, 'green');
  assert.equal(compareGames(game({ id: 'x', series: 'Other' }), game()).series.status, 'gray');
  assert.equal(compareGames(game({ id: 'x', series: null }), game()).series.status, 'gray');
  const alone = compareGames(game({ id: 'x', series: null }), game({ series: null }));
  assert.equal(alone.series.status, 'green', 'two standalone games match');
});

test('list summary for the share grid', () => {
  assert.equal(summariseList(['a', 'b'], ['b', 'a']), 'green');
  assert.equal(summariseList(['a'], ['a', 'b']), 'yellow');
  assert.equal(summariseList(['c'], ['a']), 'gray');
});

test('puzzle numbers count calendar days, including across clock changes', () => {
  assert.equal(puzzleNumber('2026-12-01', '2026-12-01'), 1);
  assert.equal(puzzleNumber('2027-03-29', '2027-03-27'), 3);
  assert.equal(puzzleNumber('2027-01-01', '2026-12-31'), 2);
  assert.equal(localDateKey(new Date(2027, 0, 5, 23, 59)), '2027-01-05');
});

test('the schedule repeats after its last day', () => {
  const schedule = ['a', 'b', 'c'];
  assert.deepEqual([1, 3, 4, 0].map((n) => answerIdFor(n, schedule)), ['a', 'c', 'a', 'c']);
});

test('adding games never changes days already played', () => {
  const next = extendSchedule(['a', 'b'], ['a', 'b', 'c'], 5);
  assert.deepEqual(next, ['a', 'b', 'a', 'b', 'a', 'c']);
  assert.deepEqual(extendSchedule(['a', 'b'], ['a', 'b', 'c'], 1), ['a', 'b', 'c']);
});

test('a game can be moved into the coming month without touching played days', () => {
  const schedule = Array.from({ length: 60 }, (_, i) => `g${i + 1}`);
  const today = 10;
  for (const pick of [() => 0, (count) => count - 1]) {
    const next = moveSoon(schedule, 'g60', today, pick);
    const number = next.indexOf('g60') + 1;
    assert.ok(number >= today + 2 && number <= today + 30, `day ${number}`);
    assert.deepEqual(next.slice(0, today + 1), schedule.slice(0, today + 1));
    assert.deepEqual([...next].sort(), [...schedule].sort());
  }
  assert.throws(() => moveSoon(schedule, 'g3', today), /not coming up/);
});

test('hints unlock after guesses 5 and 8 and an unused one is kept', () => {
  assert.equal(availableCount(4, []), 0);
  assert.equal(availableCount(5, []), 1);
  assert.equal(availableCount(8, []), 2);
  assert.equal(availableCount(8, [{ type: 'plot' }]), 1);
  assert.equal(guessesUntilNext(0), 5);
  assert.equal(guessesUntilNext(6), 2);
  assert.equal(guessesUntilNext(8), null);
});

test('the hint choice pops up only on the guess that unlocks it', () => {
  const open = { over: false, optionCount: 3 };
  const offered = [1, 4, 5, 6, 7, 8, 9].filter((count) => shouldOfferHint(count, open));
  assert.deepEqual(offered, [5, 8]);
  assert.equal(shouldOfferHint(5, { over: true, optionCount: 3 }), false);
  assert.equal(shouldOfferHint(8, { over: false, optionCount: 0 }), false);
});

test('hint choices skip used and empty ones', () => {
  const types = hintOptions(game(), [], [{ type: 'plot' }]).map((o) => o.type);
  assert.deepEqual(types, ['gameplay', 'cast', 'silly']);
});

test('the cast hint names someone not yet matched', () => {
  const guessed = [game({ id: 'x', cast: ['Ann Actor'] })];
  assert.equal(revealHint('cast', game(), guessed).text, 'Bob Voice');
  const all = [game({ id: 'y' })];
  assert.ok(!hintOptions(game(), all, []).some((o) => o.type === 'cast'));
});

test('search ignores case, accents and punctuation, and knows aliases', () => {
  const games = [
    game({ id: 'p', title: 'Pokémon Red and Blue' }),
    game({ id: 's', title: "Marvel's Spider-Man" }),
    game({ id: 'g', title: 'Grand Theft Auto V', aliases: ['GTA 5'] }),
  ];
  const find = (query, exclude) => searchGames(games, query, exclude).map((g) => g.id);
  assert.deepEqual(find('pokemon'), ['p']);
  assert.deepEqual(find('spiderman'), ['s']);
  assert.deepEqual(find('gta'), ['g']);
  assert.deepEqual(find('gta', ['g']), []);
  assert.deepEqual(find('  '), []);
});

test('progress is restored for the same puzzle only', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  saveProgress({ number: 2, answerId: 'a', guesses: ['b'], hints: [], gaveUp: false }, storage);
  assert.deepEqual(loadProgress(2, 'a', storage).guesses, ['b']);
  assert.deepEqual(loadProgress(3, 'c', storage).guesses, []);
  assert.deepEqual(loadProgress(2, 'changed', storage).guesses, []);
});

test('playing an earlier day keeps every other day', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  saveProgress({ number: 5, answerId: 'e', guesses: ['a'], hints: [], gaveUp: false }, storage);
  saveProgress({ number: 4, answerId: 'd', guesses: ['d'], hints: [], gaveUp: false }, storage);
  assert.deepEqual(loadProgress(5, 'e', storage).guesses, ['a']);
  assert.deepEqual(loadProgress(4, 'd', storage).guesses, ['d']);
});

test('each puzzle reports whether it is new, in progress, won or lost', () => {
  const state = (guesses, gaveUp = false) => puzzleState({ answerId: 'a', guesses, gaveUp }, 3);
  assert.equal(state([]), 'new');
  assert.equal(state(['b']), 'playing');
  assert.equal(state(['b', 'a']), 'won');
  assert.equal(state(['b', 'c', 'a']), 'won');
  assert.equal(state(['b', 'c', 'd']), 'lost');
  assert.equal(state([], true), 'lost');
});

test('earlier puzzles are listed newest first with their dates', () => {
  assert.deepEqual(pastPuzzleNumbers(4), [3, 2, 1]);
  assert.deepEqual(pastPuzzleNumbers(1), []);
  assert.deepEqual(pastPuzzleNumbers(-2), []);
  assert.equal(localDateKey(dateForPuzzle(1, '2026-12-31')), '2026-12-31');
  assert.equal(localDateKey(dateForPuzzle(2, '2026-12-31')), '2027-01-01');
  assert.equal(puzzleNumber(localDateKey(dateForPuzzle(120, '2026-12-01')), '2026-12-01'), 120);
});

test('share text shows score, hints and squares without naming the answer', () => {
  const answer = game();
  const text = shareText({
    label: '#7',
    guessedGames: [answer],
    answer,
    won: true,
    hintsUsed: 1,
    url: 'https://example.test/',
  });
  assert.equal(text, 'Game Guesser #7 1/10 💡\n🟩🟩🟩🟩🟩🟩🟩🟩\nhttps://example.test/');
});
