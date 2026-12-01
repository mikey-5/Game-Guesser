export function normalise(text) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const compact = (text) => text.replace(/ /g, '');

// Lower is better; null means no match.
function rank(name, query) {
  const target = normalise(name);
  if (target === query) return 0;
  if (target.startsWith(query)) return 1;
  if (compact(target).startsWith(compact(query))) return 2;
  if (` ${target}`.includes(` ${query}`)) return 3;
  const words = target.split(' ');
  if (query.split(' ').every((part) => words.some((word) => word.startsWith(part)))) return 4;
  if (compact(target).includes(compact(query))) return 5;
  return null;
}

export function searchGames(games, rawQuery, excludeIds = [], limit = 8) {
  const query = normalise(rawQuery);
  if (!query) return [];
  const excluded = new Set(excludeIds);
  const matches = [];
  for (const game of games) {
    if (excluded.has(game.id)) continue;
    const ranks = [game.title, ...game.aliases]
      .map((name) => rank(name, query))
      .filter((value) => value !== null);
    if (ranks.length) matches.push({ game, score: Math.min(...ranks) });
  }
  matches.sort((a, b) => a.score - b.score || a.game.title.localeCompare(b.game.title));
  return matches.slice(0, limit).map((match) => match.game);
}
