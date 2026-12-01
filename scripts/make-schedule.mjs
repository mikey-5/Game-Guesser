// Adds any unscheduled games to the end of data/schedule.json in random order.
// Days already played (and today) never change.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomInt } from 'node:crypto';
import { answerIdFor, localDateKey, puzzleNumber } from '../js/daily.js';
import { readData } from './validate-data.mjs';

function shuffle(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function extendSchedule(schedule, gameIds, today) {
  const scheduled = new Set(schedule);
  const fresh = gameIds.filter((id) => !scheduled.has(id));
  if (fresh.length === 0) return schedule;
  const result = [...schedule];
  // If the list has already started repeating, write the repeats out first so
  // that adding games cannot change which game falls on a past day.
  while (schedule.length > 0 && result.length < today) {
    result.push(answerIdFor(result.length + 1, schedule));
  }
  return result.concat(shuffle(fresh));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const games = readData('games.json');
  const old = readData('schedule.json') ?? [];
  const next = extendSchedule(
    old,
    games.map((game) => game.id),
    puzzleNumber(localDateKey()),
  );
  const path = fileURLToPath(new URL('../data/schedule.json', import.meta.url));
  writeFileSync(path, `${JSON.stringify(next, null, 1)}\n`);
  console.log(`Schedule has ${next.length} days (${next.length - old.length} added).`);
}
