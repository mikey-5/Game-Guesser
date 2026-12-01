import { HINT_UNLOCKS } from './config.js';

export const HINT_TYPES = [
  { type: 'plot', label: 'Plot clue' },
  { type: 'gameplay', label: 'Gameplay clue' },
  { type: 'awards', label: 'Awards won' },
  { type: 'cast', label: 'One cast member' },
  { type: 'silly', label: 'Terrible description' },
];

export function unlockedCount(guessCount) {
  return HINT_UNLOCKS.filter((needed) => guessCount >= needed).length;
}

export function availableCount(guessCount, usedHints) {
  return Math.max(0, unlockedCount(guessCount) - usedHints.length);
}

// Guesses still to make before another hint unlocks, or null if none are left.
export function guessesUntilNext(guessCount) {
  const next = HINT_UNLOCKS.find((needed) => needed > guessCount);
  return next === undefined ? null : next - guessCount;
}

// The choice pops up on its own only straight after the guess that unlocks it.
export function shouldOfferHint(guessCount, { over, optionCount }) {
  return !over && optionCount > 0 && HINT_UNLOCKS.includes(guessCount);
}

// The first cast member the player has not already turned green.
export function unrevealedCast(answer, guessedGames) {
  const seen = new Set(guessedGames.flatMap((game) => game.cast ?? []));
  return answer.cast?.find((name) => !seen.has(name)) ?? null;
}

export function hintOptions(answer, guessedGames, usedHints) {
  const used = new Set(usedHints.map((hint) => hint.type));
  return HINT_TYPES.filter(({ type }) => {
    if (used.has(type)) return false;
    if (type === 'cast') return unrevealedCast(answer, guessedGames) !== null;
    return Boolean(answer.hints[type]);
  });
}

// The text is saved with the progress so a hint never changes once shown.
export function revealHint(type, answer, guessedGames) {
  const text = type === 'cast' ? unrevealedCast(answer, guessedGames) : answer.hints[type];
  return { type, text };
}
