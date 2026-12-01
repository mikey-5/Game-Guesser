// Builds the page elements. All text is set with textContent, never as HTML.
import { compareGames, GREEN, YELLOW, GRAY } from './compare.js';
import { HINT_TYPES } from './hints.js';

const MEANING = { [GREEN]: 'match', [YELLOW]: 'close', [GRAY]: 'no match' };
const ARROWS = { up: '↑', down: '↓' };
const ARROW_MEANING = { up: 'answer is higher', down: 'answer is lower' };

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children.filter(Boolean));
  return node;
}

const hiddenText = (text) => el('span', { className: 'sr-only', textContent: `, ${text}` });

function tile(label, text, result, extraClass = '') {
  const arrow = result.direction ? ` ${ARROWS[result.direction]}` : '';
  const meaning = [MEANING[result.status], ARROW_MEANING[result.direction]]
    .filter(Boolean)
    .join(', ');
  return el(
    'div',
    { className: `tile ${result.status} ${extraClass}`, title: meaning },
    el('span', { className: 'label', textContent: label }),
    el('span', { className: 'value', textContent: `${text}${arrow}` }),
    hiddenText(meaning),
  );
}

function chip(text, status) {
  return el(
    'span',
    { className: `chip ${status}`, title: MEANING[status] },
    text,
    hiddenText(MEANING[status]),
  );
}

export function guessCard(guess, answer, fresh = false) {
  const result = compareGames(guess, answer);
  const cast = result.cast.length
    ? result.cast.map(({ name, status }) => chip(name, status))
    : [chip(guess.cast === null ? 'Cast not listed' : 'No voiced cast', result.noCastStatus)];

  const card = el(
    'article',
    { className: fresh ? 'card fresh' : 'card' },
    el('h3', { textContent: guess.title }),
    el('div', { className: 'chips' }, ...result.genres.map((g) => chip(g.name, g.status))),
    el(
      'div',
      { className: 'tiles' },
      tile('Year', guess.year, result.year),
      tile('Metacritic', guess.metacritic ?? 'No score', result.metacritic),
      tile('PEGI', guess.pegi ?? 'Not rated', result.pegi),
      tile('Studio', guess.studio, result.studio, 'wide'),
    ),
    el(
      'div',
      { className: 'cast' },
      el('span', { className: 'label', textContent: 'Cast' }),
      el('div', { className: 'chips' }, ...cast),
    ),
  );

  // Order in which the pieces flip over.
  card.querySelectorAll('.chip, .tile').forEach((node, order) => {
    node.style.setProperty('--order', order);
  });
  return card;
}

export function hintItem({ type, text }) {
  const { label } = HINT_TYPES.find((entry) => entry.type === type);
  return el('li', {}, el('strong', { textContent: label }), text);
}

const STATE_LABELS = { new: 'Play', playing: 'In progress', won: 'Won', lost: 'Missed' };

// One row of the previous days list. It never names the answer.
export function dayRow({ number, date, state, guesses }, onOpen) {
  const label = state === 'won' ? `Won in ${guesses}` : STATE_LABELS[state];
  const button = el(
    'button',
    { type: 'button', className: 'day' },
    el(
      'span',
      {},
      el('strong', { textContent: date }),
      el('small', { textContent: `Puzzle #${number}` }),
    ),
    el('span', { className: `badge ${state}`, textContent: label }),
  );
  button.addEventListener('click', onOpen);
  return el('li', {}, button);
}

export function progressBar(total, used, won) {
  return Array.from({ length: total }, (_, index) => {
    if (won && index === used - 1) return el('span', { className: 'won' });
    return el('span', { className: index < used ? 'used' : '' });
  });
}
