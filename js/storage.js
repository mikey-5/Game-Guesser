// Progress for each day's puzzle, kept in the player's browser.
const keyFor = (number) => `game-guesser:puzzle:${number}`;

export function emptyProgress(number, answerId) {
  return { number, answerId, guesses: [], hints: [], gaveUp: false };
}

export function loadProgress(number, answerId, storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(keyFor(number)));
    if (saved && saved.number === number && saved.answerId === answerId) return saved;
  } catch {
    // Blocked or damaged storage: start the day fresh.
  }
  return emptyProgress(number, answerId);
}

export function saveProgress(progress, storage = globalThis.localStorage) {
  try {
    storage.setItem(keyFor(progress.number), JSON.stringify(progress));
  } catch {
    // The game still works without saving.
  }
}

// 'new', 'playing', 'won' or 'lost'.
export function puzzleState({ answerId, guesses, gaveUp }, maxGuesses) {
  if (guesses.includes(answerId)) return 'won';
  if (gaveUp || guesses.length >= maxGuesses) return 'lost';
  return guesses.length ? 'playing' : 'new';
}
