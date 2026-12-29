import { glow, line, map, mint, oval, spark, type C } from './art';
import { project } from './contest';
import { circle, clamp, dist, mix, tau, type Duel } from './engine';
import { baitPoint, body, delay, huntGuide, type Finale } from './finale';
import type { Point } from './levels';
import type { Arena } from './scenery';

const ink = '#191634',
  warning = '#ff5867',
  lilac = '#e9bbff';

// The first wave teaches the two intersecting lines even with trails off.
// A shortened lane ends exactly where the wolf would touch the curtain.
function lane(c: C, from: Point, to: Point, z: number, t: number, tone: string) {
  const length = dist(from, to) / z;
  if (length < 18) return;
  c.save();
  c.translate(...from);
  c.rotate(Math.atan2(to[1] - from[1], to[0] - from[0]));
  c.scale(z, z);
  line(c, [0, 0], [length, 0], ink + '8d', 5);
  c.setLineDash([5, 6]);
  c.lineDashOffset = -22 * t;
  line(c, [0, 0], [length, 0], tone + 'c8', 2.1);
  c.setLineDash([]);
  const count = Math.max(1, Math.min(4, Math.floor(length / 61)));
  for (let i = 0; i < count; i++) {
    const x = length * ((i + 0.5) / count) + 2 * Math.sin(t * 4);
    c.beginPath();
    c.moveTo(x - 5, -4.5);
    c.lineTo(x + 1.5, 0);
    c.lineTo(x - 5, 4.5);
    c.lineWidth = 5;
    c.strokeStyle = ink;
    c.stroke();
    c.lineWidth = 2.4;
    c.strokeStyle = tone;
    c.stroke();
  }
  c.restore();
}

function intercept(c: C, p: Point, z: number, ready: boolean, t: number) {
  const tone = ready ? mint : '#ffdf98';
  c.save();
  c.translate(...p);
  c.scale(z, z);
  const r = ready ? 16 + 1.6 * Math.sin(t * 5) : 13;
  if (ready) glow(c, [0, 0], 34, mint + '94');
  oval(c, [0, 0], r + 1, r + 1, '#161637ae', ink, 4);
  if (!ready) c.setLineDash([4, 5]);
  oval(c, [0, 0], r, r, '', tone, 2.2);
  c.setLineDash([]);
  if (ready) {
    oval(c, [0, 0], 10, 10, '#0a665b', tone, 1);
    c.beginPath();
    c.moveTo(-5, 0);
    c.lineTo(-1, 4);
    c.lineTo(6, -4);
    c.strokeStyle = '#fffef4';
    c.lineWidth = 3.1;
    c.stroke();
  } else {
    spark(c, [0, 0], 6, tone);
  }
  c.restore();
}

let echo: Path2D | undefined;
function decoy(c: C, p: Point, z: number, t: number) {
  echo ??= new Path2D('M-13 0Q-9-8-12-15L-14-26L-5-21H5L14-26L12-16Q9-8 14 0L7-1L1 2L-7-1Z');
  c.save();
  c.translate(...p);
  c.scale(z, z);
  glow(c, [0, -10], 34, mint + '90');
  oval(c, [0, 0], 17, 5, ink, mint, 1.8);
  c.fillStyle = '#28575fd9';
  c.fill(echo);
  c.setLineDash([4, 3]);
  c.lineDashOffset = -9 * t;
  c.strokeStyle = mint;
  c.lineWidth = 2;
  c.stroke(echo);
  c.setLineDash([]);
  for (const x of [-4, 4]) line(c, [x, -14], [x, -10], '#efffff', 2.8);
  // Match the reverse button: a bent arrow over the future echo.
  c.translate(0, -34 + 1.5 * Math.sin(t * 5));
  c.beginPath();
  c.moveTo(5, 1);
  c.bezierCurveTo(13, -2, 12, -11, 4, -11);
  c.lineTo(-9, -11);
  c.lineTo(-3, -16);
  c.moveTo(-9, -11);
  c.lineTo(-3, -5);
  c.lineWidth = 6;
  c.strokeStyle = ink;
  c.stroke();
  c.lineWidth = 3;
  c.strokeStyle = mint;
  c.stroke();
  c.restore();
}

// Show the earliest armed blade in the pupil. Extra blades retain their own
// three diminishing sparks on the floor, including after a net replaces a wall.
function countdown(c: C, a: Arena, f: Finale) {
  const next = f.blades.find((b) => b.left > 0);
  if (!next) return;
  const size = Math.min(a.h / 562, a.w / 436);
  const eye = a.x + 14 * size * mix(next.a, next.b, 0.5)[0];
  c.save();
  c.translate(eye, 0.15 * a.h);
  c.scale(Math.max(0.65, size), Math.max(0.65, size));
  oval(c, [0, 0], 19, 19, '#3c0923', '#ff7461', 2.4);
  c.beginPath();
  c.arc(0, 0, 18, -tau / 4, tau * (clamp(next.left / delay) - 0.25));
  c.strokeStyle = '#fff1b8';
  c.lineWidth = 3;
  c.stroke();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#fff9d5';
  c.font = 'bold 25px Arial,sans-serif';
  c.fillText(String(Math.ceil(next.left)), 0, 1);
  c.restore();
}

function danger(c: C, p: Point, z: number, t: number, side: number) {
  c.save();
  c.translate(...p);
  c.scale(z, z);
  const r = (side ? 22 : 29) + 1.4 * Math.sin(t * 6);
  oval(c, [0, 0], r, 9, '', ink, 5);
  oval(c, [0, 0], r, 9, '', warning, 2.5);
  // Put the alert beside a lamp so its roof and the intercept stay visible.
  if (side) {
    line(c, [side * 19, -7], [side * 27, -14], ink, 5);
    line(c, [side * 19, -7], [side * 27, -14], warning, 2.3);
    c.translate(side * 31, -19);
  } else c.translate(0, -43);
  c.beginPath();
  c.moveTo(0, -11);
  c.lineTo(11, 8);
  c.lineTo(-11, 8);
  c.closePath();
  c.lineWidth = 4;
  c.strokeStyle = ink;
  c.stroke();
  c.fillStyle = '#d32746';
  c.fill();
  c.lineWidth = 1.5;
  c.strokeStyle = '#ffc0a5';
  c.stroke();
  line(c, [0, -4], [0, 0], '#fffce6', 2.7);
  oval(c, [0, 4], 1.5, 1.5, '#fffce6');
  c.restore();
}

export function huntField(c: C, a: Arena, s: Duel, f: Finale, t: number, trail: boolean) {
  if (f.rest || f.ending) return;
  const [wolf, fox] = s.foes;
  const { intercept: hit } = huntGuide(s, f);
  if (wolf.hp && wolf.phase !== 'stun' && (f.wave === 1 || trail)) {
    lane(c, map(a, wolf.p), map(a, hit ?? wolf.lock), a.z, t, lilac);
  }
  if (fox.hp && fox.last && fox.phase === 'dash') {
    lane(c, map(a, fox.p), map(a, fox.lock), a.z, t, '#fff0d7');
  }
}

export function huntOverlay(c: C, a: Arena, s: Duel, f: Finale, t: number, trail: boolean) {
  if (f.rest || f.ending) return;
  const guide = huntGuide(s, f);
  const [wolf, fox] = s.foes;
  const z = a.z;
  if (guide.intercept && wolf.hp && wolf.phase !== 'stun' && !f.net) {
    const p = map(a, guide.intercept);
    const cast = f.wall && f.blades.some((b) => b.left > 0 && b.a === f.wall?.a);
    if (dist(p, map(a, wolf.p)) > 22 * z) {
      // Once the wall exists only show the meeting point. An early cast
      // can stop a wolf and still give it time to escape the strike.
      if (!cast) intercept(c, p, z, guide.action === 'pin', t);
      else {
        oval(c, p, 10 * z, 6 * z, ink, mint, 2 * z);
        spark(c, p, 5 * z, mint);
      }
    }
  }
  if (fox.hp && !fox.last && guide.action === 'turn' && !s.flight) {
    const lure = baitPoint(s, f);
    if (lure) {
      const p = map(a, lure);
      if (trail || f.wave === 2) lane(c, map(a, fox.p), p, z, t, mint);
      decoy(c, p, z, t);
    }
  }
  countdown(c, a, f);
  const preview = f.selected === 'white' && !f.blades.length && f.intro >= 1;
  const start = preview && s.pin !== null ? circle(s.pin) : null;
  const end = circle(s.angle);
  if (!start && !f.blades.length) return;
  for (const l of f.lights) {
    if (l.out !== null) continue;
    const p = map(a, l.p);
    if (f.blades.some((b) => b.left > 0 && project(b.a, b.b, l.p).distance <= 0.1)) {
      danger(c, p, z, t, l.p[0] < 0 ? -1 : 1);
    } else if (start && project(start, end, l.p).distance <= 0.1) {
      oval(c, p, 22 * z, 9 * z, '', ink, 5 * z);
      oval(c, p, 22 * z, 9 * z, '', warning, 2.5 * z);
    }
  }
  if (guide.danger && !s.flight) danger(c, map(a, body(s)), z, t, 0);
}
