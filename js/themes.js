// Background themes. `grid` says how the floor grid is drawn: 'still',
// 'moving', or null for themes without one. A theme without a grid needs its own
// html[data-theme='<id>'] style in css/background.css.
export const THEMES = [
  {
    id: 'synthwave',
    label: 'Synthwave',
    description: 'Neon sunset and grid, standing still',
    grid: 'still',
  },
  {
    id: 'synthwave-moving',
    label: 'Synthwave in motion',
    description: 'The grid scrolls. Uses more graphics power',
    grid: 'moving',
  },
  { id: 'plain', label: 'Plain', description: 'Calm dark blue, the lightest choice', grid: null },
];

// index.html reads this key too, so the right background shows straight away.
export const THEME_KEY = 'game-guesser:theme';

const isTheme = (id) => THEMES.some((theme) => theme.id === id);

export const themeById = (id) => THEMES.find((theme) => theme.id === id) ?? THEMES[0];

export function loadTheme(storage = globalThis.localStorage) {
  try {
    const saved = storage.getItem(THEME_KEY);
    if (isTheme(saved)) return saved;
  } catch {
    // Blocked storage: use the default.
  }
  return THEMES[0].id;
}

export function saveTheme(id, storage = globalThis.localStorage) {
  if (!isTheme(id)) return;
  try {
    storage.setItem(THEME_KEY, id);
  } catch {
    // The choice still applies until the page is closed.
  }
}
