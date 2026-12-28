import type { Theater } from './engine';
import { boxTop, DELAY } from './storm';

type Brush = CanvasRenderingContext2D;
type Ink = string | CanvasGradient;
const tau = 2 * Math.PI;
const ink = '#10162f';

function fade(c: Brush, y: number, h: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function rect(c: Brush, x: number, y: number, w: number, h: number, color: Ink) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

function oval(c: Brush, x: number, y: number, r: number, color: Ink, h = r) {
  c.beginPath();
  c.ellipse(x, y, r, h, 0, 0, tau);
  c.fillStyle = color;
  c.fill();
}

function glow(c: Brush, x: number, y: number, radius: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  rect(c, x - radius, y - radius, radius * 2, radius * 2, g);
}

// Repeated panes, shards and crate fittings use the same few silhouettes.
const outlines = new Map<string, Path2D>();
function shape(c: Brush, data: string, color: Ink, width = 0) {
  let path = outlines.get(data);
  if (!path) {
    path = new Path2D(data);
    outlines.set(data, path);
  }
  if (width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(path);
  } else {
    c.fillStyle = color;
    c.fill(path);
  }
}

// The brass observatory stands across the valley, backlit by the break in the storm.
function belfry(c: Brush) {
  c.save();
  c.translate(223, 154);
  const slate = '#243660',
    rim = '#8dcced';
  rect(c, -67, -64, 134, 360, fade(c, -85, 285, '#21355c', '#23345f', '#41638b'));
  rect(c, 47, -61, 18, 260, '#18264f');
  shape(c, 'M-76 -60L-38 -103L-24 -107L0 -187L23 -107L37 -103L76 -60Z', '#1e3058');
  shape(c, 'M0 -184L23 -107L37 -103L76 -60H29L14 -102Z', '#5777a0');
  shape(c, 'M-36 -106H35M-54 -80H53M-77 -60H77M-77 65H77M-74 74H74', '#17234f', 7);
  shape(c, 'M-35 -106H35M-77 -62H77M-77 63H77M-74 72H74', '#7093c7', 2);
  for (let x = -48; x <= 48; x += 24) {
    rect(c, x - 5, -74, 10, 10, '#142446');
    rect(c, x - 2, -72, 4, 7, '#f7bb7a');
    c.save();
    c.translate(x, 84);
    shape(c, 'M-9 104V19Q-9 5 0 0Q9 5 9 19V104Z', '#172552');
    shape(c, 'M-5 90V18L0 7L5 18V90Z', fade(c, 7, 64, '#ffa76c', '#c89284', '#294270'));
    rect(c, -1, 7, 2, 76, slate);
    for (let y = 23; y < 82; y += 12) rect(c, -5, y, 10, 2, slate);
    c.restore();
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.translate(67, 0);
    rect(c, -8, -47, 16, 292, slate);
    rect(c, 1, -47, 6, 226, '#516fa0');
    rect(c, 7, -47, 2, 226, rim);
    shape(c, 'M-12 -44L0 -102L12 -44Z M-10 -45H10V-39H-10Z', '#1d3058');
    shape(c, 'M0 -102L12 -44H4Z', '#688abc');
    oval(c, 0, -97, 3, '#81abc8');
    for (let y = -42; y <= 180; y += 36) {
      rect(c, -11, y, 22, 6, '#192751');
      rect(c, -11, y, 22, 1.5, rim);
    }
    c.restore();
  }
  for (const [r, color] of [
    [64, '#131e44'],
    [61, '#6283ab'],
    [58, slate],
    [54, '#ffc387'],
    [52, '#473652'],
  ] as const)
    oval(c, 0, 0, r, color);
  oval(c, 0, 0, 48, fade(c, -50, 100, '#fff7d8', '#feb56e', '#b26661'));
  for (let i = 0; i < 60; i++) {
    c.rotate(tau / 60);
    if (i % 5 === 0) {
      oval(c, 0, -57, 1.9, '#ffdb97');
      shape(c, 'M-3 -47L0 -34L3 -47Z', '#592d3d');
    } else rect(c, -0.8, -48, 1.6, 5, '#633b54');
  }
  shape(c, 'M-26 -19L-1 -5L32 -30L5 1L12 9L-1 6L-7 9L-4 3Z', ink);
  oval(c, 0, 0, 6, ink);
  oval(c, 0, 0, 3, '#fff4c0');
  glow(c, 0, 0, 110, '#ffad563b');
  c.restore();
}

function deck(c: Brush, x: number, y: number, width: number) {
  c.save();
  c.translate(x, y);
  rect(c, 0, 0, width, 36, ink);
  rect(c, 0, 2, width, 10, fade(c, 2, 10, '#9ce3f8', '#365b89'));
  rect(c, 0, 0, width, 2.5, '#d9ffff');
  rect(c, 0, 16, width, 12, fade(c, 16, 12, '#637296', '#262341'));
  rect(c, 0, 31, width, 2, '#4f6690');
  const n = Math.round(width / 43);
  for (let i = 0; i < n; i++) {
    const dx = (i * width) / n;
    rect(c, dx, 1, 1.7, 11, ink);
    rect(c, dx + 2, 1, 1, 10, '#d4e6ff72');
    rect(c, dx, 14, 5, 16, ink);
    oval(c, dx + 13, 22, 3.3, ink);
    oval(c, dx + 13, 21, 2, '#c48f78');
    rect(c, dx + 21, 18, 15, 3, '#090f2c');
  }
  for (const sign of [-1, 1]) {
    c.save();
    if (sign < 0) c.translate(width, 0);
    c.scale(sign, 1);
    shape(c, 'M0 0H42L33 13H14V34L0 44Z', '#f5ae67');
    shape(c, 'M1 3H35L30 10H10V32L1 39Z', '#985053');
    rect(c, 0, 0, 40, 2.5, '#ffe9b6');
    oval(c, 6, 7, 3, ink);
    oval(c, 6, 6, 1.8, '#ffe4a1');
    c.restore();
  }
  c.restore();
}

/** Painted once at the scene's backing resolution. */
export function drawStormSet(c: Brush) {
  let seed = 129;
  const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  c.save();
  rect(c, 0, 0, 1200, 600, fade(c, 0, 550, '#151a46', '#5279b3', '#98d4f1', '#5f8abe', '#192c55'));
  glow(c, 415, 126, 299, '#94ebffcd');
  // Inverted scallops along the cloud shelf catch the blue light from below.
  for (let j = 0; j < 3; j++) {
    const bottom = 134 - j * 53;
    c.beginPath();
    c.moveTo(-75, -80);
    for (let x = -75; x < 1310; ) {
      const y = bottom + 23 * Math.cos(x / 126) + 13 * Math.cos(x / 52 + j);
      const w = 63 + 85 * roll(),
        h = 19 + 29 * roll();
      c.quadraticCurveTo(x + 4, y + h * 0.8, x + w * 0.25, y + h * 0.5);
      c.bezierCurveTo(x + w * 0.32, y + h, x + w * 0.72, y + h, x + w * 0.75, y + h * 0.3);
      c.quadraticCurveTo(x + w * 0.93, y + h * 0.52, x + w, y);
      x += w;
    }
    c.lineTo(1330, -80);
    c.closePath();
    c.strokeStyle = '#adefff59';
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = fade(c, bottom - 88, 148, '#131744', '#2c3b74', ['#77a9d8', '#4d679e', '#2d4382'][j]);
    c.fill();
  }
  for (let i = 0; i < 40; i++) {
    const x = roll() * 1200,
      y = 9 + roll() * 149;
    shape(c, `M${x} ${y}l103 -8 -78 9 -136 10Z`, '#b2ecff1d');
  }
  glow(c, 470, 121, 208, '#94dcff60');
  shape(
    c,
    'M500 79L555 49L543 46L627 34L609 29L679 15L654 8L747 -13M555 49L608 46L615 52L686 43M627 34L634 11L649 -4',
    '#81c9f58a',
    1.35
  );
  // Hillside chapels and crowded blue rooftops recede into the mist.
  for (let row = 0; row < 3; row++) {
    const wall = ['#5079a5', '#3b5384', '#26345f'][row];
    if (row === 2) belfry(c);
    for (let x = -24; x < 1210; ) {
      const w = 17 + roll() * (22 + row * 17);
      const y = 249 + row * 93 - 49 * roll() + 38 * Math.sin(x / 71 + row) + Math.abs(x - 460) * 0.07;
      const high = roll() < 0.26;
      const apex = y - w * (high ? 1.9 : 0.55);
      rect(c, x, y, w, 600 - y, wall);
      rect(c, x + 0.7 * w, y, w * 0.3, 600 - y, '#0a255a4d');
      shape(c, `M${x - 3} ${y}L${x + w / 2} ${apex}L${x + w + 3} ${y}Z`, wall);
      shape(c, `M${x - 3} ${y}L${x + w / 2} ${apex}L${x + w / 3} ${y}Z`, '#a4dfff33');
      if (high) {
        rect(c, x + w / 2, apex - 14, 1.5, 17, wall);
        rect(c, x - 2, y + 9, w + 4, 3, wall);
        oval(c, x + w / 2, apex - 12, 1.8, '#ffdd9e');
      }
      for (let i = 0; i < 30; i++) {
        if (roll() < 0.52) continue;
        rect(c, x + w * (0.11 + (i % 4) * 0.21), y + 7 + 12 * (i >> 2), 2.2, 5, '#ffdc9edb');
      }
      x += w;
    }
    const mist = 245 + row * 105;
    rect(c, 0, mist - 85, 1200, 300, fade(c, mist - 85, 161, '#96d4ff00', '#6fa2c888'));
  }
  rect(c, 0, 324, 1200, 276, fade(c, 324, 226, '#20306200', '#171d47cb'));
  // The exposed steel beams leave a clear route through the lower corridor.
  rect(c, 1010, 148, 190, 196, fade(c, 148, 174, '#191738', '#354c78', ink));
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(1042 + 63 * i, 182);
    const window = 'M-21 166V46Q-21 17 0 9Q21 17 21 46V166Z';
    shape(c, window, '#688cb2', 11);
    shape(c, window, ink, 8);
    shape(c, window, fade(c, 7, 141, '#ffb371', '#775783', '#274470'));
    shape(c, 'M-7 13V160M7 13V160M-21 41H21M-21 71H21M-21 101H21M-21 131H21', ink, 3);
    c.restore();
  }
  deck(c, 1010, 148, 190);
  deck(c, 0, 335, 300);
  deck(c, 600, 335, 600);
  rect(c, 0, 532, 1200, 68, ink);
  deck(c, 0, 532, 1200);
  for (let i = 0; i < 20; i++) {
    const x = i * 60;
    shape(c, `M${x} 570l30 32 30 -32`, '#33405e', 7);
    rect(c, x - 5, 570, 10, 32, '#33405e');
    oval(c, x, 578, 2, '#db9662');
  }
  // The skyline has been baked into the scene. Only keep paths drawn during play.
  outlines.clear();
  c.restore();
}

// Time for breakage and falling comes from recorded frames, including during rewind.
function glass(c: Brush, age: number, reduced: boolean) {
  if (age >= 0) {
    if (reduced || age >= 60) return;
    c.save();
    c.globalAlpha = Math.min(1, (60 - age) / 22);
    for (let i = 0; i < 44; i++) {
      const col = i % 11;
      const x = 314 + col * 27,
        y = 341 + (i % 4) * 5;
      const dx = (col - 5) * 0.22 + Math.sin(i * 31) * 1.12;
      const dy = -3.6 + ((i * 23) % 19) * 0.34;
      c.save();
      c.translate(x + dx * age, y + dy * age + 0.128 * age * age);
      c.rotate(i + 0.18 * Math.sin(i * 13) * age);
      c.scale(0.55 + ((i * 23) % 7) * 0.12, 0.87 + Math.sin(i * 3.2) * 0.35);
      shape(c, 'M-13 -8L15 -4L9 3L-2 10Z', i % 3 ? '#81eaffcb' : '#d2faff');
      shape(c, 'M-13 -8L9 3L-2 10Z', '#288bd0db');
      shape(c, 'M-13 -8L15 -4L9 3', '#e0ffff', 1.7);
      c.restore();
    }
    c.restore();
    return;
  }
  rect(c, 300, 335, 300, 27, fade(c, 335, 27, '#deffff', '#58d6feba', '#1b6bbaae', '#7bf4ff'));
  for (let i = 0; i < 6; i++) {
    c.save();
    c.translate(300 + i * 50, 335);
    shape(c, 'M0 23V0H31Z M26 24L43 10L50 24Z', '#f9ffff65');
    shape(c, 'M10 25L38 2H43L16 25Z M19 25L46 1H48L22 25Z', '#edffffa2');
    shape(c, 'M0 0V26M18 0L23 8L17 12L32 21M17 12L10 14', '#19507f8a', 1.5);
    shape(c, 'M1 0V26M24 8L18 12L33 21M18 12L11 14', '#b2ffffd9', 1.2);
    c.restore();
  }
  rect(c, 300, 335, 300, 3, '#f0ffff');
  rect(c, 300, 361, 300, 1.5, '#d4faff');
}

function freight(c: Brush, age: number, t: number, reduced: boolean) {
  const y = boxTop(age);
  c.save();
  c.translate(890, 0);
  if (age < 0) {
    // Match both ends of the conductor with the same amber chevrons.
    rect(c, -72, 335, 144, 13, '#683233');
    rect(c, -72, 335, 144, 3, '#ffe176');
    for (const side of [1, -1]) {
      c.save();
      c.scale(side, 1);
      for (let i = 0; i < 4; i++) {
        c.translate(16, 0);
        shape(c, 'M5 338L-2 348H-10L-3 338Z', '#ffb550');
      }
      c.translate(8, 0);
      rect(c, -1.5, 307, 3, 30, fade(c, 307, 30, '#ffb85100', '#ffea8f'));
      c.restore();
    }
    c.setLineDash([5, 9]);
    shape(c, 'M0 178V332', '#ffde86a6', 2.5);
    c.setLineDash([]);
    glow(c, 0, 337, 60, '#ffc14e73');
    oval(c, 0, 334, 18 + 4 * Math.sin(t * 4), '#fff2aeaf', 3.2);
  }
  // The upper, severed end kicks back toward the winch. The loose hook drops with its load.
  const recoil = age < 0 || reduced ? 0 : Math.min(1, age / 21);
  c.save();
  c.rotate(Math.sin(recoil * tau) * 0.9);
  const end = age < 0 ? 56 : 38 - 18 * recoil;
  rect(c, -5, 0, 10, end, ink);
  rect(c, -2.5, 0, 5, end, '#cb875e');
  for (let yy = 3; yy < end; yy += 8) {
    c.fillStyle = '#ffeea6';
    c.fillRect(-3, yy, 6, 3);
  }
  if (age >= 0) {
    c.translate(0, end);
    shape(c, 'M-2 0L-7 9M0 0L0 7M2 0L6 10', '#ffc267', 2);
  }
  c.restore();
  c.translate(0, y);
  if (age < 32) {
    shape(c, 'M-46 0L0 -25L46 0', ink, 7);
    shape(c, 'M-46 0L0 -25L46 0', '#f1a96b', 3);
    oval(c, 0, -25, 11, ink);
    oval(c, 0, -25, 8, '#f6b969');
    oval(c, 0, -25, 4, ink);
  }
  rect(c, -64, 0, 128, 94, ink);
  rect(c, -60, 4, 120, 85, fade(c, 4, 85, '#f4b45f', '#aa4e3b', '#602d3d'));
  for (let x = -43; x < 55; x += 16) {
    rect(c, x, 5, 2, 82, '#4625429c');
    rect(c, x + 2, 5, 1.5, 81, '#ffefa17a');
  }
  shape(c, 'M-57 7L57 86M-57 86L57 7', ink, 13);
  shape(c, 'M-57 7L57 86M-57 86L57 7', '#795660', 8);
  shape(c, 'M-57 3L57 82M-57 82L57 3', '#ffd881', 2);
  for (const sign of [-1, 1]) {
    rect(c, sign * 51 - 6, 5, 12, 83, ink);
    rect(c, sign * 51 - 4, 5, 8, 83, '#755a61');
    for (const yy of [11, 82]) {
      oval(c, sign * 51, yy, 4, ink);
      oval(c, sign * 51, yy - 0.6, 2.5, '#ffcb78');
    }
  }
  rect(c, -63, 0, 126, 4, '#fff2b1');
  rect(c, -58, 87, 116, 3, '#d47f55');
  c.translate(0, 47);
  c.rotate(tau / 8);
  rect(c, -21, -21, 42, 42, '#ffcb64');
  rect(c, -18, -18, 36, 36, ink);
  c.rotate(-tau / 8);
  if (age < 0) {
    shape(c, 'M2 -17L-12 3H-2L-7 18L13 -4H3L11 -17Z', '#ffda67');
    glow(c, 0, 0, 35, '#ffdc5d68');
  } else shape(c, 'M-10 9L0 0L10 9M-10 -1L0 -10L10 -1', '#fff6bf', 3);
  if (age >= 0 && age < 32 && !reduced) {
    for (let i = 0; i < 8; i++)
      rect(c, -53 + 14 * i, -48, 2, -Math.min(age, 17 + ((i * 5) % 16)), '#ffdd9960');
  }
  c.restore();
}

function crystal(c: Brush, x: number, y: number, t: number, held: boolean) {
  c.save();
  c.translate(x, y + 4 * Math.sin(t * 3));
  if (held) c.scale(0.67, 0.67);
  glow(c, 0, 0, 61, '#ff9d3ed4');
  glow(c, 0, 0, 35, '#fff69a');
  shape(c, 'M0 -23L16 0L0 23L-16 0Z', '#823921', 4);
  shape(c, 'M0 -23L16 0L0 23L-16 0Z', '#ffc133');
  shape(c, 'M0 -22L0 22L-14 0Z', '#fff8b1');
  shape(c, 'M-14 0H14L0 22Z', '#f38123');
  shape(c, 'M0 -13L8 0L0 13L-8 0Z', '#ffffff');
  c.rotate(t * 0.66);
  for (let i = 0; i < 4; i++) {
    c.rotate(tau / 4);
    shape(c, 'M-13 -26Q0 -32 12 -26', '#fff0a3', 1.8);
    oval(c, 0, -29, 2.5, '#fffbe9');
  }
  c.restore();
}

function warning(c: Brush, x: number, left: number, practice: boolean) {
  const pct = Math.min(1, left / DELAY);
  const accent = practice ? '#89ffff' : '#ff835a';
  c.save();
  c.translate(x, 335);
  rect(c, -48, -330, 96, 330, fade(c, -330, 330, accent + '00', accent + '0d', accent + '51'));
  c.setLineDash([9, 11]);
  c.lineDashOffset = left;
  shape(c, 'M-48 0V-239M48 0V-239', accent, 2);
  c.setLineDash([]);
  oval(c, 0, -1, 48, accent + '57', 10);
  // The ring shrinks to the physical danger radius at the exact strike tick.
  c.save();
  c.scale(1, 0.24);
  c.strokeStyle = accent;
  c.lineWidth = 6;
  c.beginPath();
  c.arc(0, 0, 48 + pct * 42, 0, tau);
  c.stroke();
  c.restore();
  rect(c, -48, -1, 96, 3, '#fff5da');
  c.translate(0, -97);
  oval(c, 0, 0, 20, '#10162fef');
  c.strokeStyle = accent;
  c.lineWidth = 4;
  c.beginPath();
  c.arc(0, 0, 17, -tau / 4, tau * (pct - 0.25));
  c.stroke();
  shape(c, 'M1 -11L-8 2H-2L-4 11L8 -2H2L6 -11Z', '#fffbdc');
  c.restore();
}

// Pseudo-random displacements are tied to the strike, so rewinding never re-rolls a bolt.
function lightning(c: Brush, x: number, age: number, practice: boolean, reduced: boolean, rope: boolean) {
  c.save();
  c.translate(x, 0);
  c.lineJoin = 'round';
  c.globalAlpha = (1 - age / 19) * (practice || reduced ? 0.65 : 1);
  const bolt = new Path2D(),
    branches = new Path2D();
  const pulse = practice ? '#69f1ff' : '#947bff';
  let seed = Math.round(x * 917) + (reduced ? 0 : Math.min(2, Math.floor(age / 4)));
  const noise = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296 - 0.5;
  bolt.moveTo(0, 335);
  for (let i = 1; i <= 24; i++) {
    const dx = noise() * (21 + i * 3) + (51 * Math.sin(i * 0.39) * i) / 22;
    const y = 335 - i * 15 + noise() * 12;
    bolt.lineTo(dx, y);
    if (i % 4 !== 2) continue;
    const sign = noise() > 0 ? -1 : 1;
    branches.moveTo(dx, y);
    for (let j = 1; j <= 7; j++)
      branches.lineTo(dx + sign * (j * 12 + noise() * 29), y + j * 11 + noise() * 33);
  }
  function trace(path: Path2D, width: number, color: string) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke(path);
  }
  if (!reduced) {
    trace(bolt, 38, pulse + '40');
    trace(branches, 7, pulse + '67');
    trace(branches, 1.6, '#c7f7ff');
    glow(c, 0, 319, 144, '#a9d4ffb3');
    glow(c, 0, 320, 55, '#e2fbff');
  }
  if (practice) c.setLineDash([12, 6]);
  trace(bolt, reduced ? 4 : 13, pulse);
  trace(bolt, reduced ? 2 : 5, '#f5ffff');
  c.setLineDash([]);
  if (!reduced) {
    for (const y of rope ? [49, 335] : [335]) {
      if (y < 335) glow(c, 0, y, 70, '#ffdf89');
      for (let i = 0; i < 26; i++) {
        const xx = noise() * 12 * (age + 1);
        const yy = y + (noise() - 0.48) * 7 * (age + 1) + 0.12 * age ** 2;
        oval(c, xx, yy, 1.4 + (i % 3), i % 2 ? '#efffff' : '#ffdc77');
      }
    }
  }
  c.restore();
}

function arrow(c: Brush, x: number, y: number, direction: number, t: number) {
  c.save();
  c.translate(x, y);
  c.rotate(direction);
  c.translate(4 * Math.sin(4 * t), 0);
  c.lineCap = c.lineJoin = 'round';
  const mark = 'M-15 -10L-5 0L-15 10M0 -10L10 0L0 10';
  shape(c, mark, '#081534b0', 9);
  shape(c, mark, '#91fff2', 4);
  c.restore();
}

function rain(c: Brush, t: number) {
  for (let i = 0; i < 2; i++) {
    c.strokeStyle = i ? '#b7e8ff4d' : '#d1faff52';
    c.lineWidth = i ? 1.45 : 0.8;
    c.beginPath();
    for (let j = 0; j < (i ? 53 : 123); j++) {
      const y = ((t * (325 + 255 * i + (j % 3) * 22) + j * 119) % 626) - 26;
      const x = (j * 317 + (j % 4) * 71 - 0.28 * y + 1200) % 1200;
      const length = 7 + i * 11 + (j % 6);
      c.moveTo(x, y);
      c.lineTo(x - 0.28 * length, y + length);
    }
    c.stroke();
  }
}

export function drawStormAction(c: Brush, game: Theater, tick: number, t: number, reduced: boolean) {
  const { actor, storm } = game.history[tick];
  if (!storm) return;
  c.save();
  if (!reduced) rain(c, t);
  glass(c, storm.glassAge, reduced);
  freight(c, storm.boxAge, t, reduced);
  // Use the actual landing frame so the sparks rewind with the box.
  if (!reduced && storm.boxAge === 32) {
    for (let k = 0; k <= 16 && k < tick; k++) {
      if (game.history[tick - k - 1].storm?.boxAge !== 31) continue;
      c.save();
      c.globalAlpha = 1 - k / 17;
      for (let i = -8; i <= 8; i++) {
        const x = 890 + Math.sign(i) * (59 + k * Math.abs(i) * 0.49);
        const y = 333 - (1 + ((i * 11) % 7) ** 2 * 0.1) * k + 0.21 * k * k;
        oval(c, x, y, 2.3, '#ffeeaf');
      }
      c.restore();
      break;
    }
  }
  if (storm.core) {
    crystal(c, Math.min(1179, Math.max(21, actor.x - 33 * actor.facing)), actor.y - 38, t, true);
    // In portrait the runner cannot see the lower exit and both ends of the bridge together.
    if (actor.y <= 335 && actor.x > 790) arrow(c, 717, 290, Math.PI, t);
    if (storm.glassAge >= 0) {
      if (actor.y < 400) arrow(c, 450, 396, Math.PI / 2, t);
      if (actor.x < 947 && Math.abs(actor.x - 656) > 56) arrow(c, 656, 464, 0, t);
    }
  } else crystal(c, 1110, 108, t, false);
  if (storm.warning) warning(c, storm.warning.x, storm.warning.left, storm.practice);
  for (let i = tick; i >= 0 && i > tick - 19; i--) {
    const strike = game.history[i].storm?.strike;
    if (strike) lightning(c, strike.x, tick - i, storm.practice, reduced, strike.target === 'rope');
  }
  if (storm.hit) {
    glow(c, actor.x, actor.y - 29, 58, '#ff704d87');
    oval(c, actor.x, actor.y, 31, '#ff915780', 6);
  }
  c.restore();
}
