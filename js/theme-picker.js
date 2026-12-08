// The background and its picker. Loaded on its own, so that if anything here
// fails the game still works.
import { createGrid } from './background.js';
import { THEMES, themeById, loadTheme, saveTheme } from './themes.js';

const $ = (id) => document.getElementById(id);

// A page and scripts from different versions may not agree about the canvas.
function startGrid() {
  try {
    return createGrid($('grid'));
  } catch (error) {
    console.warn('The background grid could not start.', error);
    return { setMode() {} };
  }
}

const grid = startGrid();
let current = loadTheme();

function apply() {
  document.documentElement.dataset.theme = current;
  grid.setMode(themeById(current).grid);
}

function choiceButton({ id, label, description }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pill';
  button.setAttribute('aria-pressed', String(id === current));
  button.classList.add('theme-card');
  const preview = document.createElement('span');
  preview.className = 'theme-preview';
  preview.dataset.preview = id;
  preview.setAttribute('aria-hidden', 'true');
  const name = document.createElement('strong');
  name.textContent = label;
  const detail = document.createElement('small');
  detail.textContent = description;
  button.append(preview, name, detail);
  button.addEventListener('click', () => {
    current = id;
    saveTheme(id);
    apply();
    $('theme-dialog').close();
  });
  return button;
}

$('theme-button')?.addEventListener('click', () => {
  $('theme-choices').replaceChildren(...THEMES.map(choiceButton));
  $('theme-dialog').showModal();
});
apply();
