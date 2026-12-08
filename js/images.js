// Game covers, studio logos and actor photos, linked from Wikimedia
// (see data/images.json). Every picture has a text stand-in.
import { SAMPLE_WIDTH, logoLook } from './logo-look.js';

let catalogue = { covers: {}, logos: {}, faces: {} };

export function setImages(data) {
  catalogue = { ...catalogue, ...data };
}

export const imageCatalogue = () => catalogue;

export function initials(name) {
  const words = name.split(/\s+/).filter(Boolean);
  const chosen = words.length > 1 ? [words[0], words.at(-1)] : words;
  return chosen.map((word) => [...word][0].toUpperCase()).join('');
}

function node(tag, className, text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

// A framed picture that shows the stand-in text if there is no picture or it
// fails to load. The names are written next to it, so it needs no alt text.
function frame(className, entry, standIn) {
  const box = node('span', className);
  box.setAttribute('aria-hidden', 'true');
  const showStandIn = () => box.replaceChildren(node('span', 'stand-in', standIn));
  if (!entry) {
    showStandIn();
    return box;
  }
  const image = document.createElement('img');
  image.alt = '';
  image.decoding = 'async';
  image.addEventListener('error', showStandIn);
  image.src = entry.url;
  box.append(image);
  return box;
}

export const cover = (game, className = 'cover') =>
  frame(className, catalogue.covers[game.id], game.title);

export const face = (name) => frame('face', catalogue.faces[name], initials(name));

// What each logo looked like when last measured, so it is only measured once.
const looks = new Map();

// 'light' or 'dark' backing for a loaded logo. If the browser will not let the
// picture be read, the light backing used before is the safe choice.
function measure(image) {
  try {
    const width = SAMPLE_WIDTH;
    const height = Math.max(8, Math.round((width * image.naturalHeight) / image.naturalWidth));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0, width, height);
    return logoLook(context.getImageData(0, 0, width, height).data, width, height);
  } catch {
    return 'light';
  }
}

// Studios without a logo show only their name, so there is no stand-in.
// The backing stays hidden until the logo has been looked at, so the box keeps
// its place without flashing the wrong colour.
export function logo(studio) {
  const entry = catalogue.logos[studio];
  if (!entry) return null;
  const plate = node('span', 'logo-plate pending');
  plate.setAttribute('aria-hidden', 'true');
  const show = (look) => {
    looks.set(entry.url, look);
    plate.className = `logo-plate on-${look}`;
  };

  const image = document.createElement('img');
  image.alt = '';
  image.decoding = 'async';
  // Wikimedia allows its pictures to be read, which is needed to measure them.
  image.crossOrigin = 'anonymous';
  let retried = false;
  image.addEventListener('load', () => show(looks.get(entry.url) ?? measure(image)));
  image.addEventListener('error', () => {
    if (retried) return plate.remove();
    // Try again without asking to read it; it will just use the light backing.
    retried = true;
    image.removeAttribute('crossorigin');
    image.src = entry.url;
  });
  image.src = entry.url;
  plate.append(image);
  return plate;
}
