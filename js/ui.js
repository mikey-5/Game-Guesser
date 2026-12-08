// Builds the page elements. All text is set with textContent, never as HTML.
import { compareGames, GREEN, YELLOW, GRAY } from './compare.js';
import { HINT_TYPES } from './hints.js';
import { cover, face, logo, imageCatalogue } from './images.js';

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

function tile(label, text, result, { extraClass = '', picture = null } = {}) {
  const arrow = result.direction ? ` ${ARROWS[result.direction]}` : '';
  const meaning = [MEANING[result.status], ARROW_MEANING[result.direction]]
    .filter(Boolean)
    .join(', ');
  return el(
    'div',
    { className: `tile ${result.status} ${extraClass}`, title: meaning },
    el('span', { className: 'label', textContent: label }),
    picture,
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

// One cast member. A match gets a ring and a tick as well as full colour.
function person({ name, status }) {
  return el(
    'figure',
    { className: `person ${status === GREEN ? 'match' : 'miss'}`, title: MEANING[status] },
    face(name),
    el(
      'figcaption',
      {},
      status === GREEN ? `✓ ${name}` : name,
      hiddenText(MEANING[status]),
    ),
  );
}

export function guessCard(guess, answer, fresh = false) {
  const result = compareGames(guess, answer);
  const cast = result.cast.length
    ? el('div', { className: 'people' }, ...result.cast.map(person))
    : el(
        'div',
        { className: 'chips' },
        chip(guess.cast === null ? 'Cast not listed' : 'No voiced cast', result.noCastStatus),
      );

  const card = el(
    'article',
    { className: fresh ? 'card fresh' : 'card' },
    el(
      'div',
      { className: 'card-top' },
      cover(guess),
      el(
        'div',
        { className: 'card-info' },
        el('h3', { textContent: guess.title }),
        el('div', { className: 'chips' }, ...result.genres.map((g) => chip(g.name, g.status))),
        el(
          'div',
          { className: 'tiles' },
          tile('Year', guess.year, result.year),
          tile('Metacritic', guess.metacritic ?? 'No score', result.metacritic),
          tile('PEGI', guess.pegi ?? 'Not rated', result.pegi),
        ),
      ),
    ),
    el(
      'div',
      { className: 'tiles pair' },
      tile('Studio', guess.studio, result.studio, {
        extraClass: 'studio',
        picture: logo(guess.studio),
      }),
      tile('Series', guess.series ?? 'Standalone', result.series, { extraClass: 'series' }),
    ),
    el(
      'div',
      { className: 'box platforms-box' },
      el('span', { className: 'label', textContent: 'Platforms' }),
      el('div', { className: 'chips' }, ...result.platforms.map((p) => chip(p.name, p.status))),
    ),
    el(
      'div',
      { className: 'cast' },
      el('span', { className: 'label', textContent: 'Cast' }),
      cast,
    ),
  );

  // Order in which the pieces flip over.
  card.querySelectorAll('.chip, .tile, .person').forEach((node, order) => {
    node.style.setProperty('--order', order);
  });
  return card;
}

export function hintItem({ type, text }) {
  const { label } = HINT_TYPES.find((entry) => entry.type === type);
  const body =
    type === 'cast'
      ? el('span', { className: 'hint-person' }, face(text), el('span', { textContent: text }))
      : text;
  return el('li', {}, el('strong', { textContent: label }), body);
}

export function suggestionContents(game) {
  return [cover(game, 'thumb'), el('span', { textContent: game.title })];
}

// Who made each picture and under what licence.
export function creditSections(games) {
  const { covers, logos, faces } = imageCatalogue();
  const titles = new Map(games.map((game) => [game.id, game.title]));
  const section = (heading, entries, nameFor) =>
    el(
      'details',
      {},
      el('summary', { textContent: `${heading} (${entries.length})` }),
      el(
        'ul',
        {},
        ...entries.map(([key, { page, author, licence }]) =>
          el(
            'li',
            {},
            el('a', { href: page, target: '_blank', rel: 'noopener', textContent: nameFor(key) }),
            [author, licence].some(Boolean)
              ? `: ${[author, licence].filter(Boolean).join(', ')}`
              : '',
          ),
        ),
      ),
    );
  return [
    section('Actor photos', Object.entries(faces), (name) => name),
    section('Studio logos', Object.entries(logos), (name) => name),
    section('Game covers', Object.entries(covers), (id) => titles.get(id) ?? id),
  ];
}

const STATE_LABELS = { new: 'Play', playing: 'In progress', won: 'Won', lost: 'Missed' };

// One row of the previous days or practice list. It never names or pictures the
// answer.
export function dayRow({ title, detail, state, guesses }, onOpen) {
  const label = state === 'won' ? `Won in ${guesses}` : STATE_LABELS[state];
  const button = el(
    'button',
    { type: 'button', className: 'day' },
    el(
      'span',
      {},
      el('strong', { textContent: title }),
      el('small', { textContent: detail }),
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
