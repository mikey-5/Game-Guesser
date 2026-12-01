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

// Swaps a game that is still to come into a random day 2 to 30 days ahead, so
// a new release does not wait at the back of the queue. Today and tomorrow are
// left alone because players ahead of you may already be on them.
export function moveSoon(schedule, id, today, pick = randomInt) {
  const from = schedule.indexOf(id, Math.max(0, today));
  if (from < 0) throw new Error(`${id} is not coming up in the schedule`);
  // schedule[n - 1] is puzzle n, so puzzle today + 2 is at index today + 1.
  const first = today + 1;
  const count = Math.min(today + 30, schedule.length) - first;
  if (count < 1) throw new Error('There are not enough days left to move it into');
  const to = first + pick(count);
  const result = [...schedule];
  [result[from], result[to]] = [result[to], result[from]];
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const soon = args[0] === '--soon' ? args[1] : null;
  if (args.length && !soon) throw new Error('Usage: make-schedule.mjs [--soon <game-id>]');
  const games = readData('games.json');
  const old = readData('schedule.json') ?? [];
  const today = puzzleNumber(localDateKey());
  let next = extendSchedule(
    old,
    games.map((game) => game.id),
    today,
  );
  const added = next.length - old.length;
  if (soon) next = moveSoon(next, soon, today);
  const path = fileURLToPath(new URL('../data/schedule.json', import.meta.url));
  writeFileSync(path, `${JSON.stringify(next, null, 1)}\n`);
  console.log(`Schedule has ${next.length} days (${added} added).`);
  // The date is deliberately not printed, to avoid spoiling it.
  if (soon) console.log(`${soon} now comes up within the next 30 days.`);
}
