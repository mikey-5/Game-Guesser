import { SITE_NAME, MAX_GUESSES } from './config.js';
import { compareGames, summariseList, GREEN, YELLOW, GRAY } from './compare.js';

const SQUARES = { [GREEN]: '🟩', [YELLOW]: '🟨', [GRAY]: '⬛' };

// Squares in order: year, genre, studio, Metacritic, PEGI, cast.
export function shareRow(guess, answer) {
  const result = compareGames(guess, answer);
  return [
    result.year.status,
    summariseList(guess.genres, answer.genres),
    result.studio.status,
    result.metacritic.status,
    result.pegi.status,
    // The winning guess is all green even if its cast is not listed.
    result.correct ? GREEN : summariseList(guess.cast, answer.cast),
  ]
    .map((status) => SQUARES[status])
    .join('');
}

export function shareText({ number, guessedGames, answer, won, hintsUsed, url }) {
  const score = won ? guessedGames.length : 'X';
  const hints = hintsUsed ? ` ${'💡'.repeat(hintsUsed)}` : '';
  return [
    `${SITE_NAME} #${number} ${score}/${MAX_GUESSES}${hints}`,
    ...guessedGames.map((guess) => shareRow(guess, answer)),
    url,
  ].join('\n');
}
