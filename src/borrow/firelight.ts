import { glow, gold, line, map, mint, oval, spark, type C } from './art';
import { altarRadius, collectible, den, denRadius, fireRadius, home, type Contest } from './contest';
import { avatar, clamp, ease, flyTime, mix, type Duel } from './engine';
import type { Point } from './levels';
import type { Arena } from './scenery';

const violet = '#d9a7ff';
let ember: Path2D, core: Path2D, roof: Path2D;

function flame(c: C, p: Point, size: number, t: number) {
  ember ??= new Path2D('M0 2Q-15 1-10-16L-6-10Q0-16-2-27Q8-21 6-11L11-16Q14 1 0 2Z');
  core ??= new Path2D('M0 1Q-8-1-6-9L-3-6Q1-9 2-16Q10-4 0 1Z');
  c.save();
  c.translate(...p);
  c.scale(size, size);
  glow(c, [0, -10], 34 + Math.sin(6 * t) * 3, '#ffb038c2');
  for (let j = 0; j < 4; j++) {
    const u = (t * 0.83 + j / 4) % 1;
    spark(c, [10 * Math.sin(2.5 * j + u * 2), -12 - 24 * u], 2.7 * (1 - u), '#fff892');
  }
  c.transform(1, 0, Math.sin(t * 6) * 0.13, 1 + 0.07 * Math.sin(t * 9), 0, 0);
  c.strokeStyle = '#71303f';
  c.lineWidth = 4;
  c.stroke(ember);
  c.strokeStyle = '#fff5bc';
  c.lineWidth = 2;
  c.stroke(ember);
  c.fillStyle = '#ff6321';
  c.fill(ember);
  c.fillStyle = '#ffdc39';
  c.fill(core);
  spark(c, [0, -4], 5, '#fffbe2');
  c.restore();
}

// Three little glass lanterns count deliveries. The inlaid ring marks the
// actual hand-off range, including on the foreshortened side of the roof.
function altar(c: C, a: Arena, r: Contest, ours: boolean, t: number) {
  roof ??= new Path2D('M-24-29Q-12-28 0-37Q12-28 24-29L19-24H-19Z');
  const p = map(a, ours ? home : den);
  const ink = ours ? mint : violet;
  const active = ours ? r.carrying : r.stolen;
  const n = ours ? r.player : r.wolf;
  const radius = ours ? altarRadius : denRadius;
  const z = a.z;
  c.save();
  oval(c, p, radius * a.rx, radius * a.ry, ink + (active ? '56' : '1f'), ink, z * (active ? 3 : 1.3));
  c.translate(...p);
  c.scale(z, z);
  if (active) {
    glow(c, [0, -12], 49 + Math.sin(t * 6) * 5, ink + 'a8');
    c.save();
    c.translate(0, -49 - Math.sin(t * 5) * 2);
    for (const i of [-1, 1]) {
      line(c, [i * 6, -4], [0, 2], '#201936', 6);
      line(c, [i * 6, -4], [0, 2], ink, 3);
    }
    c.restore();
  }
  oval(c, [0, 3], 26, 9, '#1a193f', ink, 1.7);
  oval(c, [0, 0], 24, 6, ours ? '#216677' : '#673d8a', ink, 1.7);
  for (const dx of [-17, 17]) {
    line(c, [dx, -1], [dx, -25], '#281939', 6);
    line(c, [dx - 1, -1], [dx - 1, -25], ink, 1.7);
  }
  c.fillStyle = '#2b2044';
  c.fill(roof);
  c.strokeStyle = ink;
  c.lineWidth = 1.6;
  c.stroke(roof);
  spark(c, [0, -36], 4, ink);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 10;
    const lit = i < n;
    if (lit) glow(c, [x, -16], 16, '#ff9d22cc');
    line(c, [x, -24], [x, -9], '#2a1b3c', 2);
    oval(c, [x, -16], 4, 5.7, lit ? '#ff842b' : '#231f44', lit ? gold : ink, 1.4);
    if (lit) line(c, [x, -18], [x, -14], '#fffdbc', 2);
  }
  c.restore();
}

function wolfTrail(c: C, a: Arena, s: Duel, r: Contest, t: number) {
  if (r.intent === 'stun') return;
  const from = map(a, s.foes[0].p);
  const to = map(a, r.goal);
  if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 35 * a.z) return;
  const color = r.intent === 'steal' ? '#ff96be' : violet;
  c.save();
  c.setLineDash([2 * a.z, 6 * a.z]);
  c.lineDashOffset = -12 * t * a.z;
  line(c, from, to, color + 'db', 2 * a.z);
  c.setLineDash([]);
  c.translate(...mix(from, to, 0.54));
  c.rotate(Math.atan2(to[1] - from[1], to[0] - from[0]));
  for (const i of [-1, 1]) line(c, [-3 * a.z, i * 3 * a.z], [a.z, 0], color, a.z * 2);
  c.restore();
}

export function fieldFire(c: C, a: Arena, s: Duel, r: Contest, t: number) {
  altar(c, a, r, true, t);
  altar(c, a, r, false, t);
  wolfTrail(c, a, s, r, t);
  const selected = r.taking ?? collectible(s, r);
  const rx = fireRadius * a.rx;
  const ry = fireRadius * a.ry;
  const z = a.z;
  r.fires.forEach((fire, i) => {
    const p = map(a, fire.p);
    const pulse = t + i * 2.3;
    const hot = fire === selected;
    c.save();
    if (fire.wait) c.globalAlpha = 0.42;
    oval(c, p, rx, ry, hot ? '#ffb6256b' : '#391e4b3d', '#3a204fb0', 3 * z);
    if (!hot) c.setLineDash([4 * z, 3 * z]);
    c.lineDashOffset = -t * 12 * z;
    oval(c, p, rx, ry, '', hot ? '#fffac4' : '#ffce72', z * (hot ? 3 : 1.6));
    c.setLineDash([]);
    oval(c, p, 13 * z, 4 * z, '#65233c', gold, z * 1.4);
    if (hot) {
      glow(c, p, 48 * z, '#fff066bc');
      for (const d of [-1, 1]) {
        const x = p[0] + d * (rx + z * (4 + Math.sin(6 * t) * 2));
        for (const j of [-1, 1]) line(c, [x + d * 5 * z, p[1] + j * 6 * z], [x, p[1]], '#fffdd8', 2.6 * z);
      }
    }
    flame(c, [p[0], p[1] - z * (4 + 1.5 * Math.sin(pulse * 4))], z * (hot ? 1.16 : 1), pulse);
    c.restore();
  });
}

function cargo(c: C, a: Arena, p: Point, color: string, t: number) {
  const z = a.z;
  // Offset the hanging brazier so the face and the carrier remain readable.
  const side = p[0] > a.w - 42 * z ? -1 : 1;
  const end: Point = [p[0] + side * 24 * z, p[1] - (10 + Math.sin(t * 4) * 1.7) * z];
  line(c, [p[0] + side * 12 * z, p[1] - 6 * z], end, color, 2.5 * z);
  oval(c, end, 10 * z, 4 * z, '#362246', color, z * 1.8);
  flame(c, [end[0], end[1] - 2 * z], z * 0.85, t);
}

export function carriedFire(c: C, a: Arena, s: Duel, r: Contest, t: number) {
  if (r.stolen) cargo(c, a, map(a, s.foes[0].p), violet, t);
  if (!r.carrying) return;
  const f = s.flight;
  const u = f ? clamp(f.t / flyTime) : 0;
  const p = f ? mix(f.from, f.to, ease(u)) : avatar(s);
  const at = map(a, p);
  if (f) {
    for (let i = 1; i <= 5; i++) {
      const past = map(a, mix(f.from, f.to, ease(clamp(u - i * 0.04))));
      spark(c, [past[0], past[1] - a.z * (10 + i)], (7 - i) * a.z, gold);
    }
  }
  cargo(c, a, at, mint, t);
}
