import { glow, line, map, oval, spark, type C } from './art';
import { clamp, tau } from './engine';
import type { Point } from './levels';
import type { Arena } from './scenery';

export type Beacon = { p: Point; out: number | null };

const { sin, cos } = Math;
const paths = new Map<string, Path2D>();
const ink = '#22162f';
const gilt = '#ffe39a';
const cold = '#9698bb';

function shape(c: C, d: string, fill: string, edge = '', width = 1.5) {
  let path = paths.get(d);
  if (!path) {
    path = new Path2D(d);
    paths.set(d, path);
  }
  c.fillStyle = fill;
  c.fill(path);
  if (!edge) return;
  c.strokeStyle = edge;
  c.lineWidth = width;
  c.stroke(path);
}

const power = (l: Beacon, reduced: boolean) =>
  l.out === null ? 1 : reduced ? 0 : clamp(1 - l.out / 0.55) ** 2;
const flicker = (t: number) => 0.92 + 0.05 * sin(5 * t) + 0.03 * sin(11 * t);
const scale = (a: Arena) => Math.min(a.z, a.h / 350);

function pedestal(c: C, live: boolean, t: number) {
  oval(c, [1, 1], 16, 5.5, '#0e0a2994');
  shape(c, 'M-13 0L-10-5L-5-7V-11H5V-7L10-5L13 0L0 4Z', live ? '#77324a' : '#28253f', ink, 2);
  shape(c, 'M-12-1L-9-5L0-3L9-5L12-1L0 2Z', live ? '#c86a31' : '#575374');
  shape(c, 'M-11-12H11L7-7L0-5L-7-7Z', live ? '#813343' : '#36314e', ink);
  line(c, [-10, -12], [10, -12], live ? gilt : cold, 2);
  spark(c, [0, -7], 3, live ? gilt : cold);
  if (!live) {
    shape(c, 'M-9-13L-11-22L-6-18L-4-20L-1-13L3-16L4-14L8-19L8-13Z', '#3b344f', cold, 1.2);
    shape(c, 'M8 1L13-6L20-3L17 0ZM-15 0L-11 4L-19 5Z', '#4f3647', '#b58e87', 1);
    line(c, [-4, -14], [0, -13], '#ff8054', 1.5);
    return;
  }

  glow(c, [0, -19], 40 * flicker(t), '#ff8c29be');
  shape(c, 'M-10-26H10L8-13H-8Z', '#ff6b24', ink, 2);
  shape(c, 'M-6-25H6L5-13H-5Z', '#ffcc47', gilt, 1);
  glow(c, [0, -19], 14, '#fff784');
  spark(c, [sin(t * 5), -19], 6 + sin(7 * t), '#ffffed');
  // Brass horns and upturned eaves silhouette the lantern against its own glow.
  shape(c, 'M-15-29Q-8-26 0-36Q8-26 15-29L10-24H-10Z', '#70243d', ink, 2);
  shape(c, 'M-8-27L0-34L8-27L0-30Z', '#ffab47');
  for (const side of [-1, 1]) {
    line(c, [side * 14, -29], [side * 10, -25], gilt, 1.4);
    line(c, [side * 12, -26], [side * 12, -19], '#ffb641', 1);
    spark(c, [side * 12, -18], 2.3, gilt);
  }
  spark(c, [0, -36], 3.8, gilt);
}

// Work in the plane of the tiles. The pool contracts before the surrounding
// tiles turn cold, so the change in light still reads behind a passing hunter.
function pool(c: C, a: Arena, l: Beacon, energy: number, t: number) {
  c.save();
  c.translate(...map(a, l.p));
  c.scale(a.rx, a.ry);
  if (energy < 1) {
    c.globalAlpha = 1 - energy;
    glow(c, [0, 0], 0.59, '#080e35ca');
  }
  if (energy > 0) {
    c.globalAlpha = energy * flicker(t);
    const r = 0.54 * (0.26 + 0.74 * energy);
    c.scale(r, r);
    glow(c, [0, 0], 1, '#ff7c2c99');
    glow(c, [0, 0], 0.5, '#ffdb699b');
    c.rotate(0.04 * sin(2 * t));
    for (let i = 0; i < 6; i++) {
      shape(c, 'M0 0L.69-.11L.8 .1Z', '#fff0ae14');
      c.rotate(tau / 6);
    }
  }
  c.restore();
}

export function beaconLight(c: C, a: Arena, lights: Beacon[], t: number, reduced: boolean): void {
  if (!lights.length) return;
  c.save();
  const dim = 1 - lights.reduce((n, l) => n + power(l, reduced), 0) / lights.length;
  c.fillStyle = '#0a1135';
  c.globalAlpha = 0.09 + dim * 0.36;
  c.fillRect(0, 0, a.w, a.h);
  c.globalAlpha = 1;
  c.save();
  c.beginPath();
  c.ellipse(a.x, a.y, a.rx * 1.13, a.ry * 1.13, 0, 0, tau);
  c.clip();
  for (const l of lights) pool(c, a, l, power(l, reduced), reduced ? 0 : t + l.p[0]);
  c.restore();
  for (const l of lights) {
    c.save();
    c.translate(...map(a, l.p));
    c.scale(scale(a), scale(a));
    pedestal(c, l.out === null, reduced ? 0 : t + l.p[0]);
    c.restore();
  }
  c.restore();
}

export function beaconShadow(c: C, a: Arena, lights: Beacon[], p: Point, size: number, t: number): void {
  c.save();
  c.translate(...map(a, p));
  oval(c, [0, 1], size * a.z * 0.47, size * a.z * 0.15, '#100d3077');
  for (const l of lights) {
    const energy = power(l, t === 0);
    if (!energy) continue;
    const phase = t + l.p[0];
    const dx = p[0] - l.p[0] - (sin(phase * 5) * a.z) / a.rx;
    const dy = p[1] - l.p[1];
    const distance = Math.hypot(dx, dy);
    const length = size * a.z * (0.45 + clamp(distance)) * energy;
    c.save();
    c.scale(1, a.ry / a.rx);
    c.rotate(Math.atan2(dy, dx));
    c.globalAlpha = (energy * flicker(phase) * clamp(distance * 5)) / (1 + 3 * distance ** 2);
    const fade = c.createLinearGradient(0, 0, length, 0);
    fade.addColorStop(0, '#0a0729eb');
    fade.addColorStop(1, '#190e3800');
    c.fillStyle = fade;
    c.beginPath();
    c.ellipse(length * 0.45, 0, length * 0.58, size * a.z * 0.35, 0, 0, tau);
    c.fill();
    c.restore();
  }
  c.restore();
}

export function beaconAsh(c: C, a: Arena, lights: Beacon[], t: number, reduced: boolean): void {
  if (reduced) return;
  for (const l of lights) {
    if (l.out === null || l.out >= 1.65) continue;
    const age = l.out;
    c.save();
    c.translate(...map(a, l.p));
    c.scale(scale(a), scale(a));
    const wave = 1 - clamp(1 - age / 0.55) ** 2;
    c.globalAlpha = 1 - wave;
    glow(c, [0, -19], 46, '#fff2b9fb');
    oval(c, [0, -3], 12 + 52 * wave, 5 + 20 * wave, '', '#ffdd8e', 2);
    c.globalAlpha = clamp(1 - age);
    glow(c, [0, -14], 18, '#ff682db8');
    for (let i = 0; i < 17; i++) {
      const u = age / (0.55 + (i % 6) * 0.22);
      if (u >= 1) continue;
      const n = i * 2.4 + l.p[0] * tau;
      c.globalAlpha = 1 - u * u;
      c.save();
      if (i % 3 === 0) {
        c.translate(cos(n) * 42 * u, -20 - (16 + 42 * sin(n)) * u + 64 * u ** 2);
        c.rotate(n + 7 * u);
        shape(c, 'M-3-2L4-4L1 3Z', '#a33336', gilt, 1);
      } else {
        c.translate(cos(n) * 28 * u + 4 * u * sin(t * 6 + i), -15 - (34 + 22 * sin(n)) * u);
        spark(c, [0, 0], 3.1 - u * 2, u > 0.58 ? '#b4a9bf' : '#ffda77');
      }
      c.restore();
    }
    c.restore();
  }
}
