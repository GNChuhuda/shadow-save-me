import type { Theater } from './engine';
import {
  WEST,
  EAST,
  UPPER,
  LOWER,
  RADIUS,
  UP_TICKS,
  DOWN_TICKS,
  DWELL as dwell,
  atWindow,
  flight,
  parcel,
} from './pass';

type Brush = CanvasRenderingContext2D;
type Ink = string | CanvasGradient;
const tau = 2 * Math.PI;
const trim = '#25172d';
const amber = '#ffce68';
const cyan = '#6ef8ff';

function wash(c: Brush, top: number, bottom: number, ...stops: string[]) {
  const g = c.createLinearGradient(0, top, 0, bottom);
  stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
  return g;
}

function rect(c: Brush, ink: Ink, x: number, y: number, w: number, h: number) {
  c.fillStyle = ink;
  c.fillRect(x, y, w, h);
}

function shape(c: Brush, ink: Ink, d: string, width = 0) {
  const path = new Path2D(d);
  if (width) {
    c.lineWidth = width;
    c.strokeStyle = ink;
    c.stroke(path);
  } else {
    c.fillStyle = ink;
    c.fill(path);
  }
}

function oval(c: Brush, ink: Ink, x: number, y: number, r: number, h = r) {
  c.beginPath();
  c.ellipse(x, y, r, h, 0, 0, tau);
  c.fillStyle = ink;
  c.fill();
}

function glow(c: Brush, ink: string, x: number, y: number, r: number) {
  const light = c.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, ink + 'bf');
  light.addColorStop(0.41, ink + '51');
  light.addColorStop(1, ink + '00');
  oval(c, light, x, y, r);
}

function letter(c: Brush, x: number, y: number, scale: number, angle = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  rect(c, '#83384d', -16, -11, 32, 22);
  rect(c, '#ffcd84', -14, -9, 28, 18);
  shape(c, '#fdf3cc', 'M-14 -9H14L0 2Z M-14 9L-3 2L0 4L3 2L14 9Z');
  oval(c, '#da4242', 0, 2, 3.1);
  c.restore();
}

// Brass-ribbed airmail dirigible, with a small passenger car below its hull.
function airship(c: Brush) {
  c.save();
  c.translate(416, 86);
  c.rotate(-0.076);
  const burgundy = '#7a3346';
  shape(c, burgundy, 'M-75 6L-111 -26H-92L-45 -4L-89 22H-111L-93 1Z');
  shape(c, amber, 'M-106 -23H-101L-85 -5H-89Z M-106 20H-101L-86 4H-91Z');
  shape(c, burgundy, 'M-62 10L-17 40V20M-35 12V39M22 10L12 41M52 10L23 41', 1.8);
  const hull = 'M-96 1C-33 -44 77 -42 87 -5C95 31 -30 46 -96 1Z';
  shape(c, wash(c, -32, 32, '#ffefb4', '#f6a567', '#9f3d4e', '#592840'), hull);
  shape(c, '#7a3046', hull, 1.5);
  shape(
    c,
    '#8e3049',
    'M-78 -9Q-77 4 -68 15L-59 19Q-76 -1 -69 -14Z M-41 -22Q-51 0 -35 25L-23 27Q-39 2 -31 -25Z M44 -27Q72 -8 49 20L58 18Q79 -3 53 -24Z'
  );
  shape(c, '#fff9d2b8', 'M-81 -5Q-1 -44 60 -19Q-5 -37 -81 -5');
  shape(c, '#efd589a6', 'M-94 1Q-4 -28 87 -5 M-94 1Q-12 13 87 -5 M-91 1Q-13 35 83 1', 1);
  oval(c, burgundy, 11, -2, 19);
  oval(c, '#fad494', 11, -2, 17);
  oval(c, '#bc4954', 11, -2, 15);
  letter(c, 11, -2, 0.68);
  shape(c, '#663044', 'M-46 32H34L25 45L-22 47L-39 41Z M-47 39H-36V42H-47Z');
  for (let i = -33; i < 26; i += 7) rect(c, '#ffd885', i, 34, 4, 5);
  shape(c, '#ffe4ab', 'M-40 41H25', 1);
  oval(c, '#ffe9af', -48, 39, 1, 9);
  c.restore();
}

function skyline(c: Brush) {
  rect(
    c,
    wash(c, 0, 480, '#482b67', '#e46a6d', '#ffb16a', '#ef9276', '#b46782', '#734374', '#40305d'),
    0,
    0,
    1200,
    600
  );
  const sun = 735;
  glow(c, '#ffac46', sun, 146, 338);
  glow(c, '#ffe67f', sun, 146, 136);
  oval(c, '#ffefc452', sun, 146, 63);
  oval(c, wash(c, 86, 206, '#fffed4', '#ffdd88'), sun, 146, 59);
  for (const r of [76, 84]) {
    c.beginPath();
    c.arc(sun, 146, r, 0, tau);
    c.strokeStyle = '#ffedb84a';
    c.lineWidth = 1;
    c.stroke();
  }
  // Painted banks of clouds catch the low light along the edge facing the sun.
  const bank =
    'M-142 4L-90 -2Q-76 -17 -59 -14Q-55 -33 -38 -30C-30 -73 33 -60 28 -30Q43 -33 49 -19Q68 -25 80 -8L132 1L46 5L18 1L-6 6Z';
  for (const [x, y, w, h] of [
    [61, 121, 1.9, 1.34],
    [240, 60, 0.86, 0.45],
    [1057, 91, -1.94, 1.26],
    [948, 134, -1.24, 0.92],
    [1178, 196, -1.6, 1.24],
    [259, 181, 1.95, 1],
    [553, 157, 1.05, 0.42],
    [42, 197, 2, 1.65],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    shape(c, '#ffd38d', bank);
    c.translate(-2, 3);
    shape(c, wash(c, -48, 4, '#e47774', '#ae5375', '#9f426a'), bank);
    shape(c, '#ffd18691', 'M-107 14L-39 10L124 12L33 15L-5 13Z M-66 10L-132 8L-59 7Z');
    c.restore();
  }
  for (let i = 0; i < 39; i++) {
    const x = 14 + ((i * 503) % 1200);
    const y = 60 + ((i * 37) % 149);
    oval(c, '#ffeaad6c', x, y, 8 + ((i * 17) % 60), 0.5 + (i % 5) * 0.2);
  }
  for (const [x, y, s] of [
    [563, 66, 0.9],
    [582, 78, 0.7],
    [602, 52, 1.2],
    [631, 69, 1.35],
    [653, 57, 0.75],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    shape(c, '#754056', 'M-10 -5Q-4 -5 0 -1Q4 -5 12 -7Q4 -3 0 2Q-4 -3 -10 -5');
    c.restore();
  }
  airship(c);
  // Layer the steep, stepped roofs of the sorting towers into the evening haze.
  for (let layer = 0; layer < 3; layer++) {
    const ink = ['#ab536b', '#804267', '#58345a'][layer];
    const spacing = 52 + layer * 17;
    for (let i = 0; i < 27; i++) {
      const x = i * spacing - 15 + 26 * Math.sin(i * 31 + layer);
      const y = 262 + layer * 67 + 43 * Math.sin(i * 17 + layer * 5);
      c.save();
      c.translate(x, y);
      c.scale(0.42 + layer * 0.22, 0.48 + layer * 0.2);
      rect(c, ink, -44, 10, 88, 360);
      shape(c, ink, 'M-57 10L-36 -1L-31 -29H30L34 -7L57 10Z M-39 -27H36V-32H-39Z');
      if (i % 3 === 1) shape(c, ink, 'M-19 -31L-15 -61L-22 -60L-5 -73L0 -112L4 -76L23 -60L17 -60L22 -31Z');
      rect(c, '#ffbb7e66', -42, 12, 3, 320);
      for (let a = -32; a <= 32; a += 16) {
        for (let b = 21; b < 185; b += 25)
          rect(c, Math.sin(i + a * 7 + b) > 0.17 ? '#ffcf76ab' : '#4f255751', a, b, 7, 13);
      }
      c.restore();
    }
    rect(
      c,
      wash(c, 240 + layer * 67, 390 + layer * 52, '#ff856000', '#f1988a91'),
      0,
      240 + layer * 67,
      1200,
      300
    );
  }
  rect(c, wash(c, 175, 508, '#6e255000', '#30184a38', '#201442ae'), 0, 175, 1200, 335);
}

function deck(c: Brush, y: number) {
  c.save();
  c.translate(0, y);
  if (y === LOWER) {
    rect(c, wash(c, 22, 90, '#100f23', '#421e36', '#211629'), 0, 17, 1200, 83);
    for (let i = 0; i < 1200; i += 100) {
      shape(c, trim, `M${i} 90l50 -61 50 61`, 13);
      shape(c, '#98515a', `M${i} 87l50 -61 50 61`, 1.8);
    }
    rect(c, '#47223c', 0, 75, 1200, 7);
  }
  rect(c, trim, 0, 0, 1200, 26);
  rect(c, wash(c, 1, 12, '#ffe194', '#a35846', '#723046'), 0, 1, 1200, 10);
  rect(c, '#fff1bd', 0, 0, 1200, 2.6);
  rect(c, wash(c, 12, 23, '#7b4551', '#38223e', '#1d192e'), 0, 13, 1200, 10);
  for (let x = 0; x < 1200; x += 40) {
    rect(c, '#4c2333', x, 3, 2, 8);
    rect(c, '#ffce97', x + 2, 3, 1, 8);
    oval(c, '#22122c', x + 6, 18, 3);
    oval(c, '#c7895a', x + 6, 17, 1.8);
  }
  for (const x of [WEST, EAST]) {
    const tint = x === EAST ? cyan : amber;
    rect(c, trim, x - RADIUS, 0, RADIUS * 2, 25);
    rect(c, wash(c, 0, 16, tint, '#554458', '#24253d'), x - RADIUS, 1, RADIUS * 2, 16);
    for (let dx = -84; dx < 87; dx += 13) rect(c, tint + '88', x + dx, 13, 3, 6);
    rect(c, '#ffffd7', x - RADIUS, 0, RADIUS * 2, 2);
  }
  c.restore();
}

// The gate frames flank the actual reception ranges. Keep their interiors clear for flight paths.
function gate(c: Brush, x: number) {
  const color = x === EAST ? cyan : amber;
  c.save();
  c.translate(x, UPPER);
  const arch = 'M-87 288V98Q-86 38 0 23Q86 38 87 98V288';
  shape(c, wash(c, 32, 281, '#30213d9c', '#36234670', '#2a1b42c7'), arch);
  shape(c, trim, arch, 14);
  shape(c, '#ad6356', arch, 7);
  shape(c, trim, arch, 4);
  shape(c, color, arch, 1.4);
  for (const side of [1, -1]) {
    c.save();
    c.scale(side, 1);
    shape(c, trim, 'M84 96Q83 42 0 22H121V43L106 55L99 91Z');
    shape(c, '#c47c57', 'M104 26H53L82 45L107 45Z M93 49H99L93 67Z');
    shape(c, '#ffe7af', 'M52 26H104V28H57Z');
    rect(c, trim, 92, 32, 21, 256);
    rect(c, wash(c, 33, 283, '#984856', '#3c2947', '#1a1836'), 95, 36, 12, 252);
    rect(c, '#ee9f68', 93, 37, 2, 251);
    for (const y of [47, 198, 270]) {
      rect(c, trim, 81, y, 36, 14);
      rect(c, '#ab6858', 83, y + 2, 32, 8);
      rect(c, '#ffc882', 83, y + 2, 32, 2);
      oval(c, trim, 99, y + 7, 4);
      oval(c, '#ffe0ac', 99, y + 6, 2);
    }
    oval(c, trim, 99, 84, 12);
    oval(c, color, 99, 84, 6);
    glow(c, color, 99, 84, 23);
    c.restore();
  }
  c.restore();
}

function drawParcel(c: Brush) {
  c.save();
  c.translate(parcel.left, parcel.top);
  c.scale((parcel.right - parcel.left) / 100, (LOWER - parcel.top) / 80);
  rect(c, trim, 0, 0, 100, 80);
  rect(c, wash(c, 1, 79, '#f9c577', '#b3573e', '#763245'), 4, 4, 92, 72);
  for (let x = 7; x < 98; x += 15) {
    rect(c, '#4c2034a1', x, 6, 2, 68);
    rect(c, '#ffe69969', x + 2, 6, 1, 68);
  }
  const braces = 'M4 4L96 76M4 76L96 4';
  shape(c, '#57233b', braces, 12);
  shape(c, '#d88249', braces, 8);
  shape(c, '#ffe08b', braces, 2);
  for (const x of [8, 80]) {
    rect(c, trim, x, 2, 12, 76);
    rect(c, '#ae7461', x + 2, 3, 8, 74);
    for (const y of [10, 70]) oval(c, '#ffe490', x + 5, y, 2);
  }
  rect(c, '#fff1b5', 1, 0, 98, 3);
  letter(c, 50, 41, 1.2, -0.14);
  c.restore();
}

// Cushioned metal buffers keep both passes easy to line up on a small screen.
function buffer(c: Brush, x: number, y: number, side: number) {
  c.save();
  c.translate(x, y);
  c.scale(side, 1);
  if (y === UPPER) {
    rect(c, trim, 58, -99, 3, 76);
    rect(c, '#ffcf84', 58, -95, 1, 68);
    oval(c, trim, 59, -101, 5);
    oval(c, amber, 58, -102, 2.5);
    shape(c, trim, 'M58 -97L16 -84L58 -69Z');
    shape(c, '#b1373e', 'M56 -94L23 -84L56 -72Z');
    shape(c, '#ffcc75', 'M53 -92V-75L50 -76V-91Z');
    oval(c, '#ffef9f', 42, -84, 3.5);
  }
  const brass = wash(c, -55, 0, '#f8b25e', '#914338', '#5c3244');
  rect(c, trim, 17, -40, 48, 34);
  rect(c, brass, 19, -38, 44, 26);
  for (let x = 23; x < 60; x += 9) rect(c, '#431833', x, -36, 4, 25);
  shape(c, trim, 'M0 0V-55H14L22 -49V-12H50V-49H62L80 -8V0Z');
  shape(c, brass, 'M3 -3V-52H12L18 -48V-8H56V-44H60L75 -4Z');
  rect(c, '#ffdd91', 3, -52, 9, 3);
  rect(c, '#a64141', 1, -48, 8, 41);
  for (const y of [-39, -24, -9]) shape(c, '#ffe1a6', `M2 ${y}l8 -6v6l-8 6Z`);
  oval(c, trim, 59, -9, 6);
  oval(c, '#ffd58b', 59, -10, 3);
  c.restore();
}

/** The entire architectural layer is painted once on the scene's static cache. */
export function drawPostSet(c: Brush) {
  c.save();
  c.lineJoin = 'round';
  skyline(c);
  // The shade below the mail sorter absorbs the glowing parcel.
  rect(c, wash(c, 241, 510, '#171735ee', '#39204d9f', '#272048c2'), 408, 244, 394, 266);
  for (const x of [408, 802]) {
    rect(c, '#f787a7a6', x - 1, 249, 2, 260);
    for (let y = 262; y < 510; y += 21) rect(c, '#fec5ce', x - 1, y, 2, 9);
    oval(c, trim, x, 277, 18);
    oval(c, '#ff9e88', x, 277, 10);
    oval(c, trim, x + 3, 274, 9);
    shape(c, '#fc978a', `M${x - 11} 287l22 -20`, 2.7);
  }
  // A stamped pair of wings frames the separate optional star.
  c.save();
  c.translate(600, 292);
  c.globalAlpha = 0.45;
  for (const side of [-1, 1]) {
    c.scale(side, 1);
    shape(c, '#d48b7b', 'M29 -9H93L84 -1H31Z M31 3H75L66 10H30Z M29 14H56L47 20H25Z');
  }
  c.beginPath();
  c.arc(0, 0, 26, 0, tau);
  c.strokeStyle = '#df8f76';
  c.lineWidth = 2;
  c.stroke();
  c.restore();
  gate(c, WEST);
  gate(c, EAST);
  deck(c, UPPER);
  deck(c, LOWER);
  drawParcel(c);
  buffer(c, 154, UPPER, -1);
  for (const y of [UPPER, LOWER]) buffer(c, 1096, y, 1);
  c.restore();
}

function chevron(c: Brush, x: number, y: number, angle: number, color: string) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(-6, -10);
  c.lineTo(3, 0);
  c.lineTo(-6, 10);
  c.lineWidth = 7;
  c.strokeStyle = '#391f46';
  c.stroke();
  c.lineWidth = 3.2;
  c.strokeStyle = color;
  c.stroke();
  c.restore();
}

// The fixed arrows give the two windows opposite directions. The animated ring
// belongs to the receiver and only fills when their feet are inside the window.
function windowLights(c: Brush, x: number, t: number, active: boolean, ready: boolean) {
  const up = x === EAST;
  const tint = up ? cyan : amber;
  const floor = up ? UPPER : LOWER;
  const color = ready ? '#fff797' : tint;
  c.save();
  if (active) {
    for (const y of [UPPER, LOWER]) {
      rect(c, color, x - RADIUS, y + 3, RADIUS * 2, 4);
      rect(c, wash(c, y - 42, y, color + '00', color + '54'), x - RADIUS, y - 42, 2 * RADIUS, 42);
      for (const side of [-1, 1]) {
        const end = x + side * RADIUS;
        rect(c, trim, end - 3, y - 16, 6, 17);
        rect(c, color, end - 1.5, y - 13, 3, 14);
        oval(c, color, end, y - 16, 5);
      }
    }
    const scale = 1 + 0.13 * Math.sin(t * 4);
    const y = floor - 2;
    oval(c, color + '65', x, y, RADIUS * 0.9, 4 * scale);
    if (ready) {
      for (const k of [0, 1]) {
        const p = (t * 1.4 + k * 0.5) % 1;
        c.beginPath();
        c.ellipse(x, y, 55 + 32 * p, 4 + 7 * p, 0, 0, tau);
        c.strokeStyle = '#fff4a2';
        c.lineWidth = 3 * (1 - p);
        c.stroke();
      }
    }
    for (let i = 0; i < 15; i++) {
      const p = (t * 0.38 + i * 0.238) % 1;
      oval(
        c,
        color + '9a',
        x - 78 + ((i * 71) % 157),
        282 + 149 * (up ? 1 - p : p),
        0.8 + Math.sin(Math.PI * p)
      );
    }
  }
  c.globalAlpha = active ? 0.91 : 0.36;
  for (let i = 0; i < 3; i++) {
    const delta = (i - 1) * 17 + Math.sin(t * 3) * 4;
    chevron(c, x + (up ? 46 : -46), 354 + delta, up ? -tau / 4 : tau / 4, color);
  }
  c.restore();
}

function arcGuide(c: Brush, up: boolean, x: number, time: number) {
  c.save();
  c.strokeStyle = up ? '#acffffeb' : '#fff6acdd';
  c.lineWidth = 3;
  c.setLineDash([3, 11]);
  c.lineDashOffset = -time * 40;
  c.beginPath();
  for (let i = 0; i <= 24; i++) {
    const p = flight(up, i / 24, x);
    if (i === 0) c.moveTo(p.x, p.y);
    else c.lineTo(p.x, p.y);
  }
  c.stroke();
  c.restore();
}

// Sample the recorded positions, not wall time. A throw changes curvature as the
// release point changes, and the tail must follow on rewind and during replay.
function comet(c: Brush, game: Theater, tick: number, practice: boolean) {
  const point = game.history[tick].pass!;
  const ink = practice ? cyan : amber;
  c.save();
  const length = Math.round((point.phase === 'up' ? UP_TICKS : DOWN_TICKS) / 3);
  for (let i = 0; i < length && i < tick; i++) {
    const p = game.history[tick - i].pass!;
    const q = game.history[tick - i - 1].pass!;
    if (p.phase !== point.phase || p.phase !== q.phase || (practice && (!q.preview || p.toss))) break;
    const k = 1 - i / length;
    c.globalAlpha = k * k;
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.lineTo(q.x, q.y);
    for (const [width, tint] of [
      [31, ink + '47'],
      [17, ink],
      [8, '#ffffec'],
    ] as const) {
      c.lineWidth = width * k;
      c.strokeStyle = tint;
      c.stroke();
    }
    for (const side of [1, -1]) {
      const dx = side * (10 + 22 * (1 - k)) * Math.sin((tick - i) * 12);
      oval(c, ink, p.x + dx, p.y + Math.sin(i * 17) * 5, 2 * k + 1);
    }
  }
  c.restore();
}

// A successful catch is decided at the hatch, not the hand. Draw the last
// few pixels into the glove from the true arrival point, even on rewind.
function ballPoint(game: Theater, tick: number) {
  const p = game.history[tick].pass!;
  if (p.phase === 'carried' || p.phase === 'caught' || p.phase === 'held') {
    for (let i = tick; i > Math.max(0, tick - 6); i--) {
      const from = game.history[i - 1].pass!;
      if (from.phase === p.phase) continue;
      const k = (1 - (tick - i + 1) / 7) ** 2;
      return { x: p.x + (from.x - p.x) * k, y: p.y + (from.y - p.y) * k - 24 * k * (1 - k) };
    }
  }
  return p;
}

function orb(c: Brush, x: number, y: number, t: number, practice: boolean) {
  const tint = practice ? cyan : '#ffab23';
  c.save();
  c.translate(x, y);
  glow(c, tint, 0, 0, 56 + 4 * Math.sin(5 * t));
  if (practice) c.globalAlpha = 0.72;
  oval(c, '#50244f', 0, 0, 15);
  oval(c, tint, 0, 0, 13);
  oval(c, '#fffec0', 0, -1, 11);
  oval(c, '#ffffff', -2, -3, 7);
  c.rotate(t * 1.8);
  for (const angle of [0, Math.PI]) {
    c.rotate(angle);
    c.beginPath();
    c.arc(0, 0, 19, -0.86, 0.83);
    c.strokeStyle = practice ? '#cefaff' : '#fff38b';
    c.lineWidth = 2;
    c.stroke();
    oval(c, '#fffdd4', 13, 14, 2.5);
  }
  c.restore();
}

// One short-lived, reversible flash at a real release, catch, or failed pass.
function flare(c: Brush, x: number, y: number, p: number, tint: string, miss: boolean) {
  c.save();
  c.translate(x, y);
  c.globalAlpha = (1 - p) ** 1.5;
  glow(c, tint, 0, 0, 88);
  c.beginPath();
  c.arc(0, 0, 17 + 47 * p, 0, tau);
  c.strokeStyle = tint;
  c.lineWidth = 4;
  c.stroke();
  for (let i = 0; i < 17; i++) {
    const d = 21 + p * (26 + ((i * 27) % 48));
    c.rotate(tau / 17);
    oval(c, i % 3 === 0 ? '#fffde1' : tint, d, 0, 3 + (i % 5), 2);
  }
  if (miss) {
    c.beginPath();
    c.moveTo(-10, -10);
    c.lineTo(10, 10);
    c.moveTo(-10, 10);
    c.lineTo(10, -10);
    c.lineWidth = 6;
    c.strokeStyle = '#fffce3';
    c.stroke();
  }
  c.restore();
}

// A mechanical watch above the hatch doubles as a hold indicator in rehearsal
// and a countdown during playback. All times come from simulation ticks.
function watch(c: Brush, x: number, y: number, portion: number, done = false) {
  c.save();
  c.translate(x, y);
  const tint = done ? '#fff290' : portion < 0.24 ? '#ff946b' : cyan;
  rect(c, trim, -6, -29, 12, 8);
  rect(c, amber, -4, -27, 8, 4);
  oval(c, trim, 0, 0, 24);
  oval(c, '#ffce87', 0, 0, 22);
  oval(c, '#29203d', 0, 0, 20);
  c.beginPath();
  c.arc(0, 0, 16, -tau / 4, tau * (portion - 0.25));
  c.lineWidth = 4;
  c.strokeStyle = tint;
  c.stroke();
  if (done) shape(c, tint, 'M-8 0L-2 6L8 -6', 3.5);
  else {
    c.rotate(tau * portion);
    rect(c, '#fff8dc', -1.4, -11, 2.8, 12);
    oval(c, '#fff8dc', 0, 0, 3);
  }
  c.restore();
}

function showTiming(c: Brush, game: Theater, tick: number) {
  const p = game.history[tick].pass!;
  if (p.phase === 'practice' && p.stay > 0) {
    watch(c, EAST, UPPER - 100, Math.min(1, p.stay / dwell), p.stay >= dwell);
  } else if (p.phase === 'held' || p.phase === 'waiting') {
    // Only count time for which a ball launched NOW can still reach the echo.
    const take = game.takes[0];
    let left = 0;
    while (left < dwell && take?.[tick + UP_TICKS + left]?.pass?.stay) left++;
    if (left) watch(c, EAST, UPPER - 100, left / dwell);
  } else if (p.phase === 'carried' || p.phase === 'down') {
    const take = game.takes[0];
    if (!take) return;
    for (let i = Math.max(0, tick - DOWN_TICKS); i < Math.min(take.length, tick + dwell - DOWN_TICKS); i++) {
      const f = take[i];
      if (f.pass?.toss && atWindow(f.actor, WEST)) {
        watch(c, WEST, UPPER - 100, (i + DOWN_TICKS - tick) / dwell);
        break;
      }
    }
  }
}

export function drawPostAction(c: Brush, game: Theater, tick: number, t: number, reduced: boolean) {
  const { actor, pass } = game.history[tick];
  if (!pass) return;
  const { phase, ready, rehearsed } = pass;
  const ghost = game.ghosts(tick)[0];
  const practice = phase === 'practice';
  const atWest = atWindow(actor, WEST);
  const atEast = atWindow(actor, EAST);
  const targetEast = practice
    ? !ready || (atEast && pass.stay < dwell)
    : phase === 'waiting' || phase === 'held' || phase === 'up';
  const targetWest = practice
    ? !targetEast && !rehearsed
    : phase === 'up' || phase === 'carried' || phase === 'down';
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (!reduced) {
    for (let i = 0; i < 4; i++) {
      const px = ((i * 337 + t * (11 + i * 5)) % 1320) - 48;
      const py = 35 + 34 * (i % 3) + 9 * Math.sin(i * 5 + t);
      c.globalAlpha = 0.7;
      letter(c, px, py, 0.45 + i * 0.076, 0.32 * Math.sin(t * 1.5 + i));
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 24; i++) {
      const px = 415 + ((i * 61) % 373);
      const py = 260 + ((53 * i + 29 * t) % 230);
      rect(c, '#ec8ab066', px, py, 2, 4 + (i % 5));
    }
  }
  windowLights(
    c,
    EAST,
    t,
    targetEast,
    practice ? pass.stay >= dwell : Boolean(ghost && atWindow(ghost, EAST))
  );
  windowLights(c, WEST, t, targetWest, atWest);
  showTiming(c, game, tick);
  if (phase === 'held' && atEast) arcGuide(c, true, actor.x, t);
  if (practice && targetWest && atWest && !pass.preview) arcGuide(c, false, actor.x, t);

  // Keep a small navigation cue ahead of the runner when the other window
  // is off screen in portrait orientation.
  const target = targetWest ? WEST : targetEast ? EAST : undefined;
  const dir = target !== undefined && Math.abs(actor.x - target) > RADIUS ? Math.sign(target - actor.x) : 0;
  if (dir && actor.grounded) {
    const distance = dir > 0 ? parcel.left - actor.x : actor.x - parcel.right;
    const jump = actor.y === LOWER && distance >= 0 && distance <= 98;
    const pulse = 4 * Math.sin(t * 4);
    const color = target === EAST ? cyan : amber;
    for (const i of [0, 13]) {
      if (jump) chevron(c, actor.x + dir * 28, actor.y - 83 - pulse - i, -tau / 4, color);
      else
        chevron(
          c,
          actor.x + dir * (75 + pulse + i),
          actor.y - (practice ? 56 : 95),
          dir > 0 ? 0 : Math.PI,
          color
        );
    }
  }
  const ball = phase !== 'lost' && (!practice || pass.preview > 0);
  if (practice) {
    c.save();
    c.globalAlpha = 0.62;
    orb(c, EAST, LOWER - 34 + 2 * Math.sin(t * 3), t, false);
    c.restore();
  }
  if (ball) {
    if (!reduced && (practice || phase === 'up' || phase === 'down')) comet(c, game, tick, practice);
    const { x, y } = reduced ? pass : ballPoint(game, tick);
    orb(c, x, y, t, practice);
  }
  if (!reduced)
    for (let i = tick; i > Math.max(0, tick - 23); i--) {
      const p = game.history[i].pass!;
      const before = game.history[i - 1].pass!;
      const age = (tick - i) / 23;
      if (
        p.phase !== before.phase ||
        (p.toss && p.preview > 0) ||
        (before.preview === 1 && p.preview === 0)
      ) {
        const missed = p.phase === 'lost';
        const hit = ballPoint(game, i);
        flare(
          c,
          hit.x,
          hit.y,
          age,
          missed ? '#ff6472' : p.phase === 'carried' || p.phase === 'practice' ? cyan : amber,
          missed
        );
      }
    }
  c.restore();
}
