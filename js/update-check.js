// Asks the player to refresh when the page is running files that differ from
// the published ones, for example a mix of old and new just after an update.
// It imports nothing, so it works even when other files do not agree.

// Every file the page is made of. './' is the page itself.
export const APP_FILES = [
  './',
  'css/background.css',
  'css/styles.css',
  'css/themes.css',
  'js/background.js',
  'js/compare.js',
  'js/config.js',
  'js/daily.js',
  'js/dialogs.js',
  'js/hints.js',
  'js/images.js',
  'js/logo-look.js',
  'js/main.js',
  'js/practice.js',
  'js/search.js',
  'js/share.js',
  'js/storage.js',
  'js/theme-picker.js',
  'js/themes.js',
  'js/ui.js',
  'js/update-check.js',
];

// Returns a function that resolves to true when the page is out of date.
// `read(path, cache)` fetches a file using the given browser cache mode.
export function createChecker(read, files = APP_FILES) {
  let loaded = null;
  return async () => {
    // First the copies the browser already holds, which are what the page used.
    loaded ??= await Promise.all(files.map((file) => read(file, 'force-cache')));
    // Then the server's copies. This also replaces the old ones in the cache,
    // so a refresh afterwards gets the new version.
    const latest = await Promise.all(files.map((file) => read(file, 'no-cache')));
    return latest.some((text, index) => text !== loaded[index]);
  };
}

async function readFile(path, cache) {
  const response = await fetch(path, { cache });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.text();
}

function showNotice() {
  if (document.querySelector('.update-banner')) return;
  const banner = document.createElement('div');
  banner.className = 'update-banner';
  banner.setAttribute('role', 'status');
  const text = document.createElement('span');
  text.textContent = 'A new version of the game is ready.';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pill ready';
  button.textContent = 'Refresh';
  // Progress is saved as the player goes, so refreshing loses nothing.
  button.addEventListener('click', () => location.reload());
  banner.append(text, button);
  document.body.prepend(banner);
}

// Looks when the page opens and when the player comes back to it.
function watch() {
  const WAIT_MS = 5 * 60 * 1000;
  const isOutdated = createChecker(readFile);
  let checked = 0;
  const check = async () => {
    if (document.hidden || Date.now() - checked < WAIT_MS) return;
    checked = Date.now();
    try {
      if (await isOutdated()) showNotice();
    } catch {
      // Offline or a failed request: try again next time.
    }
  };
  document.addEventListener('visibilitychange', check);
  check();
}

if (typeof document !== 'undefined') watch();
