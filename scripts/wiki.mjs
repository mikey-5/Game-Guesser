// Shared helpers for reading Wikipedia and Wikidata.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const WIKIPEDIA = 'https://en.wikipedia.org/w/api.php';
export const WIKIDATA = 'https://www.wikidata.org/w/api.php';

const AGENT = 'GameGuesserDataCheck/1.0';
const cacheDir = fileURLToPath(new URL('../.cache/wiki/', import.meta.url));

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

export async function getJson(base, params) {
  const url = `${base}?${new URLSearchParams({ ...params, format: 'json', formatversion: '2' })}`;
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(url, { headers: { 'User-Agent': AGENT } });
    if (response.ok) return response.json();
    if (attempt === 5) throw new Error(`${response.status} from ${base}`);
    const wait = Number(response.headers.get('retry-after')) || attempt * 5;
    await sleep(wait * 1000);
  }
}

export const chunks = (list, size) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) =>
    list.slice(i * size, i * size + size),
  );

// Maps each title asked for to the page Wikipedia answered with.
export function resolveTitles(query, titles) {
  const renamed = new Map(
    [...(query.normalized ?? []), ...(query.redirects ?? [])].map((r) => [r.from, r.to]),
  );
  const found = new Map(query.pages.map((page) => [page.title, page]));
  return new Map(
    titles.map((title) => {
      let name = title;
      for (let hops = 0; renamed.has(name) && hops < 3; hops += 1) name = renamed.get(name);
      return [title, found.get(name)];
    }),
  );
}

const cachePath = (title) => `${cacheDir}${encodeURIComponent(title).replace(/\*/g, '%2A')}.json`;

// Downloads article source, following redirects, and remembers it on disk.
export async function loadPages(titles, fresh = false) {
  mkdirSync(cacheDir, { recursive: true });
  const pages = new Map();
  const wanted = [];
  for (const title of titles) {
    const path = cachePath(title);
    if (!fresh && existsSync(path)) pages.set(title, JSON.parse(readFileSync(path, 'utf8')));
    else wanted.push(title);
  }
  for (let queue = chunks(wanted, 20); queue.length; ) {
    const group = queue.shift();
    const data = await getJson(WIKIPEDIA, {
      action: 'query',
      prop: 'revisions|pageprops',
      rvprop: 'content',
      rvslots: 'main',
      redirects: '1',
      titles: group.join('|'),
    });
    const cutOff = [];
    for (const [title, page] of resolveTitles(data.query, group)) {
      const text = page?.revisions?.[0]?.slots?.main?.content;
      // Large requests can omit some articles; ask for those again.
      if (page && !page.missing && text === undefined) {
        cutOff.push(title);
        continue;
      }
      const entry = { text: text ?? null, qid: page?.pageprops?.wikibase_item ?? null };
      pages.set(title, entry);
      writeFileSync(cachePath(title), JSON.stringify(entry));
    }
    if (cutOff.length) queue = [...chunks(cutOff, Math.ceil(cutOff.length / 2)), ...queue];
    await sleep(1000);
  }
  return pages;
}

export const stripNotes = (text) =>
  text
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*\/>/g, '')
    .replace(/<ref[\s\S]*?<\/ref>/g, '');

// The text of a {{template}}, matching nested braces.
export function template(text, name) {
  const start = text.search(new RegExp(`\\{\\{\\s*${name}`, 'i'));
  if (start < 0) return null;
  let depth = 0;
  for (let i = start; i < text.length - 1; i += 1) {
    const pair = text.slice(i, i + 2);
    if (pair === '{{') depth += 1;
    else if (pair === '}}') depth -= 1;
    else continue;
    i += 1;
    if (depth === 0) return text.slice(start, i + 1);
  }
  return null;
}

// The value of one "| name = value" field of an infobox. Pipes inside nested
// templates and links belong to the value.
export function field(box, name) {
  const parts = [''];
  let depth = 0;
  const inner = box.slice(2, -2);
  for (let i = 0; i < inner.length; i += 1) {
    const pair = inner.slice(i, i + 2);
    const opens = pair === '{{' || pair === '[[';
    if (opens || pair === '}}' || pair === ']]') {
      depth += opens ? 1 : -1;
      parts[parts.length - 1] += pair;
      i += 1;
    } else if (inner[i] === '|' && depth === 0) parts.push('');
    else parts[parts.length - 1] += inner[i];
  }
  const found = parts.find((part) => part.split('=')[0].trim().toLowerCase() === name);
  return found ? found.slice(found.indexOf('=') + 1) : '';
}

// Article titles a person might be filed under when others share the name.
export const actorTitles = (name) => [
  name,
  `${name} (voice actor)`,
  `${name} (actor)`,
  `${name} (actress)`,
];

// An article title without its "(video game)" style suffix.
export const plainTitle = (title) => title.replace(/\s*\([^)]*\)$/, '');
