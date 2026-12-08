import { YEAR_CLOSE, SCORE_CLOSE, PEGI_LEVELS } from './config.js';

export const GREEN = 'green';
export const YELLOW = 'yellow';
export const GRAY = 'gray';

// direction says which way the answer lies from the guess.
function direction(guess, answer) {
  if (guess === answer) return null;
  return answer > guess ? 'up' : 'down';
}

function compareNumber(guess, answer, isClose) {
  // null means "no score" or "not rated": it only matches another null.
  if (guess === null || answer === null) {
    return { value: guess, status: guess === answer ? GREEN : GRAY, direction: null };
  }
  let status = GRAY;
  if (guess === answer) status = GREEN;
  else if (isClose(guess, answer)) status = YELLOW;
  return { value: guess, status, direction: direction(guess, answer) };
}

function compareList(guess, answer) {
  return guess.map((name) => ({ name, status: answer.includes(name) ? GREEN : GRAY }));
}

// A cast is a list of names, an empty list for games without voice acting, or
// null when the names are not listed. Unlisted casts never count as a match.
const isSilent = (cast) => cast !== null && cast.length === 0;

function castStatus(guess, answer) {
  if (guess === null) return GRAY;
  if (guess.length > 0) return null;
  return isSilent(answer) ? GREEN : GRAY;
}

// Games match when they are in the same series, or when neither is in one: two
// standalone games agree that the answer is not part of a series.
function compareSeries(guess, answer) {
  return { value: guess.series, status: guess.series === answer.series ? GREEN : GRAY };
}

function compareStudio(guess, answer) {
  let status = GRAY;
  if (guess.studio === answer.studio) status = GREEN;
  else if (guess.parent && guess.parent === answer.parent) status = YELLOW;
  return { value: guess.studio, status };
}

export function compareGames(guess, answer) {
  return {
    correct: guess.id === answer.id,
    year: compareNumber(guess.year, answer.year, (a, b) => Math.abs(a - b) <= YEAR_CLOSE),
    genres: compareList(guess.genres, answer.genres),
    studio: compareStudio(guess, answer),
    platforms: compareList(guess.platforms, answer.platforms),
    series: compareSeries(guess, answer),
    metacritic: compareNumber(
      guess.metacritic,
      answer.metacritic,
      (a, b) => Math.abs(a - b) <= SCORE_CLOSE,
    ),
    pegi: compareNumber(
      guess.pegi,
      answer.pegi,
      (a, b) => Math.abs(PEGI_LEVELS.indexOf(a) - PEGI_LEVELS.indexOf(b)) === 1,
    ),
    cast: compareList(guess.cast ?? [], answer.cast ?? []),
    // Status for the single label shown when there are no names to list.
    noCastStatus: castStatus(guess.cast, answer.cast),
  };
}

// One status for a whole list, used by the share grid.
export function summariseList(guessList, answerList) {
  if (guessList === null || answerList === null) return GRAY;
  if (guessList.length === 0 && answerList.length === 0) return GREEN;
  const shared = guessList.filter((item) => answerList.includes(item)).length;
  if (shared === 0) return GRAY;
  return shared === answerList.length && guessList.length === answerList.length ? GREEN : YELLOW;
}
