// Practice games: a fixed set in data/practice.json that anyone can play at any
// time. Their progress is kept apart from the daily puzzles.
const PREFIX = 'practice-';

// The id progress is saved under for practice game 1, 2, 3...
export const practiceId = (slot) => `${PREFIX}${slot}`;

// Which practice game an id belongs to, or null for a daily puzzle number.
export function practiceSlot(id) {
  return typeof id === 'string' && id.startsWith(PREFIX) ? Number(id.slice(PREFIX.length)) : null;
}

export const practiceSlots = (answers) => answers.map((_, index) => index + 1);
