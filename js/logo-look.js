// Studio logos come in every colour, so each one sits on a light or a dark
// backing, whichever shows it best. This reads a small copy of the picture.

// Width of the small copy that is looked at.
export const SAMPLE_WIDTH = 64;

// Returns 'light' for logos that need a light backing (mostly dark ones, or ones
// with their own white box) and 'dark' for bright and colourful ones.
export function logoLook(data, width, height) {
  let visible = 0;
  let dark = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    visible += 1;
    const luminance = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    if (luminance < 0.3) dark += 1;
  }

  const whiteCorner = (x, y) => {
    const i = (y * width + x) * 4;
    return data[i + 3] >= 200 && data[i] > 240 && data[i + 1] > 240 && data[i + 2] > 240;
  };
  const whiteCorners = [
    whiteCorner(0, 0),
    whiteCorner(width - 1, 0),
    whiteCorner(0, height - 1),
    whiteCorner(width - 1, height - 1),
  ].filter(Boolean).length;

  // A white box is part of the picture, and almost nothing visible tells us little.
  if (whiteCorners >= 2 || visible < width * height * 0.02) return 'light';
  return dark / visible >= 0.45 ? 'light' : 'dark';
}
