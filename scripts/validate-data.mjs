// Checks data/games.json and data/schedule.json for mistakes.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GENRES, PEGI_LEVELS, PLATFORMS } from '../js/config.js';
import { normalise } from '../js/search.js';

// Everyday words that give nothing away when a hint repeats them from a title.
const HARMLESS = new Set(
  ('the and of for with from your game games world edition super new two one man ' +
    'legend story day time part war last city life park party star land age island')
    .split(' '),
);

function leakedWords(game, text) {
  const hint = ` ${normalise(text)} `;
  // A year in brackets only tells remakes apart, so it is not part of the name.
  const names = [game.title.replace(/\s*\(\d{4}\)$/, ''), ...game.aliases];
  const words = new Set(
    names.flatMap((name) => normalise(name).split(' ')).filter((word) => word.length >= 3),
  );
  return [...words].filter((word) => !HARMLESS.has(word) && hint.includes(` ${word} `));
}

const isText = (value) => typeof value === 'string' && value.trim().length > 0;

export function validate(games, schedule) {
  const errors = [];
  const ids = new Set();
  const titles = new Set();
  const parents = new Map();

  for (const game of games) {
    const fail = (message) => errors.push(`${game.id ?? game.title}: ${message}`);

    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(game.id ?? '')) fail('id must be lower-case-with-dashes');
    if (ids.has(game.id)) fail('duplicate id');
    ids.add(game.id);

    if (!isText(game.title)) fail('missing title');
    else if (titles.has(normalise(game.title))) fail('duplicate title');
    else titles.add(normalise(game.title));

    if (!Array.isArray(game.aliases)) fail('aliases must be a list');
    if (!Number.isInteger(game.year) || game.year < 1970 || game.year > 2026) fail('bad year');

    if (!Array.isArray(game.genres) || game.genres.length < 1 || game.genres.length > 3) {
      fail('needs 1 to 3 genres');
    } else {
      for (const genre of game.genres) if (!GENRES.includes(genre)) fail(`unknown genre ${genre}`);
      if (new Set(game.genres).size !== game.genres.length) fail('repeated genre');
    }

    if (!isText(game.studio)) fail('missing studio');
    if (game.parent !== null && !isText(game.parent)) fail('parent must be text or null');
    if (parents.has(game.studio) && parents.get(game.studio) !== game.parent) {
      fail(`studio ${game.studio} has two different parents`);
    }
    parents.set(game.studio, game.parent);

    const score = game.metacritic;
    if (score !== null && !(Number.isInteger(score) && score > 0 && score <= 100)) {
      fail('metacritic must be 1-100 or null');
    }
    if (game.pegi !== null && !PEGI_LEVELS.includes(game.pegi)) fail('bad PEGI rating');

    if (!Array.isArray(game.platforms) || game.platforms.length < 1 || game.platforms.length > 6) {
      fail('needs 1 to 6 launch platforms');
    } else {
      for (const platform of game.platforms) {
        if (!PLATFORMS.includes(platform)) fail(`unknown platform ${platform}`);
      }
      if (new Set(game.platforms).size !== game.platforms.length) fail('repeated platform');
      const inOrder = [...game.platforms].sort((a, b) => PLATFORMS.indexOf(a) - PLATFORMS.indexOf(b));
      if (inOrder.join() !== game.platforms.join()) fail(`platforms out of order: ${inOrder.join(', ')}`);
    }
    if (game.series !== null && !isText(game.series)) fail('series must be text or null');

    if (game.cast !== null) {
      if (!Array.isArray(game.cast) || game.cast.length > 5) {
        fail('cast must be null or a list of up to 5');
      } else if (new Set(game.cast).size !== game.cast.length) fail('repeated cast member');
    }

    for (const type of ['plot', 'gameplay', 'silly']) {
      if (!isText(game.hints?.[type])) fail(`missing ${type} hint`);
    }
    if (game.hints?.awards !== null && !isText(game.hints?.awards)) {
      fail('awards hint must be text or null');
    }
    for (const [type, text] of Object.entries(game.hints ?? {})) {
      if (!text || !Array.isArray(game.aliases)) continue;
      const leaks = leakedWords(game, text);
      if (leaks.length) fail(`${type} hint gives away: ${leaks.join(', ')}`);
    }

    if (!isText(game.wikiTitle)) fail('missing wikiTitle');
  }

  if (schedule) {
    for (const id of schedule) if (!ids.has(id)) errors.push(`schedule: unknown id ${id}`);
    if (new Set(schedule).size !== schedule.length) {
      // Repeats only happen on purpose, once the whole list has been played.
      if (schedule.length <= games.length) errors.push('schedule: contains repeats');
    }
    if (schedule.length === 0) errors.push('schedule: empty');
  }

  return errors;
}

const IMAGE_HOSTS = ['upload.wikimedia.org', 'thumb.wikimedia.org'];
const PAGE_HOSTS = ['en.wikipedia.org', 'commons.wikimedia.org'];

function isFrom(link, hosts) {
  try {
    const url = new URL(link);
    return url.protocol === 'https:' && hosts.includes(url.hostname);
  } catch {
    return false;
  }
}

// Every picture must belong to something in the game list and come from Wikimedia.
export function validateImages(images, games) {
  const errors = [];
  const known = {
    covers: new Set(games.map((game) => game.id)),
    logos: new Set(games.map((game) => game.studio)),
    faces: new Set(games.flatMap((game) => game.cast ?? [])),
  };
  for (const [section, keys] of Object.entries(known)) {
    for (const [key, entry] of Object.entries(images[section] ?? {})) {
      const fail = (message) => errors.push(`images ${section} "${key}": ${message}`);
      if (!keys.has(key)) fail('not used by any game');
      if (!isFrom(entry.url, IMAGE_HOSTS)) fail('link is not a Wikimedia image');
      if (!isFrom(entry.page, PAGE_HOSTS)) fail('source page is not on Wikimedia');
      // Openly licensed photos must say which licence applies.
      if (section === 'faces' && !entry.licence) fail('missing licence');
    }
  }
  return errors;
}

// Practice games must be different games that exist.
export function validatePractice(practice, games) {
  const known = new Set(games.map((game) => game.id));
  const errors = practice.filter((id) => !known.has(id)).map((id) => `practice: unknown id ${id}`);
  if (new Set(practice).size !== practice.length) errors.push('practice: contains repeats');
  return errors;
}

export function readData(name) {
  const path = fileURLToPath(new URL(`../data/${name}`, import.meta.url));
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const games = readData('games.json');
  const errors = validate(games, readData('schedule.json')).concat(
    validateImages(readData('images.json') ?? {}, games),
    validatePractice(readData('practice.json') ?? [], games),
  );
  if (errors.length) {
    console.error(errors.join('\n'));
    console.error(`\n${errors.length} problem(s) found.`);
    process.exit(1);
  }
  console.log(`All ${games.length} games passed.`);
}
