import { glow, line, map, mint, oval, spark, track, type C } from './art';
import { circle, clamp, ease, mix, type Duel } from './engine';
import { altar, cargo, flame, playerCargo } from './firelight';
import type { Point } from './levels';
import {
  covered,
  firePosition,
  guardRadius,
  handoff,
  planPass,
  returnToWolf,
  windup,
  type Pass,
  type Relay,
} from './relay';
import type { Arena } from './scenery';

// The pin stays put while the shadow recoils from the swallow and travels
// up the sunbird's line on a successful catch.
export function relayShadow(s: Duel, p: Pass): Point {
  if (p.result?.kind === 'catch')
    return mix(p.pin, circle(s.angle), ease(clamp((p.age - p.result.at) / handoff)));
  return mix(p.white, p.pin, ease(clamp(p.age / windup)));
}

// The shadow on the floor is the actual trajectory. The lifted flame and the
// narrow shaft of light under it share that same ground point.
export function ember(a: Arena, plan: Pass, age: number, reduced: boolean): Point {
  const ground = map(a, firePosition(plan, age));
  const lift = clamp((age - windup) / plan.duration);
  const charge = ease(clamp(age / windup));
  const side = ground[0] > a.w - 42 * a.z ? -1 : 1;
  return [
    ground[0] + side * (1 - charge) * 24 * a.z,
    ground[1] - (12 + (reduced ? 0 : 38 * Math.sin(lift * Math.PI))) * a.z,
  ];
}

function claw(c: C, a: Arena, p: Pass, t: number, locked: boolean) {
  const g = p.guard!;
  const target = map(a, g.lock),
    z = a.z;
  const rx = guardRadius * a.rx,
    ry = guardRadius * a.ry;
  c.save();
  c.setLineDash([4 * z, 6 * z]);
  c.lineDashOffset = -t * 21 * z;
  line(c, map(a, g.from), target, '#ff9489e0', 2.4 * z);
  if (locked) c.setLineDash([]);
  oval(c, target, rx, ry, '#b7184b5f', '#471635', 4 * z);
  oval(c, target, rx, ry, '', '#ff766b', 2.4 * z);
  c.setLineDash([]);
  if (locked) {
    c.beginPath();
    c.ellipse(...target, rx, ry, 0, -Math.PI / 2, Math.PI * (2 * clamp(p.age / g.eta) - 0.5));
    c.strokeStyle = '#ffe3b8';
    c.lineWidth = 2.6 * z;
    c.stroke();
  }
  c.restore();
}

// Keep the claw above the overlapping sprites. Its fine pointer ends at
// the actual lock, even when the wolf stands on top of the warning ring.
export function guardMark(c: C, a: Arena, p: Pass, t: number) {
  if (!p.guard || p.result) return;
  const target = map(a, p.guard.lock);
  const pulse = 0.5 + 0.5 * Math.cos(8 * t);
  const z = a.z;
  const side = target[0] > a.x ? -1 : 1;
  const offset = (guardRadius * a.rx + 13 * z) * side;
  c.save();
  line(c, [target[0] + 0.6 * offset, target[1]], [target[0] + offset, target[1]], '#ff7a7c', 2 * z);
  c.translate(target[0] + offset, target[1]);
  c.scale(z, z);
  oval(c, [0, 0], 15, 15, '#611739eb', '#ff8278', 1.6);
  glow(c, [0, 0], 25 + 6 * pulse, '#ff204988');
  for (const j of [-1, 0, 1]) {
    const x = j * 7;
    c.beginPath();
    c.moveTo(x + 6, -13 + j * 2);
    c.quadraticCurveTo(x - 1, -7, x - 5, 11 + j * 2);
    c.quadraticCurveTo(x + 3, 3, x + 6, -13 + j * 2);
    c.fillStyle = '#fff0d6';
    c.strokeStyle = '#b72645';
    c.lineWidth = 2.6;
    c.stroke();
    c.fill();
  }
  c.restore();
}

function meetingRing(c: C, a: Arena, p: Pass, t: number, trail: boolean) {
  const m = p.catchAt;
  if (!m) return;
  const z = a.z,
    spot = map(a, m.p);
  const bad = covered(p, m);
  const ink = bad ? '#ff895e' : '#ffe273';
  if (trail) {
    const to = track(a, m.angle);
    c.save();
    c.setLineDash([5 * z, 6 * z]);
    line(c, map(a, p.pin), to, ink + '9c', 2 * z);
    c.restore();
    oval(c, to, 9 * z, 4 * z, '#211636', ink, 1.75 * z);
  }
  const size = (14 + 1.5 * Math.sin(7 * t)) * z;
  glow(c, spot, 29 * z, ink + '70');
  oval(c, spot, size, size * 0.74, '#43284855', '#3a2044', 4 * z);
  oval(c, spot, size, size * 0.74, '', ink, 2.5 * z);
  if (!bad) spark(c, spot, 7 * z, '#ffffde');
}

export function relayField(c: C, a: Arena, s: Duel, r: Relay, t: number, trail: boolean) {
  if (!s.finale) {
    altar(c, a, r, true, t);
    altar(c, a, r, false, t);
  }
  const z = a.z;
  const p = planPass(s, r);
  c.save();
  if (p && !p.result) {
    const start = map(a, firePosition(p, p.age)),
      end = map(a, p.end);
    const u = clamp((p.age - windup) / p.duration);
    if (trail) {
      c.setLineDash([2 * z, 6 * z]);
      c.lineDashOffset = -t * 25 * z;
      c.beginPath();
      c.moveTo(...start);
      c.quadraticCurveTo(...map(a, mix(p.via, p.end, u)), ...end);
      c.strokeStyle = '#ffc279ca';
      c.lineWidth = 2.6 * z;
      c.stroke();
      c.setLineDash([]);
      oval(c, end, 9 * z, 4 * z, '#391a36', '#ff9465', 2 * z);
    }
    meetingRing(c, a, p, t, trail);
    if (p.guard) claw(c, a, p, t, !!r.pass);
  } else if (!s.finale && !p && (r.stolen || r.carrying)) {
    c.setLineDash([3 * z, 6 * z]);
    c.lineDashOffset = -t * 16 * z;
    line(c, map(a, s.foes[0].p), map(a, r.goal), r.stolen ? '#e1b3ffd6' : '#ffabbf', z * 2);
  }
  c.restore();
  return p;
}

export const maw = (a: Arena): Point => [a.x, a.h * 0.225];

// Follow the actual arc. A swallowed ember is pulled straight to the boss,
// while an ordinary miss still returns to the wolf.
export function relayFlame(c: C, a: Arena, s: Duel, r: Relay, t: number, reduced: boolean) {
  const wolf = map(a, s.foes[0].p);
  const p = r.pass;
  if (r.carrying) playerCargo(c, a, s, t);
  if (r.stolen) cargo(c, a, wolf, '#ddbaff', t);
  if (!p || s.flight) return;
  const z = a.z,
    result = p.result;
  const into = result?.kind === 'catch';
  const consumed = result?.kind === 'devoured';
  const color = !result ? '#ffb235' : into ? mint : '#ff736b';
  const base = map(a, result?.p ?? firePosition(p, p.age));
  const goal = into ? track(a, s.angle) : map(a, returnToWolf(p));
  const side = goal[0] > a.w - 42 * z ? -1 : 1;
  const dest: Point = consumed ? maw(a) : [goal[0] + side * 24 * z, goal[1] - 12 * z];
  const point = (age: number): Point => {
    if (!result || age < result.at) return ember(a, p, age, reduced);
    const k = ease(clamp((age - result.at) / handoff));
    const pos = mix(ember(a, p, result.at, reduced), dest, k);
    if (consumed) return reduced ? dest : pos;
    return [pos[0], pos[1] - (reduced ? 0 : 100 * k * (1 - k) * z)];
  };
  const now = point(p.age);
  c.save();
  if (!result) {
    const charging = clamp(p.age / windup);
    const width = (19 - 10 * charging) * z;
    oval(c, base, width, width * 0.6, '#461438c0', '#ffce6f', 2 * z);
    line(c, base, now, '#ffcb657d', 3 * z);
    spark(c, base, 6 * z, '#fff5a5');
  } else if (result.kind === 'block') {
    const size = (p.age - result.at) / handoff;
    c.save();
    c.globalAlpha = clamp(1 - size);
    c.translate(...base);
    c.scale(z, z);
    for (const dx of [-15, 0, 15]) {
      const span = 13 + 42 * Math.sqrt(size);
      const start: Point = [dx - 0.5 * span, span * 0.37];
      const tip: Point = [dx + 0.55 * span, -span];
      line(c, start, tip, '#ff305e', 7);
      line(c, start, tip, '#fff5bf', 2);
    }
    c.restore();
  }
  if (!reduced) {
    for (let i = 10; i > 0; i--) {
      const past = (j: number) => point(Math.max(0, p.age - j * (result ? 0.023 : 0.036)));
      const v = past(i);
      c.globalAlpha = 1 - i / 11;
      line(c, v, past(i - 1), color, z * (12 - i));
      if (i % 2) spark(c, [v[0] + Math.cos(i * 3.5) * z * 10, v[1] - z * i], 4 * z, '#ffefaf');
    }
    c.globalAlpha = 1;
  }
  const size = z * (consumed ? 1 - ease(clamp((p.age - result.at) / handoff)) : 1);
  if (size > 0) {
    glow(c, now, 36 * size, color + '96');
    flame(c, [now[0], now[1] + 6 * size], 1.04 * size, t);
  }
  c.restore();
}
