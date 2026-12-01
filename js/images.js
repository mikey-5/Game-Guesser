// Game covers, studio logos and actor photos, linked from Wikimedia
// (see data/images.json). Every picture has a text stand-in.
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

// Studios without a logo show only their name, so there is no stand-in.
export function logo(studio) {
  const entry = catalogue.logos[studio];
  if (!entry) return null;
  const plate = frame('logo-plate', entry, '');
  plate.querySelector('img').addEventListener('error', () => plate.remove());
  return plate;
}
