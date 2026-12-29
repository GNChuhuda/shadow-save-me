import type { Arena } from './scenery';
import { trickReach } from './deception';
import { aimTime, clamp, lamp, reach, tau, type Duel, type Hunter } from './engine';
import type { Point } from './levels';

export type C = CanvasRenderingContext2D;
export const mint = '#7cffe2',
  gold = '#ffda87';
export const map = (a: Arena, [x, y]: Point): Point => [a.x + x * a.rx, a.y + y * a.ry];
export const track = (a: Arena, n: number, r = 1): Point => [
  a.x + Math.cos(n) * r * a.rx,
  a.y + Math.sin(n) * r * a.ry,
];
export function glow(c: C, [x, y]: Point, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function oval(c: C, p: Point, x: number, y: number, fill: string, edge = '', w = 1) {
  c.beginPath();
  c.ellipse(...p, x, y, 0, 0, tau);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = w;
    c.stroke();
  }
}
export function line(c: C, p: Point, q: Point, color: string, width: number) {
  c.beginPath();
  c.moveTo(...p);
  c.lineTo(...q);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
export function spark(c: C, [x, y]: Point, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r * 0.55, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r * 0.55, y);
  c.fill();
}

function arc(c: C, a: Arena, u: number, v: number, r: number, ink: string, weight: number) {
  c.beginPath();
  c.ellipse(a.x, a.y, r * a.rx, r * a.ry, 0, u, v);
  c.lineWidth = weight;
  c.strokeStyle = ink;
  c.stroke();
}

export function lightZone(c: C, a: Arena, s: Duel, t: number) {
  const light = s.level.light;
  if (!light) return;
  const k = lamp(s),
    lo = k - light.width,
    hi = k + light.width,
    z = a.z;
  c.save();
  const m = track(a, k, 1.085),
    p: Point = [m[0], m[1] - 18 * z + 2 * z * Math.sin(t * 3)];
  c.beginPath();
  c.ellipse(a.x, a.y, a.rx * 1.14, a.ry * 1.14, 0, lo, hi);
  c.ellipse(a.x, a.y, a.rx * 0.67, a.ry * 0.67, 0, hi, lo, true);
  c.closePath();
  const g = c.createLinearGradient(...m, ...track(a, k, 0.67));
  g.addColorStop(0, '#58f6d978');
  g.addColorStop(1, '#65efdf00');
  c.fillStyle = g;
  c.fill();
  arc(c, a, lo, hi, 1, '#052d49', 10 * z);
  arc(c, a, lo, hi, 1, '#31d6c9', 7 * z);
  arc(c, a, lo, hi, 1, '#cefff3', 2 * z);
  for (const j of [lo, hi]) spark(c, track(a, j), 7 * z, mint);
  for (let i = 0; i < 7; i++) {
    const [x, y] = track(a, lo + (light.width * i) / 3);
    const u = (t * 0.61 + i * 0.69) % 1;
    c.globalAlpha = 1 - u;
    spark(c, [x, y - 30 * u * z], 3 * z, '#edfff4');
  }
  c.globalAlpha = 1;
  glow(c, p, 43 * z, '#5ffde6ad');
  c.translate(...p);
  c.scale(z, z);
  line(c, [0, 8], [0, 15], gold, 2);
  oval(c, [0, 0], 8, 10, '#63ffe4', '#143955', 2);
  oval(c, [0, 0], 4, 9, '#efffea');
  for (const j of [-9, 9]) line(c, [-5, j], [5, j], '#413054', 3.5);
  spark(c, [0, -13], 3, gold);
  c.restore();
}

export function telegraph(c: C, a: Arena, h: Hunter, t: number, feint = false, trick = false) {
  if (!h.hp || !(h.phase === 'aim' || h.phase === 'dash')) return;
  const wolf = h.kind === 'wolf' || feint,
    ink = wolf ? '#d990ff' : '#ff7057',
    bright = wolf ? '#f6d9ff' : '#ffe4ac';
  const end = map(a, h.lock),
    p = map(a, h.p);
  const z = a.z,
    k = h.phase === 'aim' ? 1 - clamp(h.timer / (feint ? 1.07 : aimTime)) : 1;
  c.save();
  line(c, p, end, '#211e498a', 16 * z);
  line(c, p, end, ink + '83', 13 * z);
  c.setLineDash([7 * z, 6 * z]);
  c.lineDashOffset = -t * 24;
  line(c, p, end, bright, 2 * z);
  c.setLineDash([]);
  const x = (trick ? trickReach : reach) * a.rx,
    y = (trick ? trickReach : reach) * a.ry;
  if (feint) c.setLineDash([6 * z, 7 * z]);
  // Attack range is circular on the roof, exactly like the impact test.
  oval(c, end, x, y, ink + '46', ink, 2 * z);
  const r = z * (18 + 10 * (1 - k));
  oval(c, end, r, r, '', '#252044', 3.8 * z);
  oval(c, end, r, r, '', ink, 2 * z);
  c.beginPath();
  c.arc(...end, r + z * 2, -Math.PI / 2, tau * k - Math.PI / 2);
  c.strokeStyle = bright;
  c.lineWidth = 3 * z;
  c.stroke();
  c.translate(...end);
  if (wolf) c.rotate(Math.PI / 4);
  for (let i = 0; i < 4; i++) {
    line(c, [r - 5 * z, 0], [r + 6 * z, 0], bright, 2.3 * z);
    c.rotate(Math.PI / 2);
  }
  c.restore();
}

// Shadows stretch away from the moving lamp. Without it the sinking sun
// casts them toward the near edge of the stage.
export function cast(c: C, a: Arena, s: Duel, p: Point, size: number, t: number) {
  const source: Point = s.level.light
    ? track(a, lamp(s), 1.1)
    : [a.x + a.rx * 0.26 * Math.sin(0.24 * t), a.h * 0.13];
  const x = p[0] - source[0],
    y = p[1] - source[1];
  const length = size * a.z * (1.3 - 0.6 * clamp(Math.hypot(x, y) / (2 * a.rx)));
  c.save();
  c.translate(...p);
  c.rotate(Math.atan2(y, x));
  const fade = c.createLinearGradient(0, 0, length, 0);
  fade.addColorStop(0, '#100e32a0');
  fade.addColorStop(1, '#23144414');
  c.scale(length / 40, a.z);
  c.fillStyle = fade;
  c.beginPath();
  c.moveTo(-3, -7);
  c.lineTo(28, -12);
  c.lineTo(39, -15);
  c.lineTo(35, -4);
  c.lineTo(34, 4);
  c.lineTo(39, 15);
  c.lineTo(25, 11);
  c.lineTo(-3, 7);
  c.closePath();
  c.fill();
  c.restore();
}

export function bursts(c: C, a: Arena, s: Duel, reduced: boolean) {
  for (const b of s.bursts) {
    const k = clamp(b.t / 0.68);
    if (k >= 1) continue;
    const good = b.effect === 'hit',
      hurt = b.effect === 'hurt' || b.effect === 'steal';
    const color = hurt ? '#ff785d' : good || b.effect === 'shine' ? mint : gold;
    const strength = good ? 1.32 : hurt ? 1 : 0.5;
    const z = a.z * strength;
    c.save();
    c.translate(...map(a, b.at));
    c.globalAlpha = 1 - k;
    const r = (11 + Math.sqrt(k) * 52) * z;
    oval(c, [0, 0], r, (r * a.ry) / a.rx, '', color, 2.8 * z);
    if (!reduced) {
      glow(c, [0, -10 * z], r * 1.5, color + '94');
      for (let i = 1; i <= (good ? 21 : 10); i++) {
        const n = i * 2.4;
        const d = r * (0.4 + ((i * 17) % 11) * 0.13);
        c.save();
        c.translate(d * Math.sin(n), d * Math.cos(n) * 0.74 - 16 * z);
        c.rotate(-n);
        spark(c, [0, 0], (1 - k * 0.8) * (4 + (i % 5)) * z, i % 2 ? color : '#fff7ce');
        c.restore();
      }
      if (good) {
        c.translate(0, -11 * z);
        c.rotate(-0.58);
        for (let i = 0; i < 2; i++) {
          c.rotate(i * 1.5);
          c.save();
          c.scale(0.21, 1);
          spark(c, [0, 0], (1 - k) * 33 * z, '#fff9d9');
          c.restore();
          line(c, [0, -r], [0, r], '#fffeec', 1.35 * z);
        }
      }
    }
    c.restore();
  }
}
