// Proposes the launch platforms and the series of each game from Wikipedia.
//
//   node scripts/fetch-categories.mjs            show proposals for games lacking them
//   node scripts/fetch-categories.mjs --apply    write them into data/games.json
//   add game ids to look at only those, or --all to redo every game
//
// Always read the proposals before applying them: infoboxes list later ports and
// remasters, which are not launch platforms.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PLATFORMS } from '../js/config.js';
import { field, loadPages, stripNotes, template } from './wiki.mjs';

const FAMILIES = {
  PlayStation: /play\s?station|\bPS[1-5]?\b|\bPSP\b|\bPSX\b|\bPSN\b|\bVita\b/i,
  Xbox: /xbox|\bX360\b|\bXONE\b|\bXBO\b|\bXBX\b|\bXSXS?\b|\bXSX\/S\b/i,
  Nintendo:
    /nintendo|\bswitch\b|\bwii\b|gamecube|\bNGC\b|\bGBA\b|game boy|\bGBC\b|\b3DS\b|\bNDS\b|\bDS\b|\bN64\b|\bSNES\b|\bNES\b|super nes|famicom|\bNS2?\b|virtual boy/i,
  PC: /windows|\bPC\b|\bWin\b|\bMS-DOS\b|\bDOS\b|macOS|mac os|\bOS X\b|\bMac\b|linux|steam|browser|\bAmiga\b/i,
  Sega: /sega|mega drive|genesis|dreamcast|saturn|master system|game gear|\bSMS\b/i,
  Mobile: /\biOS\b|android|mobile|iphone|ipad|windows phone|n-gage|symbian/i,
  Arcade: /arcade|\bMVS\b/i,
  Other:
    /atari|commodore|\bamiga\b|neo geo|zx spectrum|apple ii|\bMSX\b|amstrad|\b3DO\b|cd-i|stadia|oculus|meta quest|\bquest\b|steamvr|evercade|playdate|turbografx|pc engine|wonderswan|fm towns|\bx68000\b|pc-98/i,
};
// "Amiga" is both a PC-era computer and a platform of its own: treat it as Other.
FAMILIES.PC = new RegExp(FAMILIES.PC.source.replace('|\\bAmiga\\b', ''), 'i');

const YEAR = /\b(19[7-9]\d|20[0-3]\d)\b/;

// Wikipedia text with the markup turned into plain words and bars.
export function plain(text) {
  return stripNotes(text)
    .replace(/\{\{(?:efn|sfn|notetag)[^{}]*(?:\{\{[^{}]*\}\}[^{}]*)*\}\}/gi, ' ')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/\{\{|\}\}|\|/g, ' | ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/'''?/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function familiesIn(text) {
  return PLATFORMS.filter((name) => FAMILIES[name].test(text));
}

// Families that had the game at its earliest release date. The release field
// names platforms and then their dates, so platforms are grouped with the next
// year that follows them.
export function launchFamilies(releaseText) {
  const words = plain(releaseText).split(/(?<=\s)|(?=\s\|)/);
  const firstYear = new Map();
  let waiting = [];
  for (const word of words) {
    const year = word.match(YEAR);
    if (year) {
      for (const name of waiting) {
        if (!firstYear.has(name) || Number(year[1]) < firstYear.get(name)) {
          firstYear.set(name, Number(year[1]));
        }
      }
      waiting = [];
    } else {
      for (const name of familiesIn(word)) if (!waiting.includes(name)) waiting.push(name);
    }
  }
  if (firstYear.size === 0) return [];
  const earliest = Math.min(...firstYear.values());
  return PLATFORMS.filter((name) => firstYear.get(name) === earliest);
}

export function seriesFrom(box) {
  const text = plain(field(box, 'series'));
  const first = text
    .split(/\s*\|\s*/)
    .map((part) => part.trim())
    .find((part) => part && !/^(ubl|ubil|plainlist|unbulleted list|hlist|flatlist|nowrap|\*)$/i.test(part));
  return (
    first
      ?.replace(/^\*\s*/, '')
      .replace(/\s*\((?:franchise|series|video game series)\)$/i, '')
      .replace(/\s+(?:series|franchise)$/i, '')
      .trim() || null
  );
}

export function propose(text) {
  const box = template(stripNotes(text), 'Infobox video game');
  if (!box) return null;
  const launch = launchFamilies(field(box, 'released') || field(box, 'release'));
  const listed = familiesIn(plain(field(box, 'platforms') || field(box, 'platform')));
  return {
    platforms: launch.length ? launch : listed,
    guessed: launch.length === 0,
    listed,
    series: seriesFrom(box),
  };
}

async function main() {
  const args = process.argv.slice(2);
  const path = fileURLToPath(new URL('../data/games.json', import.meta.url));
  const games = JSON.parse(readFileSync(path, 'utf8'));
  const named = args.filter((arg) => !arg.startsWith('--'));
  const wanted = games.filter((game) =>
    named.length ? named.includes(game.id) : args.includes('--all') || !game.platforms || game.series === undefined,
  );
  const pages = await loadPages(wanted.map((game) => game.wikiTitle));
  for (const game of wanted) {
    const result = pages.get(game.wikiTitle)?.text && propose(pages.get(game.wikiTitle).text);
    if (!result) {
      console.log(`${game.id}: no game infobox`);
      continue;
    }
    const note = result.guessed ? ' (from the platform list)' : '';
    console.log(
      `${game.id} | ${game.year} | ${result.platforms.join(', ') || 'NONE'}${note}${
        result.listed.join() !== result.platforms.join() ? ` | listed: ${result.listed.join(', ')}` : ''
      } | ${result.series ?? '-'}`,
    );
    if (args.includes('--apply')) {
      game.platforms = result.platforms;
      game.series = result.series;
    }
  }
  if (args.includes('--apply')) {
    writeFileSync(path, `[\n${games.map((game) => JSON.stringify(game)).join(',\n')}\n]\n`);
    console.log(`Wrote ${wanted.length} games.`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
