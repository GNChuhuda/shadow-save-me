import { glow, line, oval, spark, track, type C } from './art';
import { arcWidth as halfWidth, type Ward } from './deception';
import type { Arena } from './scenery';

const { cos, sin, PI } = Math;
const ink = '#261735';
const silk = '#fff9e9';
const gold = '#ffe38e';
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const paths = new Map<string, Path2D>();

// Store only static local geometry. Each lamp fragment and each ear or tail
// pivots independently around its attachment point.
function shape(c: C, d: string, fill: string, edge = '', width = 1.5) {
  let p = paths.get(d);
  if (!p) {
    p = new Path2D(d);
    paths.set(d, p);
  }
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke(p);
  }
}

function project(c: C, a: Arena, angle: number) {
  const [x, y] = track(a, angle, 1.075);
  const top = sin(angle) < 0;
  const z = top ? Math.min(a.z, a.h / 375) : a.z;
  c.translate(x, y);
  c.scale(z, z);
  // Cantilever the lower two lamps outside the running track.
  return top ? 0 : Math.sign(cos(angle)) * clamp((Math.min(x, a.w - x) / z - 21) / 20) * 20;
}

function eaves(c: C) {
  shape(c, 'M-18-33Q-11-30-4-39L0-44L4-39Q11-30 18-33L13-28H-13Z', '#8d2440', ink, 2);
  shape(c, 'M-18-33Q-11-30-4-39L0-44L4-39Q11-30 18-33', '', gold, 1.6);
  shape(c, 'M-9-33L0-41L9-33H4L0-37L-4-33Z', '#f57a36');
  line(c, [-12, -29], [12, -29], '#ffb451', 2.2);
  spark(c, [0, -44], 4.3, gold);
}

function brazier(c: C, offset: number, live: boolean, t: number) {
  oval(c, [0, 1], 18, 5, '#1513329e');
  shape(
    c,
    'M-14 1L-11-5L-6-6V-9H6V-6L11-5L14 1L0 4Z',
    live ? '#733146' : '#211d39',
    live ? '#ffd784' : '#827697'
  );
  shape(c, 'M-11-5L0-2L11-5L0 1Z', live ? '#ffa74f' : '#494061');
  if (!live) {
    shape(c, 'M-5-7L-7-16L-3-13L-1-18L2-12L6-14L5-7Z', '#30213e', '#b1848e');
    shape(c, 'M-5-10L-2-11L1-8H4L1-6Z', '#914650');
    shape(c, 'M13-4L19-8L24-4L19-2ZM-20 3L-11 2L-16 6Z', '#62334a', '#ac7882', 1);
    return;
  }
  c.save();
  line(c, [0, -7], [offset, -14], ink, 8);
  line(c, [0, -7], [offset, -14], '#c24b2d', 5);
  line(c, [0, -9], [offset, -16], '#ffcf68', 1.4);
  c.translate(offset, 0);
  glow(c, [0, -21], 48 + 3 * sin(t * 5), '#ff9024a9');
  shape(c, 'M-11-29H11L9-11H-9Z', '#ec4b23', ink, 2.5);
  shape(c, 'M-8-29H8L7-13H-7Z', '#ffbd41', '#ffed89', 1.5);
  for (const side of [-1, 1]) {
    line(c, [side * 5, -28], [side * 4, -13], '#e0772a', 1);
    const x = side * 13;
    line(c, [x, -29], [x, -20], '#ffce70', 1.1);
    spark(c, [x, -18 + 0.75 * sin(t * 3)], 3, '#ff7754');
  }
  glow(c, [0, -21], 19, '#ffed6a');
  spark(c, [0, -21], 8 + sin(t * 7), '#fffedf');
  line(c, [-11, -12], [11, -12], ink, 3.5);
  line(c, [-10, -12], [10, -12], '#ffca60', 1.6);
  eaves(c);
  c.restore();
}

function arc(c: C, a: Arena, angle: number, power: number) {
  c.save();
  c.beginPath();
  c.ellipse(a.x, a.y, a.rx, a.ry, 0, angle - halfWidth, angle + halfWidth);
  c.strokeStyle = '#171534';
  c.lineWidth = 9 * a.z;
  c.stroke();
  c.globalAlpha = power;
  c.strokeStyle = '#ff8a32';
  c.lineWidth = 6 * a.z;
  c.stroke();
  c.strokeStyle = '#fff5b4';
  c.lineWidth = 2 * a.z;
  c.stroke();
  for (const dir of [-1, 1]) {
    const tip = track(a, angle + dir * halfWidth);
    spark(c, tip, 8 * a.z, ink);
    spark(c, tip, 6 * a.z, gold);
  }
  c.restore();
}

// A light projects along the tiled plane. Its fan collapses back towards
// the stand after impact, and the moonlit tiles underneath stay visible.
function beam(c: C, a: Arena, lamp: Ward, energy: number, t: number) {
  c.save();
  c.translate(a.x, a.y);
  c.scale(a.rx, a.ry);
  c.rotate(lamp.angle);
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, 1.155, -PI / 3, PI / 3);
  c.closePath();
  const shade = c.createLinearGradient(0, 0, 1.12, 0);
  shade.addColorStop(0, '#10103540');
  shade.addColorStop(1, '#090b21bd');
  c.globalAlpha = 1 - energy;
  c.fillStyle = shade;
  c.fill();
  if (energy > 0) {
    c.clip();
    c.globalAlpha = energy * (0.91 + 0.06 * sin(t * 4.7) + 0.03 * cos(t * 8));
    c.translate(1.035, 0);
    c.scale(0.3 + energy * 0.7, 0.67);
    const light = c.createRadialGradient(0, 0, 0, 0, 0, 1.1);
    light.addColorStop(0, '#fff3a8b5');
    light.addColorStop(0.2, '#ff9f4b9a');
    light.addColorStop(0.6, '#ff625443');
    light.addColorStop(1, '#fc717d00');
    c.fillStyle = light;
    c.fillRect(-1.1, -1.1, 1.25, 2.2);
    shape(c, 'M0-.09L-.8-.35L-.92-.07L0 .035Z', '#fff2b112');
    shape(c, 'M0 0L-.79 .1L-.7 .28L0 .055Z', '#fff2b119');
  }
  c.restore();
}

export function wardLighting(c: C, a: Arena, lamps: readonly Ward[], t: number, reduced: boolean): void {
  c.save();
  c.lineCap = c.lineJoin = 'round';
  const sky = c.createLinearGradient(0, 0, 0, a.h * 0.46);
  sky.addColorStop(0, '#56144355');
  sky.addColorStop(0.64, '#8d285053');
  sky.addColorStop(1, '#1c093a3a');
  c.fillStyle = sky;
  c.fillRect(0, 0, a.w, a.h);
  for (const lamp of lamps) {
    const elapsed = lamp.broken;
    const power = elapsed === null ? 1 : reduced ? 0 : clamp(1 - elapsed / 0.48);
    const phase = reduced ? 0 : t + lamp.angle;
    beam(c, a, lamp, power, phase);
    arc(c, a, lamp.angle, power);
    c.save();
    const offset = project(c, a, lamp.angle);
    brazier(c, offset, elapsed === null, phase);
    c.restore();
  }
  c.restore();
}

export function wardDebris(c: C, a: Arena, lamps: readonly Ward[], t: number, reduced: boolean): void {
  if (reduced) return;
  for (const lamp of lamps) {
    const age = lamp.broken;
    if (age === null || age >= 1.45) continue;
    c.save();
    c.lineJoin = c.lineCap = 'round';
    const off = project(c, a, lamp.angle);
    const dir = off < 0 ? -1 : 1;
    c.translate(off, 0);
    if (age < 0.65) {
      c.save();
      c.globalAlpha = clamp(1 - age / 0.65);
      c.translate(dir * 30 * age, 205 * age * age - 59 * age - 33);
      c.rotate(dir * age * 5.2);
      c.translate(0, 33);
      eaves(c);
      c.restore();
      const width = 10 + age * 87;
      c.globalAlpha = 1 - age / 0.65;
      oval(c, [0, -2], width, (width * a.ry) / a.rx, '', gold, 2.7);
      glow(c, [0, -18], 54, '#ffe87ebd');
    }
    for (let i = 0; i < 23; i++) {
      const debris = i % 3 === 0;
      const u = clamp(age / (0.62 + ((i * 7) % 19) * 0.043));
      const angle = i * 2.4;
      const vx = 25 + ((i * 11) % 27);
      const x = vx * u * cos(angle);
      const y = -20 - (40 + 41 * sin(angle)) * u + (debris ? 115 * u * u : -7 * u);
      if (u === 1 || y > 10) continue;
      c.save();
      c.globalAlpha = 1 - u * u;
      c.translate(x, y);
      c.rotate(angle + t * (debris ? 8 : 2));
      if (debris) shape(c, 'M-4-1L1-6L4 2L-2 4Z', i % 2 ? '#e1512f' : '#852d40', gold, 0.9);
      else spark(c, [0, 0], (1 - u) * 5.5, i % 2 ? gold : '#fff6d2');
      c.restore();
    }
    c.restore();
  }
}

type Posture = 'stalk' | 'feint' | 'aim' | 'dash' | 'rest' | 'stun';

export function whiteFox(c: C, t: number, pose: Posture, shielded: boolean): void {
  const fake = pose === 'feint';
  const poised = pose === 'aim' || pose === 'dash';
  const spent = pose === 'rest' || pose === 'stun';
  const accent = fake ? '#b858ff' : poised ? '#ff3337' : '#fa7149';
  c.save();
  c.lineCap = c.lineJoin = 'round';
  oval(c, [0, 0], 23, 6, '#150e319c');
  glow(c, [0, -19], 39, posedGlow(pose));
  c.save();
  if (poised) c.transform(1.08, 0, -0.19, pose === 'dash' ? 0.62 : 0.77, 0, 0);
  else c.scale(1, spent ? 0.83 : (fake ? 1.13 : 1) + 0.025 * sin(t * 4));

  // On a feint the tails fan upright. A committed strike smooths them
  // back to a single streamlined silhouette, including in reduced motion.
  for (const n of [-1, 1, 0]) {
    c.save();
    c.translate(-8, -6);
    const idle = -0.06 + 0.32 * n + 0.13 * sin(3 * t + n);
    const bluff = 0.12 + 0.35 * n + 0.17 * sin(6 * t + n);
    c.rotate(poised ? -0.53 + n * 0.095 : spent ? -0.49 + n * 0.12 : fake ? bluff : idle);
    c.scale((n === 0 ? 1 : 0.91) * (fake ? 1.18 : 1), (n === 0 ? 1 : 0.88) * (fake ? 1.22 : 1));
    shape(c, 'M5 4Q-16 7-23-8Q-26-15-36-21Q-18-26-12-14L-10-16Q-8-6 5-4Z', n ? '#c4c8fe' : silk, ink, 2);
    shape(c, 'M-34-21Q-26-17-22-9L-21-14L-14-11L-17-16L-13-15Q-20-24-34-21', n ? '#9599ef' : accent);
    shape(c, 'M-26-16Q-19-5-9-4Q-18-2-26-16', '#b4b6ed');
    c.restore();
  }
  shape(c, 'M-14 2L-10-19H10L16 1H7L1-8L-6 2Z', '#b3b7e9', ink, 2);
  shape(c, 'M-8-12L1-3L10-13ZM-13 1H-7L-10-5ZM9 0H14L10-6Z', silk);
  line(c, [-9, -10], [6, -8], '#db364c', 3);
  spark(c, [1, -6], 4, gold);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(2 + side * 10, -24);
    c.scale(side, 1);
    c.rotate(poised ? 1.04 : fake ? -0.29 : spent ? 0.57 : 0.1);
    shape(c, 'M-6-1Q-4-11 7-19L6 3Z', silk, ink, 1.9);
    shape(c, 'M-2-3L5-15L3-3Z', fake ? '#b155ec' : '#e96063');
    c.restore();
  }
  shape(
    c,
    'M-14-19L-17-25L-10-24Q3-35 15-24L19-26L17-19L22-15L15-14L17-12L4-6L-13-12L-10-14L-18-14Z',
    silk,
    '#766799',
    1.4
  );
  shape(c, 'M-15-15L-8-16L4-8L15-15L8-11L4-6L-13-12L-8-14Z', '#c4c9ec');
  shape(c, 'M-14-23L-6-25L-1-20L-6-23ZM8-21L12-25L17-24L12-23Z', '#ed5b48');
  shape(c, 'M-13-17L-6-14L-12-14ZM12-14L18-18L17-15Z', '#de4a49');
  spark(c, [3, -25], 4, accent);
  if (spent) {
    shape(c, 'M-9-19L-4-17L0-19M7-19L11-17L15-20', '', ink, 1.8);
  } else {
    shape(c, 'M-11-22L1-19L-6-16ZM7-19L17-23L13-17Z', ink, ink, 1.4);
    for (const x of [-5, 12]) {
      if (poised || fake) glow(c, [x, -19], 8, accent + 'd9');
      line(c, [x - 1.6, -19.5], [x + 1.7, -19.5], fake ? '#7e20d9' : '#da1634', 2.4);
      oval(c, [x, -19.5], 0.8, 1.5, '#fff8df');
    }
  }
  shape(c, 'M1-12H8L5-9Z', ink);
  c.restore();
  if (shielded) {
    shape(c, 'M-30-36L0-50L30-36V-15Q28 4 0 13Q-28 4-30-15Z', '#ffd57a0d', '#ffd675', 1.8);
    shape(c, 'M-23-5Q-17 4 0 9Q17 4 23-5', '', '#ff9e47', 1.6);
    spark(c, [0, -49], 5 + sin(4 * t), '#fff5bb');
  }
  if (fake || poised) {
    const h = fake ? -48 : -17;
    for (const side of [-1, 1]) {
      const x = side * 28;
      if (fake) {
        glow(c, [x, h], 15, '#b740ffce');
        spark(c, [x, h + 3 * sin(t * 7)], 6, '#ffcbff');
      } else {
        line(c, [side * 13, h + 3], [x + 3, h], '#d31f41', 3.4);
        line(c, [side * 13, h + 3], [x + 3, h], '#ffac79', 1.3);
      }
    }
  }
  c.restore();
}

function posedGlow(pose: Posture) {
  if (pose === 'aim' || pose === 'dash') return '#ff365cbd';
  if (pose === 'feint') return '#b757ffdc';
  return '#bfbfff88';
}
