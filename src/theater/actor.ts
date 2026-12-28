interface Pose {
  x: number;
  y: number;
  facing: 1 | -1;
  vx: number;
  vy: number;
  grounded: boolean;
  wind: boolean;
  reach?: number;
}

const colors = [
  {
    edge: '#372035',
    shade: '#663533',
    leather: '#a5512a',
    felt: '#c77838',
    rim: '#ffe599',
    skin: '#ffca81',
    light: '#fff1b3',
    blush: '#f48160',
    scarf: '#1bd4bc',
    fold: '#086368',
  },
  {
    edge: '#164878',
    shade: '#216bab',
    leather: '#3599d3',
    felt: '#54defa',
    rim: '#e8ffff',
    skin: '#98f9ff',
    light: '#edffff',
    blush: '#59bde8',
    scarf: '#c6ffff',
    fold: '#268abd',
  },
  {
    edge: '#482975',
    shade: '#7754b8',
    leather: '#936ad8',
    felt: '#bb9cff',
    rim: '#fff3ff',
    skin: '#dec2ff',
    light: '#fff0ff',
    blush: '#bd84ec',
    scarf: '#f1dcff',
    fold: '#8560c9',
  },
];

// Only the fixed illustration paths are cached. All moving joints, scarf and
// ghost hems are driven by the supplied clock, including during a replay.
const paths = new Map<string, Path2D>();
function path(data: string): Path2D {
  let shape = paths.get(data);
  if (!shape) {
    shape = new Path2D(data);
    paths.set(data, shape);
  }
  return shape;
}

/** Draw from a foot anchor. The top of an echo's hat stays at its contact height. */
export function drawActor(ctx: CanvasRenderingContext2D, pose: Pose, time: number, ghost: 0 | 1 | 2): void {
  const { x, y, facing, vx, vy, grounded, wind } = pose;
  const c = colors[ghost];
  const run = Math.min(1, Math.abs(vx) / 255);
  const air = Math.max(-1, Math.min(1, vy / 500));
  const phase = time * 17;
  const stride = grounded ? Math.sin(phase) * run : 0;
  const breath = Math.sin(time * 3 + ghost);
  const bob = grounded ? Math.abs(stride) * 2 + breath * 0.55 : 0;
  const flutter = Math.sin(time * 8 + ghost);
  const lean = wind ? -0.09 : run * 0.11 + air * 0.07;

  function shape(data: string, fill: string, stroke = '', width = 1.7) {
    const p = path(data);
    ctx.fillStyle = fill;
    ctx.fill(p);
    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke(p);
    }
  }
  function oval(cx: number, cy: number, rx: number, ry: number, fill: string | CanvasGradient) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (ghost) {
    const aura = ctx.createRadialGradient(0, -31, 10, 0, -31, 49);
    aura.addColorStop(0, c.felt + 'b0');
    aura.addColorStop(1, c.felt + '00');
    oval(0, -31, 49, 49, aura);
    ctx.globalAlpha *= 0.8;
  } else {
    // Swing the boots in opposition, lifting only the one returning forward.
    for (const side of [1, -1]) {
      const step = stride * side;
      const lift = grounded ? Math.max(0, Math.cos(phase) * side) * run * 6 : 3 - side * air * 2;
      ctx.save();
      ctx.translate((grounded ? 4.5 - 3 * run : 2) * side, -12 - bob);
      ctx.rotate(grounded ? step * 0.97 : -0.68 * side - air * 0.23);
      ctx.translate(0, -lift);
      shape('M-3 -1H3V6Q8 6 7 11L-3 11Z', side === 1 ? c.shade : c.leather, c.edge, 2);
      shape('M-3 4H3L4 6H-3Z', c.felt);
      ctx.restore();
    }
  }

  // Upper body rotates around the hips; local y = -48 is the hat crown.
  ctx.save();
  ctx.translate(0, -12 - (ghost ? 0 : bob));
  ctx.rotate(lean);

  // The trailing ends rise as the explorer falls or starts running.
  ctx.save();
  ctx.translate(-7, -16);
  ctx.rotate((wind ? 0.3 : run * 0.43) + air * 0.48 - 0.36);
  const tip = -22 - run * 9 - (wind ? 6 : 0);
  const wave = flutter * 3.2;
  ctx.beginPath();
  ctx.moveTo(1, -2);
  ctx.bezierCurveTo(-10, 1, -13, -7 + wave, tip, -3 - wave);
  ctx.lineTo(tip + 4, -wave);
  ctx.lineTo(tip, 4 - wave);
  ctx.bezierCurveTo(-13, -1 + wave, -9, 7, 1, 4);
  ctx.closePath();
  ctx.strokeStyle = c.fold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = c.scarf;
  ctx.fill();
  ctx.restore();

  function arm(side: 1 | -1) {
    const near = side === -1;
    ctx.save();
    ctx.translate(near ? -7 : 7, -13);
    const angle = grounded
      ? -stride * side * 1.08 - side * (0.24 + breath * 0.08)
      : -side * (1.18 + air * 0.73);
    ctx.rotate(
      pose.reach
        ? angle * (1 - pose.reach) - (near ? 1.85 : 2.25) * pose.reach
        : wind
          ? near
            ? -1.4
            : -1.8
          : angle
    );
    if (pose.reach) ctx.scale(1, 1 + pose.reach * 0.45);
    if (wind && near) ctx.scale(1, 1.45);
    shape('M-3 -1Q0 -4 3 -1L4 7H-4Z', near ? c.felt : c.leather, c.edge);
    shape('M-3 6Q2 4 4 8Q5 13 -1 13Q-5 12 -3 6Z', wind ? c.scarf : c.shade, c.edge);
    oval(-1.5, 8.5, 1.3, 1, wind ? c.light : c.felt);
    ctx.restore();
  }
  arm(1);

  if (ghost) {
    ctx.beginPath();
    ctx.moveTo(-9, -18);
    ctx.quadraticCurveTo(-11, -3, -18, 5 + flutter);
    for (let i = 0; i < 3; i++) {
      const left = -18 + i * 10;
      const ripple = Math.sin(time * 6 + i * 2) * 2;
      ctx.quadraticCurveTo(left + 7, 14 + ripple, left + 10, 5 + ripple);
    }
    ctx.lineTo(9, -18);
    ctx.fillStyle = c.leather;
    ctx.fill();
    ctx.strokeStyle = c.rim;
    ctx.lineWidth = 2;
    ctx.stroke();
    shape('M-5 -13H9L10 4Q3 8 -2 4Z', c.felt);
  } else {
    shape('M-10 -16Q-18 -18 -16 -4Q-14 0 -8 -2Z', c.leather, c.edge);
    shape('M-9 -17H8L11 -2Q4 2 -11 -1Z', c.felt, c.edge, 2);
    shape('M-10 -11L2 -7L10 -10L11 -4L-10 -5Z', c.shade);
    shape('M2 -9H7V-4H2Z', c.rim, c.edge, 1);
  }

  // Face, fringe, two blinking eyes and a cheek lit by the sky.
  shape('M-13 -35Q-16 -15 1 -15Q17 -15 14 -34Z', c.skin, c.edge, 2);
  shape('M-12 -34H14L14 -31Q3 -34 -4 -27L-7 -23Q-11 -24 -12 -29Z', ghost ? c.leather : c.shade);
  oval(-3.7, -21, 2.6, 1.4, c.blush);
  oval(12.1, -21.7, 1.4, 1, c.blush);
  const blink = (time + 0.8 * ghost) % 3.7 > 3.57;
  for (const eye of [0.4, 9.6]) {
    oval(eye, -25, 1.85, blink ? 0.5 : 3.1, c.edge);
    if (!blink) oval(eye + 0.5, -26.4, 0.68, 0.78, '#fff');
  }
  if (ghost || wind) oval(5.5, -20.5, 1.2, 1.2, c.edge);
  else shape('M3 -21Q5 -17 8 -21Q5 -19 3 -21Z', c.edge);
  shape('M-11 -21Q0 -15 10 -19Q13 -16 10 -13Q1 -10 -11 -15Z', c.scarf, c.fold);
  shape('M-8 -19Q0 -16 8 -17Q0 -14 -8 -19Z', c.light);
  arm(-1);

  // A slightly upturned brim, pinched leather crown and brass hat pin.
  ctx.translate(0, -34);
  ctx.rotate(-0.09 - lean * 0.7 + air * 0.07);
  shape('M-13 1L-11 -11Q-8 -16 -2 -13Q9 -16 11 -10L13 0Z', c.felt, c.edge, 2);
  shape('M-12 -4L-10 -11Q-8 -13 -5 -12L-6 -4Z', c.leather);
  shape('M-4 -11Q5 -15 9 -10Q6 -12 -4 -11Z', c.rim);
  shape('M-13 -6Q-2 -3 12 -6L13 -1Q1 3 -13 -2Z', c.edge);
  shape('M-21 -4Q-4 1 20 -2Q24 1 13 3Q-5 6 -18 2Q-23 0 -21 -4Z', c.leather, c.edge, 1.8);
  shape('M-20 -3Q-4 2 20 -1Q-2 5 -20 -3Z', c.rim);
  oval(-6, -3.5, 2.3, 2.3, c.rim);
  oval(-6, -3.5, 1.15, 1.15, c.fold);
  ctx.restore();

  if (ghost) {
    // This highlight stays fixed even as the hat tilts under it.
    oval(0, -60, 16, 1.5, c.rim);
    oval(0, -60, 10, 0.9, '#fff');
  } else if (wind) {
    oval(18, -30, 6 + flutter, 6 + flutter, '#96fff880');
    oval(18, -30, 3.2, 3.2, '#efffff');
  }
  ctx.restore();
}
