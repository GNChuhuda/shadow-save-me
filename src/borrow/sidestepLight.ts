import { glow, line, map, oval, spark, type C } from './art';
import { clamp, dist, ease, mix, type Duel } from './engine';
import type { Point } from './levels';
import type { Arena } from './scenery';
import type { Weave } from './weave';

const ink = '#1b1638';

// A split, vanishing mask at takeoff. Never leave a second full animal
// standing in the net after the real one has escaped.
function fragments(c: C, from: Point, z: number, k: number, tone: string) {
  c.save();
  c.translate(...from);
  c.scale(z, z);
  c.globalAlpha = 0.78 * (1 - k);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.translate(2 + 15 * ease(k), -11 - 12 * Math.sin(k * Math.PI));
    c.rotate(0.85 * k);
    c.beginPath();
    c.moveTo(0, -7);
    c.lineTo(10, -13);
    c.lineTo(9, 0);
    c.lineTo(1, 7);
    c.lineTo(4, -1);
    c.lineTo(0, -3);
    c.closePath();
    c.fillStyle = tone + '80';
    c.fill();
    c.strokeStyle = tone;
    c.lineWidth = 1.6;
    c.stroke();
    spark(c, [13 + 9 * k, 3 + 7 * k], 4, '#fff1fb');
    c.restore();
  }
  c.restore();
}

function slipstream(c: C, from: Point, to: Point, z: number, k: number, tone: string) {
  // Sample the same eased leap as the body, stopping at its heels.
  const at = (u: number): Point => {
    const [x, y] = mix(from, to, ease(u));
    return [x, y - (4 + 20 * Math.sin(Math.PI * u)) * z];
  };
  const end = k - 0.06;
  if (end <= 0) return;
  let p = at(end);
  for (let i = 0; i < 8; i++) {
    const u = Math.max(0, end - (i + 1) * 0.065);
    const q = at(u);
    const width = (8 - i) * z;
    line(c, p, q, tone + '55', width);
    line(c, p, q, '#fff4f8a3', width * 0.27);
    if (!u) break;
    p = q;
  }
}

export function sidestepLight(c: C, a: Arena, s: Duel, w: Weave, t: number, reduced: boolean) {
  if (!w.dodges.size) return;
  const z = a.z;
  let marked: Point | undefined;
  for (const h of s.foes) {
    const jump = w.dodges.get(h);
    if (!h.hp || !jump) continue;
    const { age, duration } = jump;
    const k = clamp(age / duration);
    const landed = age - duration;
    const from = map(a, jump.from);
    const to = map(a, jump.to);
    const tone = h.kind === 'wolf' ? '#e9baff' : '#ffa6a3';
    const near = marked && dist(marked, to) < 14 * z;
    const fade = 1 - clamp(landed / 0.42);
    if (fade <= 0) continue;
    c.save();
    if (!reduced && landed < 0) {
      fragments(c, from, z, k, tone);
      slipstream(c, from, to, z, k, tone);
    }
    // Two wolves can converge. Keep their arrows, but share the impact ring.
    if (!near) {
      marked = to;
      c.globalAlpha = fade;
      const r = z * (12 + (reduced ? 0 : 8 * ease(clamp(landed / 0.24))));
      if (!reduced) glow(c, to, r * 1.6, tone + '75');
      oval(c, to, r, r * 0.43, '', ink, 4 * z);
      oval(c, to, r, r * 0.43, '', tone, 2 * z);
    }
    // Read the direction from the projected endpoints, even on narrow screens.
    const len = dist(from, to);
    if (len > 12 * z) {
      c.globalAlpha = fade;
      c.translate(...to);
      c.rotate(Math.atan2(to[1] - from[1], to[0] - from[0]));
      const scale = Math.min(z, len / 40);
      c.scale(scale, scale);
      const tip = (near ? -22 : -13) + (reduced ? 0 : 1.7 * Math.sin(14 * t));
      c.beginPath();
      c.moveTo(tip - 10, -8);
      c.lineTo(tip, 0);
      c.lineTo(tip - 10, 8);
      c.moveTo(tip, 0);
      c.lineTo(tip - 19, 0);
      c.strokeStyle = ink;
      c.lineWidth = 7;
      c.stroke();
      c.strokeStyle = tone;
      c.lineWidth = 3.5;
      c.stroke();
    }
    c.restore();
  }
}
