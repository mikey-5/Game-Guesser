// Draws the floor grid of the synthwave theme once, on a canvas the size of the
// floor. Nothing here animates. (An enormous tilted element used for this before
// was too big for graphics cards on wide screens and broke up.)
const ROW_SPACING = 0.16;

function draw(context, width, height) {
  context.clearRect(0, 0, width, height);

  // Lines running into the distance all meet in the middle of the horizon.
  const gap = Math.max(46, width / 18);
  const reach = Math.ceil(width / 2 / gap) * 4;
  context.strokeStyle = 'rgba(0, 229, 255, 0.6)';
  context.lineWidth = 1.5;
  context.beginPath();
  for (let k = -reach; k <= reach; k += 1) {
    context.moveTo(width / 2, 0);
    context.lineTo(width / 2 + k * gap, height);
  }
  context.stroke();

  context.strokeStyle = 'rgba(255, 79, 216, 0.75)';
  for (let n = 1; ; n += 1) {
    const y = height / (1 + n * ROW_SPACING);
    if (y < 4) break;
    context.lineWidth = Math.max(0.75, (2.2 * y) / height);
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }
}

export function createGrid(canvas) {
  const context = canvas.getContext('2d');
  // 'still' to show the grid, or null when the theme has none.
  let mode = null;

  const paint = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!mode || !width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const wide = Math.round(width * scale);
    const tall = Math.round(height * scale);
    if (canvas.width !== wide || canvas.height !== tall) {
      canvas.width = wide;
      canvas.height = tall;
    }
    context.setTransform(scale, 0, 0, scale, 0, 0);
    draw(context, width, height);
  };

  new ResizeObserver(paint).observe(canvas);

  return {
    setMode(value) {
      mode = value;
      paint();
    },
  };
}
