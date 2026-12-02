// Draws the moving floor grid of the synthwave theme on a canvas the size of
// the floor. (An enormous tilted element used for this before was too big for
// graphics cards on wide screens and broke up.)
const CYCLE_MS = 2400;
// Moving the grid is limited to about 30 pictures a second to spare the
// graphics card.
const FRAME_MS = 1000 / 30;
const ROW_SPACING = 0.16;

// Screen heights of the horizontal lines, nearest first. The horizon is at 0
// and the bottom edge at `height`. `phase` runs from 0 to 1 as the floor moves
// forward by one row.
export function gridRows(height, phase) {
  const rows = [];
  for (let n = 1; ; n += 1) {
    const y = height / (1 + (n - phase) * ROW_SPACING);
    if (y < 4) return rows;
    rows.push(y);
  }
}

function draw(context, width, height, phase) {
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
  for (const y of gridRows(height, phase)) {
    context.lineWidth = Math.max(0.75, (2.2 * y) / height);
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }
}

export function createGrid(canvas) {
  const context = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // 'still', 'moving', or null when the theme has no grid.
  let mode = null;
  let frame = 0;
  let painted = -Infinity;

  const moving = () => mode === 'moving' && !still.matches;

  const paint = (time = 0) => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    // A still grid is drawn once, so it can be sharp. A moving one is redrawn
    // constantly, so it keeps to the lower resolution.
    const scale = moving() ? 1 : Math.min(devicePixelRatio || 1, 2);
    const wide = Math.round(width * scale);
    const tall = Math.round(height * scale);
    if (canvas.width !== wide || canvas.height !== tall) {
      canvas.width = wide;
      canvas.height = tall;
    }
    context.setTransform(scale, 0, 0, scale, 0, 0);
    draw(context, width, height, moving() ? (time % CYCLE_MS) / CYCLE_MS : 0);
  };

  const loop = (time) => {
    // The small allowance stops timing jitter from halving the rate.
    if (time - painted >= FRAME_MS - 2) {
      painted = time;
      paint(time);
    }
    frame = requestAnimationFrame(loop);
  };

  const refresh = () => {
    cancelAnimationFrame(frame);
    if (!mode) return;
    paint(performance.now());
    if (moving()) frame = requestAnimationFrame(loop);
  };

  new ResizeObserver(() => mode && paint(performance.now())).observe(canvas);
  still.addEventListener('change', refresh);

  return {
    setMode(value) {
      mode = value;
      refresh();
    },
  };
}
