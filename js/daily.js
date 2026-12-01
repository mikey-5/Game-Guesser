import { LAUNCH_DATE } from './config.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// Calendar date in the player's own time zone, as YYYY-MM-DD.
export function localDateKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// Counting in UTC keeps every calendar day exactly 24 hours, so clock changes
// can never skip or repeat a puzzle.
function dayIndex(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / DAY_MS);
}

export function puzzleNumber(dateKey, launch = LAUNCH_DATE) {
  return dayIndex(dateKey) - dayIndex(launch) + 1;
}

export function answerIdFor(number, schedule) {
  const length = schedule.length;
  return schedule[(((number - 1) % length) + length) % length];
}

// The calendar date a puzzle belongs to, at local midnight.
export function dateForPuzzle(number, launch = LAUNCH_DATE) {
  const [year, month, day] = launch.split('-').map(Number);
  return new Date(year, month - 1, day + number - 1);
}

// Numbers of every earlier puzzle, newest first.
export function pastPuzzleNumbers(todayNumber) {
  return Array.from({ length: Math.max(0, todayNumber - 1) }, (_, i) => todayNumber - 1 - i);
}

export function msUntilTomorrow(now = new Date()) {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return tomorrow.getTime() - now.getTime();
}
