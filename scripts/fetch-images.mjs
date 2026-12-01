// Writes data/images.json: links to game covers, studio logos and actor photos
// on Wikipedia and Wikimedia Commons. No image files are copied.
//
//   node scripts/fetch-images.mjs          uses downloaded copies of articles
//   node scripts/fetch-images.mjs --fresh  downloads the articles again
//
// data/image-overrides.json corrects mistakes: give a "File:..." name to use a
// different picture, or null to show none.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { normalise } from '../js/search.js';
import { readData } from './validate-data.mjs';
import {
  WIKIPEDIA,
  actorTitles,
  chunks,
  field,
  getJson,
  loadPages,
  plainTitle,
  resolveTitles,
  sleep,
  stripNotes,
  template,
} from './wiki.mjs';

const FILE = /([^|[\]\n=:{}<>]+\.(?:jpe?g|png|svg|gif|webp|tiff?))/i;

// The picture named in one infobox field, as "File:...".
export function infoboxFile(text, boxName, fieldName) {
  const box = text && template(stripNotes(text), boxName);
  const match = box && field(box, fieldName).match(FILE);
  return match ? `File:${match[1].trim()}` : null;
}

const isListPage = (text) =>
  /\{\{\s*(disambiguation|disambig|dab|hndis|human name disambiguation)\b/i.test(text);

const mentionsGame = (text, gameTitles) => {
  const everything = ` ${normalise(text)} `;
  return gameTitles.some((title) => everything.includes(` ${normalise(plainTitle(title))} `));
};

const describedAsActor = (text) =>
  /\bact(or|ress)\b|\bvoice\b/i.test(
    text.match(/\{\{\s*short description\s*\|([^}]*)\}\}/i)?.[1] ?? '',
  );

// Picks the article about this performer and not a namesake. One that mentions
// their game wins over one that merely describes some actor.
export function actorArticle(name, gameTitles, pages) {
  const candidates = actorTitles(name)
    .map((title) => ({ title, text: pages.get(title)?.text }))
    .filter(({ text }) => text && !isListPage(text));
  const match =
    candidates.find(({ text }) => mentionsGame(text, gameTitles)) ??
    candidates.find(({ text }) => describedAsActor(text));
  return match?.title ?? null;
}

// The free-licence lead picture of each article.
async function freePictures(titles) {
  const result = new Map();
  for (const group of chunks(titles, 40)) {
    const data = await getJson(WIKIPEDIA, {
      action: 'query',
      prop: 'pageimages',
      piprop: 'name',
      pilicense: 'free',
      pilimit: '50',
      redirects: '1',
      titles: group.join('|'),
    });
    for (const [title, page] of resolveTitles(data.query, group)) {
      if (page?.pageimage) result.set(title, `File:${page.pageimage}`);
    }
    await sleep(800);
  }
  return result;
}

const plainText = (html = '') =>
  html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);

// A thumbnail link and credit details for each file.
async function describeFiles(files, width) {
  const result = new Map();
  for (const group of chunks(files, 40)) {
    const data = await getJson(WIKIPEDIA, {
      action: 'query',
      prop: 'imageinfo',
      iiprop: 'url|extmetadata',
      iiurlwidth: String(width),
      iiextmetadatafilter: 'Artist|LicenseShortName',
      titles: group.join('|'),
    });
    for (const [title, page] of resolveTitles(data.query, group)) {
      const info = page?.imageinfo?.[0];
      if (!info) continue;
      // Drop the tracking parameters Wikipedia adds to links.
      const url = (info.thumburl ?? info.url).split('?')[0];
      result.set(title, {
        url,
        page: info.descriptionurl,
        author: plainText(info.extmetadata?.Artist?.value),
        licence: plainText(info.extmetadata?.LicenseShortName?.value),
      });
    }
    await sleep(800);
  }
  return result;
}

// Applies overrides, then looks up every chosen file.
async function section(chosen, overrides = {}, width, credited) {
  for (const [key, file] of Object.entries(overrides)) {
    if (file === null) chosen.delete(key);
    else chosen.set(key, file);
  }
  const details = await describeFiles([...new Set(chosen.values())], width);
  return [...chosen]
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([key, file]) => {
      const info = details.get(file);
      if (!info) {
        console.warn(`no such file for ${key}: ${file}`);
        return [];
      }
      const { url, page, author, licence } = info;
      return [[key, credited ? { url, page, author, licence } : { url, page }]];
    });
}

async function main() {
  const fresh = process.argv.includes('--fresh');
  const games = readData('games.json');
  const overrides = readData('image-overrides.json') ?? {};

  const gamePages = await loadPages(games.map((game) => game.wikiTitle), fresh);
  const covers = new Map();
  for (const game of games) {
    const file = infoboxFile(gamePages.get(game.wikiTitle)?.text, 'Infobox video game', 'image');
    if (file) covers.set(game.id, file);
  }

  const studios = [...new Set(games.map((game) => game.studio))];
  // Some studios are filed under a different article title.
  const articleFor = (studio) => overrides.studioArticles?.[studio] ?? studio;
  const studioPages = await loadPages(studios.map(articleFor), fresh);
  const logos = new Map();
  for (const studio of studios) {
    const file = infoboxFile(
      studioPages.get(articleFor(studio))?.text,
      'Infobox (company|organi[sz]ation)',
      'logo',
    );
    if (file) logos.set(studio, file);
  }

  const roles = new Map();
  for (const game of games) {
    for (const name of game.cast ?? []) {
      roles.set(name, [...(roles.get(name) ?? []), game.wikiTitle]);
    }
  }
  const actorPages = await loadPages([...roles.keys()].flatMap(actorTitles), fresh);
  const articles = new Map();
  for (const [name, titles] of roles) {
    const article = actorArticle(name, titles, actorPages);
    if (article) articles.set(name, article);
  }
  const pictures = await freePictures([...articles.values()]);
  const faces = new Map(
    [...articles].filter(([, a]) => pictures.has(a)).map(([name, a]) => [name, pictures.get(a)]),
  );

  const images = {
    covers: await section(covers, overrides.covers, 250, false),
    logos: await section(logos, overrides.logos, 250, true),
    faces: await section(faces, overrides.faces, 120, true),
  };

  // One entry per line keeps changes easy to review.
  const body = Object.entries(images)
    .map(([name, entries]) => {
      const lines = entries.map(
        ([key, value]) => `${JSON.stringify(key)}:${JSON.stringify(value)}`,
      );
      return `"${name}":{\n${lines.join(',\n')}\n}`;
    })
    .join(',\n');
  writeFileSync(fileURLToPath(new URL('../data/images.json', import.meta.url)), `{\n${body}\n}\n`);

  console.log(`covers ${images.covers.length}/${games.length}`);
  console.log(`logos ${images.logos.length}/${studios.length}`);
  console.log(`faces ${images.faces.length}/${roles.size}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
