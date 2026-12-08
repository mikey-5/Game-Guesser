// Compares data/games.json with Wikipedia (and Wikidata for PEGI ratings).
// It only reports differences; nothing is changed automatically.
//
//   node scripts/check-wikipedia.mjs              check every game
//   node scripts/check-wikipedia.mjs hades portal-2   check some games
//   add --fresh to ignore downloaded copies
import { normalise } from '../js/search.js';
import { readData } from './validate-data.mjs';
import { propose } from './fetch-categories.mjs';
import {
  WIKIDATA,
  actorTitles,
  chunks,
  field,
  getJson,
  loadPages,
  plainTitle,
  sleep,
  stripNotes,
  template,
} from './wiki.mjs';

// An actor counts as confirmed if the game's article names them, or their own
// article names the game.
function unconfirmedCast(game, text, pages) {
  const gameText = ` ${normalise(text)} `;
  const gameName = normalise(plainTitle(game.wikiTitle));
  return (game.cast ?? []).filter((name) => {
    if (gameText.includes(` ${normalise(name)} `)) return false;
    return !actorTitles(name).some((title) => {
      const actor = pages.get(title)?.text;
      return actor && ` ${normalise(actor)} `.includes(` ${gameName} `);
    });
  });
}

function reviewScores(text) {
  const scores = new Set();
  const clean = stripNotes(text);
  for (const match of clean.matchAll(/\|\s*(?:MC\w*)\s*=([^\n]*(?:\n(?!\s*\|)[^\n]*)*)/gi)) {
    for (const score of match[1].matchAll(/(\d{2,3})\s*\/\s*100/g)) scores.add(Number(score[1]));
  }
  return [...scores];
}

const AWARD_NAMES = [
  'The Game Awards', 'BAFTA', 'D.I.C.E.', 'Game Developers Choice', 'Golden Joystick', 'Hugo',
  'Spike', 'Grammy', 'Nebula', 'Independent Games Festival', 'Annie',
];

function checkGame(game, pages, item) {
  const page = pages.get(game.wikiTitle);
  const problems = [];
  if (!page?.text) return [`page "${game.wikiTitle}" not found`];
  const text = stripNotes(page.text);
  const box = template(text, 'Infobox video game');
  if (!box) return [`"${game.wikiTitle}" is not a video game article`];

  const released = field(box, 'released') || field(box, 'release');
  const years = [...released.matchAll(/\b(19[7-9]\d|20[0-2]\d)\b/g)].map((m) => Number(m[1]));
  if (!years.length) problems.push('year: no release date found');
  else if (Math.min(...years) !== game.year) {
    problems.push(`year: ours ${game.year}, article ${Math.min(...years)}`);
  }

  const developer = field(box, 'developer');
  if (!normalise(developer).includes(normalise(game.studio))) {
    const shown = developer.replace(/\[\[|\]\]|\{\{|\}\}|'''|\n/g, ' ').replace(/\s+/g, ' ').trim();
    problems.push(`studio: ours "${game.studio}", article "${shown.slice(0, 140)}"`);
  }

  const categories = propose(page.text);
  if (categories) {
    const unlisted = game.platforms.filter((name) => !categories.listed.includes(name));
    if (unlisted.length) problems.push(`platforms not in the article's list: ${unlisted.join(', ')}`);
    if (categories.series && game.series && categories.series !== game.series) {
      problems.push(`series: ours "${game.series}", article "${categories.series}"`);
    }
  }

  const scores = reviewScores(page.text);
  if (/\|\s*MC\s*=\s*wikidata/i.test(page.text)) scores.push(...wikidataScores(item));
  if (game.metacritic === null) {
    if (scores.length) problems.push(`metacritic: ours none, article ${scores.join(', ')}`);
  } else if (!scores.includes(game.metacritic)) {
    problems.push(`metacritic: ours ${game.metacritic}, article ${scores.join(', ') || 'none found'}`);
  }

  const everything = ` ${normalise(page.text)} `;
  const missing = unconfirmedCast(game, page.text, pages);
  if (missing.length) problems.push(`cast not confirmed: ${missing.join(', ')}`);

  if (game.hints.awards) {
    const accolades = normalise(pages.get(accoladesTitle(game))?.text ?? '');
    const unseen = AWARD_NAMES.filter(
      (award) =>
        game.hints.awards.includes(award) &&
        !`${everything}${accolades}`.includes(normalise(award)),
    );
    if (unseen.length) problems.push(`award not in article: ${unseen.join(', ')}`);
    const categories = unseenCategories(game, pages);
    if (categories.length) problems.push(`award category not found: ${categories.join(', ')}`);
  }
  return problems;
}

const CATEGORY =
  /Game of the Year|(?:Best|Outstanding) [A-Z][\w/-]*(?: (?:(?:and|for|&) )?(?!Best)[A-Z][\w/-]*)*/g;

const accoladesTitle = (game) =>
  `List of accolades received by ${game.wikiTitle.replace(/\s*\([^)]*\)$/, '')}`;

// Award categories named in a hint that neither the article nor the game's
// accolades list mentions. Finding the words does not prove the game won, so
// this only catches claims with no support at all.
function unseenCategories(game, pages) {
  const text = [game.wikiTitle, accoladesTitle(game)].map((t) => pages.get(t)?.text ?? '').join(' ');
  const everything = normalise(text);
  return (game.hints.awards.match(CATEGORY) ?? []).filter(
    (category) => !everything.includes(normalise(category)),
  );
}

const claimIds = (entity, property) =>
  (entity?.claims?.[property] ?? []).map((claim) => claim.mainsnak?.datavalue?.value?.id).filter(Boolean);

async function entities(ids, props) {
  const result = {};
  for (const group of chunks(ids, 50)) {
    const data = await getJson(WIKIDATA, {
      action: 'wbgetentities', ids: group.join('|'), props, languages: 'en',
    });
    Object.assign(result, data.entities);
    await sleep(500);
  }
  return result;
}

const METACRITIC_ID = 'Q150248';

// Some articles take their Metacritic scores straight from Wikidata.
function wikidataScores(item) {
  return (item?.claims?.P444 ?? [])
    .filter((claim) =>
      (claim.qualifiers?.P447 ?? []).some((q) => q.datavalue?.value?.id === METACRITIC_ID),
    )
    .map((claim) => String(claim.mainsnak?.datavalue?.value ?? '').match(/^(\d{2,3})\s*\/\s*100/)?.[1])
    .filter(Boolean)
    .map(Number);
}

// Map of game id to the PEGI numbers Wikidata lists for it.
async function pegiRatings(games, items, pages) {
  const ratingIds = [...new Set(Object.values(items).flatMap((item) => claimIds(item, 'P908')))];
  const labels = await entities(ratingIds, 'labels');
  return new Map(
    games.map((game) => {
      const item = items[pages.get(game.wikiTitle)?.qid];
      const numbers = claimIds(item, 'P908')
        .map((id) => Number(labels[id]?.labels?.en?.value.match(/\d+/)?.[0]))
        .filter(Boolean);
      return [game.id, numbers];
    }),
  );
}

const args = process.argv.slice(2);
const only = args.filter((arg) => !arg.startsWith('--'));
const games = readData('games.json').filter((game) => !only.length || only.includes(game.id));
const articles = games.flatMap((game) =>
  game.hints.awards ? [game.wikiTitle, accoladesTitle(game)] : [game.wikiTitle],
);
const pages = await loadPages([...new Set(articles)], args.includes('--fresh'));
const items = await entities(
  games.map((game) => pages.get(game.wikiTitle)?.qid).filter(Boolean),
  'claims',
);
const pegi = await pegiRatings(games, items, pages);

// Fetch actors' own articles for anyone the game article does not name.
const actors = games.flatMap((game) => {
  const text = pages.get(game.wikiTitle)?.text;
  return text ? unconfirmedCast(game, text, pages) : [];
});
const actorPages = await loadPages(
  [...new Set(actors.flatMap(actorTitles))],
  args.includes('--fresh'),
);
for (const [name, page] of actorPages) if (!pages.has(name)) pages.set(name, page);

let flagged = 0;
const unrated = [];
for (const game of games) {
  const problems = checkGame(game, pages, items[pages.get(game.wikiTitle)?.qid]);
  const ratings = pegi.get(game.id);
  if (!ratings.length) {
    if (game.pegi !== null) unrated.push(game.id);
  } else if (!ratings.includes(game.pegi)) {
    problems.push(`pegi: ours ${game.pegi}, Wikidata ${[...new Set(ratings)].join(', ')}`);
  }
  if (problems.length) {
    flagged += 1;
    console.log(`\n${game.id}\n  ${problems.join('\n  ')}`);
  }
}
console.log(`\nChecked ${games.length} games: ${flagged} with differences.`);
console.log(`PEGI could not be cross-checked for ${unrated.length}: ${unrated.join(', ')}`);
