import { MAX_GUESSES } from './config.js';
import {
  localDateKey,
  puzzleNumber,
  answerIdFor,
  dateForPuzzle,
  pastPuzzleNumbers,
  msUntilTomorrow,
} from './daily.js';
import {
  availableCount,
  guessesUntilNext,
  hintOptions,
  revealHint,
  shouldOfferHint,
  unlockedCount,
} from './hints.js';
import { searchGames } from './search.js';
import { loadProgress, saveProgress, puzzleState, emptyProgress } from './storage.js';
import { practiceId, practiceSlot, practiceSlots } from './practice.js';
import { shareText } from './share.js';
import {
  el,
  guessCard,
  hintItem,
  progressBar,
  dayRow,
  suggestionContents,
  creditSections,
} from './ui.js';
import { setImages } from './images.js';

const $ = (id) => document.getElementById(id);

const input = $('search-input');
const list = $('suggestions');

let games = [];
let byId = new Map();
let schedule = [];
let practice = [];
// The puzzle on screen: today's, an earlier day's, or a practice game.
let answer;
let progress;
let suggestions = [];
let highlighted = 0;
let countdownTimer;
let hintTimer;
// Fixed when the page loads, so a game in progress keeps its date.
const today = localDateKey();
const todayNumber = puzzleNumber(today);

const guessedGames = () => progress.guesses.map((id) => byId.get(id)).filter(Boolean);
const state = () => puzzleState(progress, MAX_GUESSES);
const isWon = () => state() === 'won';
const isOver = () => state() === 'won' || state() === 'lost';
const isToday = () => progress.number === todayNumber;
const isPractice = () => practiceSlot(progress.number) !== null;

const formatDate = (date) =>
  date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

// The saved progress and answer for one puzzle, or null if its game is missing.
function puzzle(number) {
  const game = byId.get(answerIdFor(number, schedule));
  return game ? { answer: game, progress: loadProgress(number, game.id) } : null;
}

// The same for a practice game.
function practiceGame(slot) {
  const game = byId.get(practice[slot - 1]);
  return game ? { answer: game, progress: loadProgress(practiceId(slot), game.id) } : null;
}

function show(view) {
  clearTimeout(hintTimer);
  for (const name of ['home', 'archive', 'practice', 'game']) $(name).hidden = view !== name;
  $('home-button').hidden = view === 'home';
  window.scrollTo(0, 0);
}

function showHome() {
  const todays = puzzleState(puzzle(todayNumber).progress, MAX_GUESSES);
  $('play-button').textContent =
    todays === 'new' ? '▶ PLAY' : todays === 'playing' ? '▶ CONTINUE' : 'SEE RESULT';
  show('home');
}

function showArchive() {
  if (reloadIfStale()) return;
  const rows = pastPuzzleNumbers(todayNumber)
    .map((number) => ({ number, saved: puzzle(number) }))
    .filter(({ saved }) => saved)
    .map(({ number, saved }) =>
      dayRow(
        {
          title: formatDate(dateForPuzzle(number)),
          detail: `Puzzle #${number}`,
          state: puzzleState(saved.progress, MAX_GUESSES),
          guesses: saved.progress.guesses.length,
        },
        () => openPuzzle(number),
      ),
    );
  $('days').replaceChildren(...rows);
  $('archive-empty').hidden = rows.length > 0;
  show('archive');
  $('archive-title').focus();
}

function showPractice() {
  if (reloadIfStale()) return;
  const rows = practiceSlots(practice)
    .map((slot) => ({ slot, saved: practiceGame(slot) }))
    .filter(({ saved }) => saved)
    .map(({ slot, saved }) =>
      dayRow(
        {
          title: `Practice ${slot}`,
          detail: 'Just for practice',
          state: puzzleState(saved.progress, MAX_GUESSES),
          guesses: saved.progress.guesses.length,
        },
        () => openPractice(slot),
      ),
    );
  $('practice-list').replaceChildren(...rows);
  show('practice');
  $('practice-title').focus();
}

function openPuzzle(number) {
  if (reloadIfStale()) return;
  const day = number === todayNumber ? "Today's game" : formatDate(dateForPuzzle(number));
  enterGame(puzzle(number), `${day} · #${number}`);
}

function openPractice(slot) {
  if (reloadIfStale()) return;
  enterGame(practiceGame(slot), `Practice ${slot} of ${practice.length}`);
}

function enterGame(saved, label) {
  ({ answer, progress } = saved);
  input.value = '';
  closeSuggestions();
  $('puzzle-label').textContent = label;
  render();
  show('game');
  if (!isOver()) input.focus();
}

function render({ fresh = false } = {}) {
  const guesses = guessedGames();
  const used = progress.guesses.length;
  const over = isOver();

  $('counter').textContent = over
    ? `${used} of ${MAX_GUESSES} used`
    : `Guess ${used + 1} of ${MAX_GUESSES}`;
  $('search').hidden = over;
  $('give-up-button').hidden = over;
  $('empty').hidden = used > 0 || over;
  $('progress').replaceChildren(...progressBar(MAX_GUESSES, used, isWon()));
  $('guesses').replaceChildren(
    ...guesses
      .map((game, index) =>
        el('li', {}, guessCard(game, answer, fresh && index === guesses.length - 1)),
      )
      .reverse(),
  );
  $('hints').replaceChildren(...progress.hints.map(hintItem));
  renderHintButton(over);
  renderResult(over);
}

function renderHintButton(over) {
  const button = $('hint-button');
  const used = progress.guesses.length;
  const ready =
    availableCount(used, progress.hints) > 0 &&
    hintOptions(answer, guessedGames(), progress.hints).length > 0;
  const wait = guessesUntilNext(used);

  // Kept in place when the game ends so the layout does not jump.
  button.style.visibility = over ? 'hidden' : 'visible';
  button.disabled = !ready;
  button.classList.toggle('ready', ready);
  if (ready) button.textContent = '💡 Get hint';
  else if (wait !== null) button.textContent = `🔒 Hint in ${wait}`;
  else button.textContent = unlockedCount(used) === progress.hints.length ? 'Hints used' : 'No hints';
}

function countdownText() {
  const total = Math.max(0, Math.floor(msUntilTomorrow() / 1000));
  const parts = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
  return `Next game in ${parts.map((n) => String(n).padStart(2, '0')).join(':')}`;
}

function renderResult(over) {
  const panel = $('result');
  clearInterval(countdownTimer);
  panel.hidden = !over;
  if (!over) return;

  const won = isWon();
  const used = progress.guesses.length;
  const countdown = isToday() ? el('p', { textContent: countdownText() }) : null;
  const share = el('button', { type: 'button', className: 'play', textContent: 'SHARE' });
  share.addEventListener('click', () => copyResult(share, won));
  const more = el('button', {
    type: 'button',
    className: 'menu-button',
    textContent: isPractice() ? 'Practice games' : 'Previous days',
  });
  more.addEventListener('click', isPractice() ? showPractice : showArchive);
  const again = isPractice()
    ? el('button', { type: 'button', className: 'menu-button', textContent: 'Play again' })
    : null;
  again?.addEventListener('click', () => {
    progress = emptyProgress(progress.number, answer.id);
    saveProgress(progress);
    render();
    input.focus();
  });

  panel.className = won ? 'result won' : 'result';
  const parts = [
    el('h2', { textContent: won ? 'YOU WIN!' : 'GAME OVER' }),
    el('p', {
      textContent: won
        ? `Solved in ${used} ${used === 1 ? 'guess' : 'guesses'}.`
        : isToday()
          ? "Today's game was"
          : 'The game was',
    }),
    el('p', { className: 'answer', textContent: answer.title }),
    el('div', { className: 'result-actions' }, share, again, more),
    countdown,
    // A winning guess already shows these details in the list below.
    won ? null : guessCard(answer, answer),
  ];
  panel.replaceChildren(...parts.filter(Boolean));
  if (!countdown) return;
  countdownTimer = setInterval(() => {
    countdown.textContent = countdownText();
  }, 1000);
}

async function copyResult(button, won) {
  const slot = practiceSlot(progress.number);
  const text = shareText({
    label: slot ? `Practice ${slot}` : `#${progress.number}`,
    guessedGames: guessedGames(),
    answer,
    won,
    hintsUsed: progress.hints.length,
    url: location.origin + location.pathname,
  });
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'COPIED!';
  } catch {
    // No clipboard access: show the text so it can be copied by hand.
    const box = el('textarea', { value: text, readOnly: true, rows: text.split('\n').length });
    button.replaceWith(box);
    box.select();
  }
}

function closeSuggestions() {
  suggestions = [];
  list.hidden = true;
  list.replaceChildren();
  input.setAttribute('aria-expanded', 'false');
  input.removeAttribute('aria-activedescendant');
}

function highlight(index) {
  highlighted = index;
  [...list.children].forEach((item, i) => {
    item.setAttribute('aria-selected', String(i === index));
  });
  const active = list.children[index];
  input.setAttribute('aria-activedescendant', active.id);
  active.scrollIntoView({ block: 'nearest' });
}

function updateSuggestions() {
  if (!input.value.trim()) return closeSuggestions();
  suggestions = searchGames(games, input.value, progress.guesses);
  const items = suggestions.map((game, index) => {
    const item = el('li', { id: `option-${index}` }, ...suggestionContents(game));
    item.setAttribute('role', 'option');
    item.addEventListener('click', () => makeGuess(game));
    return item;
  });
  list.replaceChildren(
    ...(items.length ? items : [el('li', { className: 'none', textContent: 'No games found' })]),
  );
  list.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  if (items.length) highlight(0);
  else input.removeAttribute('aria-activedescendant');
}

// Another day has started since the page loaded.
function reloadIfStale() {
  if (localDateKey() === today) return false;
  location.reload();
  return true;
}

function makeGuess(game) {
  if (reloadIfStale() || isOver() || progress.guesses.includes(game.id)) return;
  clearTimeout(hintTimer);
  progress.guesses.push(game.id);
  saveProgress(progress);
  input.value = '';
  closeSuggestions();
  render({ fresh: true });
  if (isOver()) {
    input.blur();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  offerHint();
}

function offerHint() {
  const optionCount = hintOptions(answer, guessedGames(), progress.hints).length;
  if (!shouldOfferHint(progress.guesses.length, { over: isOver(), optionCount })) return;
  // Lets the new result card finish flipping first.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  hintTimer = setTimeout(
    () => {
      if (!document.querySelector('dialog[open]')) openHintDialog();
    },
    still ? 600 : 1700,
  );
}

function openHintDialog() {
  const dialog = $('hint-dialog');
  const buttons = hintOptions(answer, guessedGames(), progress.hints).map(({ type, label }) => {
    const button = el('button', { type: 'button', className: 'pill', textContent: label });
    button.addEventListener('click', () => {
      progress.hints.push(revealHint(type, answer, guessedGames()));
      saveProgress(progress);
      dialog.close();
      render();
    });
    return button;
  });
  $('hint-choices').replaceChildren(...buttons);
  dialog.showModal();
}

function listen() {
  $('play-button').addEventListener('click', () => openPuzzle(todayNumber));
  $('archive-button').addEventListener('click', showArchive);
  $('practice-button').addEventListener('click', showPractice);
  $('home-button').addEventListener('click', showHome);
  for (const id of ['help-button', 'how-button']) {
    $(id).addEventListener('click', () => $('help-dialog').showModal());
  }
  $('hint-button').addEventListener('click', openHintDialog);
  $('credits-button').addEventListener('click', () => {
    $('credits-list').replaceChildren(...creditSections(games));
    $('credits-dialog').showModal();
  });

  $('give-up-button').addEventListener('click', () => {
    $('give-up-dialog').returnValue = '';
    $('give-up-dialog').showModal();
  });
  $('give-up-dialog').addEventListener('close', () => {
    if ($('give-up-dialog').returnValue !== 'confirm') return;
    clearTimeout(hintTimer);
    progress.gaveUp = true;
    saveProgress(progress);
    closeSuggestions();
    render();
  });

  input.addEventListener('input', updateSuggestions);
  input.addEventListener('focus', updateSuggestions);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeSuggestions();
    if (!suggestions.length) return;
    const count = suggestions.length;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      highlight((highlighted + 1) % count);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      highlight((highlighted - 1 + count) % count);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      makeGuess(suggestions[highlighted]);
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!$('search').contains(event.target)) closeSuggestions();
  });
  input.addEventListener('blur', () => {
    // Waits so that a click on a suggestion lands first.
    setTimeout(() => {
      if (document.activeElement !== input) closeSuggestions();
    }, 200);
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) reloadIfStale();
  });
}

async function loadJson(path) {
  // Asks the server each time so friends get new games as soon as they are published.
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}

async function start() {
  $('date').textContent = formatDate(new Date());
  const [gameList, days, images, practiceList] = await Promise.all([
    loadJson('data/games.json'),
    loadJson('data/schedule.json'),
    // The game is still playable without pictures.
    loadJson('data/images.json').catch((error) => {
      console.warn(error);
      return {};
    }),
    // Nor does the daily game depend on the practice list.
    loadJson('data/practice.json').catch((error) => {
      console.warn(error);
      return [];
    }),
  ]);
  setImages(images);
  practice = practiceList;
  games = gameList;
  schedule = days;
  byId = new Map(games.map((game) => [game.id, game]));
  if (!puzzle(todayNumber)) throw new Error(`No game found for puzzle ${todayNumber}`);

  listen();
  showHome();
  $('play-button').disabled = false;
  $('archive-button').disabled = false;
  $('practice-button').disabled = practice.length === 0;
}

start().catch((error) => {
  console.error(error);
  $('notice').textContent = "Today's game could not be loaded. Please refresh the page.";
  $('notice').hidden = false;
});
