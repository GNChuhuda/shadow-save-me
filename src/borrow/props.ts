type C = CanvasRenderingContext2D;

const ink = '#302441';
const sun = '#fff1ba';

function shape(c: C, fill: string, points: number[], edge = '', width = 2) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (edge) {
    c.lineWidth = width;
    c.strokeStyle = edge;
    c.stroke();
  }
}

function lamp(c: C, x: number, y: number, t: number) {
  c.save();
  c.translate(x, y);
  c.rotate(Math.sin(t * 2.7 + x) * 0.1);
  const glow = c.createRadialGradient(0, 0, 2, 0, 0, 18 + 2 * Math.sin(4 * t));
  glow.addColorStop(0, '#ffdc78ca');
  glow.addColorStop(1, '#ffa34300');
  c.fillStyle = glow;
  c.fillRect(-21, -21, 42, 42);
  shape(c, '#8b4843', [-5, -7, 5, -7, 4, 8, -4, 8], ink);
  shape(c, sun, [-6, -4, -3, -6, 3, -6, 6, -4, 5, 4, 2, 6, -2, 6, -5, 4]);
  c.restore();
}

/** Broadside with a raised, tapered prow. The local origin is the waterline. */
export function ferry(c: C, color: string, t: number, facing: number): void {
  c.save();
  c.scale(facing, 1);
  c.lineJoin = 'round';
  const wave = 3 * Math.sin(t * 4.5);
  c.fillStyle = ink;
  c.fillRect(-8, -102, 4, 50);
  shape(c, color, [-7, -99, -22, -98, -40, -99 + wave, -31, -91 + wave,
    -41, -83 + wave, -24, -85, -7, -83], ink, 2.5);
  shape(c, '#fff7c2a8', [-7, -99, -22, -98, -38, -98 + wave, -22, -95, -7, -94]);
  shape(c, '#ffe79c', [-10, -101, -6, -104, -2, -101, -6, -97]);

  // Glowing cabin, with the front face cut back in the shade of the eaves.
  shape(c, '#8c4e4d', [-78, -13, -57, -26, 78, -29, 45, -9], ink, 3);
  shape(c, ink, [-47, -48, 40, -54, 40, -19, 23, -11, -47, -11]);
  for (let x = -42; x < 20; x += 21) {
    shape(c, sun, [x, -45, x + 16, -45, x + 16, -20, x, -20]);
    shape(c, '#f38c52', [x, -45, x + 16, -45, x + 16, -36, x, -30]);
    shape(c, '#b25a52', [x, -43, x + 16, -43, x + 16, -39, x, -39]);
  }
  shape(c, '#ffa863', [27, -39, 36, -44, 36, -25, 27, -20]);
  shape(c, '#fff4bc', [27, -28, 36, -40, 36, -25, 27, -20]);
  // Broad fabric facets keep each ferry recognizable on a small screen.
  shape(c, color, [-61, -45, -40, -70, -24, -77, 38, -77, 55, -55, 35, -44], ink, 3);
  shape(c, '#55355c7a', [20, -68, 38, -76, 54, -55, 35, -45]);
  shape(c, '#fffee669', [-40, -69, -24, -76, 38, -76, 20, -68]);
  for (const x of [-32, 6]) shape(c, '#fff7d6ad', [x, -68, x + 5, -68, x + 8, -46, x - 4, -46]);
  shape(c, sun, [-40, -70, 21, -70, 38, -76, 21, -66, -43, -66]);
  shape(c, ink, [-62, -48, 35, -48, 55, -57, 55, -51, 35, -41, -62, -41]);
  shape(c, color, [-60, -47, 34, -47, 34, -45, -60, -45]);

  c.fillStyle = ink;
  for (const x of [-66, -48, -29, -11, 7, 24, 43]) c.fillRect(x, -25, 3, 14);
  c.fillRect(54, -44, 4, 28);
  shape(c, '#db7954', [-68, -26, 42, -26, 58, -33, 58, -28, 43, -22, -68, -22], ink, 1.6);
  shape(c, ink, [-80, -17, -40, -12, 31, -13, 81, -31, 61, 1, 34, 12, -55, 12], ink);
  shape(c, '#a4514b', [-74, -13, 34, -9, 57, -16, 33, 6, -54, 6]);
  shape(c, color, [-72, -10, 32, -7, 72, -21, 64, -12, 32, 1, -63, -1]);
  shape(c, '#4e295d65', [32, -11, 78, -27, 59, -1, 32, 9]);
  shape(c, sun, [-78, -16, 31, -12, 80, -30, 76, -24, 32, -8, -74, -12]);
  lamp(c, -58, -31, t);
  lamp(c, 56, -44, t);
  c.restore();
}

/** The wrist leads each stroke. Outer flight feathers follow on a slight delay. */
export function bird(c: C, color: string, t: number, facing: number): void {
  c.save();
  c.scale(facing, 1);
  c.lineJoin = 'round';
  const beat = t * 6.8;
  const lift = Math.cos(beat);
  const tip = Math.cos(beat - 0.52);
  const rim = '#fffae1';
  const tail = 3 * Math.sin(beat - 0.7);
  const far = -37 - 16 * tip;
  const near = -10 - 38 * tip;
  const reach = -36 - 17 * tip;
  const elbow = -6 - 18 * lift;
  const wrist = -2 - 8 * lift;
  shape(c, color, [0, -6, 18, elbow * 0.5 - 15, 34, far, 9, far * 0.73, -17, -4], rim, 3);
  shape(c, '#38315e8e', [0, -6, 18, elbow * 0.5 - 15, 34, far, 9, elbow * 0.5 - 13, -17, -4]);
  shape(c, color, [-17, -3, -56, -10 + tail, -40, 2 + tail, -61, 19 + tail, -16, 9], rim, 3);
  shape(c, '#352645b0', [-18, 0, -54, -9 + tail, -36, 3 + tail, -57, 17 + tail, -18, 6]);
  shape(c, color, [-35, 4, 0, -9, 19, -10, 28, -18, 40, -17, 49, -9, 61, -6,
    45, -1, 34, 9, 11, 14, -10, 11], rim, 3);
  shape(c, rim, [-25, 6, 12, 8, 29, 3, 42, -1, 34, 9, 11, 14, -10, 11]);
  shape(c, ink, [17, -8, 28, -17, 40, -16, 49, -8, 60, -6, 43, -4, 32, -2]);
  shape(c, '#ffc075', [48, -8, 60, -6, 46, -4]);
  c.fillStyle = rim;
  c.beginPath();
  c.arc(40, -10, 2.7, 0, 2 * Math.PI);
  c.fill();
  const inner = elbow + 6 + 8 * lift;
  const feather = near * 0.63 + 5;
  shape(c, color, [15, 0, wrist, elbow, reach, near, reach * 0.5 - 12, feather,
    -19, inner, -5, 9], rim, 3);
  shape(c, '#3e32644d', [reach, near, wrist - 10, (inner + elbow) / 2,
    10, 3, -5, 9, -19, inner, reach * 0.5 - 12, feather]);
  shape(c, '#ffffff84', [reach, near, wrist, elbow, 15, 0, wrist - 4, elbow + 3]);
  c.restore();
}
