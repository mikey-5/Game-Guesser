// Lets a player close any pop-up box by pressing anywhere outside it.

// True when a point lies outside a box.
export function isOutside(rect, x, y) {
  return x < rect.left || x > rect.right || y < rect.top || y > rect.bottom;
}

export function closeOnOutsideClick(dialog) {
  let pressedOutside = false;

  // Only a press that both starts and ends outside counts, so dragging to select
  // text and letting go outside the box does not close it.
  dialog.addEventListener('pointerdown', (event) => {
    pressedOutside = event.target === dialog && isOutside(dialog.getBoundingClientRect(), event.clientX, event.clientY);
  });

  dialog.addEventListener('click', (event) => {
    const outside =
      event.target === dialog && isOutside(dialog.getBoundingClientRect(), event.clientX, event.clientY);
    if (pressedOutside && outside) dialog.close();
    pressedOutside = false;
  });
}

export function closeAllOnOutsideClick(root = document) {
  for (const dialog of root.querySelectorAll('dialog')) closeOnOutsideClick(dialog);
}

// Loaded as its own script, so it works whatever else happens on the page.
if (typeof document !== 'undefined') closeAllOnOutsideClick();
