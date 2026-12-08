// Background themes. `grid` is 'still' for the synthwave floor grid, or null for
// themes without one. A theme without a grid needs its own
// html[data-theme='<id>'] style in css/themes.css or css/background.css.
export const THEMES = [
  {
    id: 'synthwave',
    label: 'Synthwave',
    description: 'Neon sunset and grid, standing still',
    grid: 'still',
  },
  { id: 'plain', label: 'Plain', description: 'Calm dark blue, the lightest choice', grid: null },
  {
    id: 'seventies',
    label: 'Seventies Stripes',
    description: 'Warm olive, halftone dots and looping stripes',
    grid: null,
  },
  {
    id: 'retro-pad',
    label: 'Retro Pad',
    description: 'Indigo with outlined circle, cross, square and triangle',
    grid: null,
  },
  {
    id: 'neon-coast',
    label: 'Sunshine Collage',
    description: 'Sunset palms and a patchwork of bright city scenes',
    grid: null,
  },
  {
    id: 'pixel-plains',
    label: '8-bit Plains',
    description: 'Pixel clouds, green hills and brick ground',
    grid: null,
  },
  {
    id: 'golden-ruins',
    label: 'Golden Ruins',
    description: 'A glowing golden ring over misty ruins',
    grid: null,
  },
  {
    id: 'arcade-night',
    label: 'Arcade Night',
    description: 'A row of glowing cabinets on a neon carpet',
    grid: null,
  },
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
