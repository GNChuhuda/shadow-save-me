import { dist, dot, mix, sub, type Duel, type Hunter } from './engine';
import type { FieldWarning } from './fieldFeedback';
import type { Point } from './levels';
import {
  ambushDelay,
  crossing,
  dodgePause,
  exitName,
  exposed,
  gapTarget,
  inNet,
  lampNames,
  lampReach,
  netCenter,
  netTime,
  runnerSpeed,
  slideSpeed,
  toward,
  turnCue,
  type Weave,
} from './weave';

// The minimum distance to the diamond is at either end of the segment
// or where the route crosses one of the net's two axes.
function entersNet(a: Point, b: Point, center: Point) {
  if (inNet(a, center) || inNet(b, center)) return true;
  for (const i of [0, 1]) {
    if (a[i] === b[i]) continue;
    const t = (center[i] - a[i]) / (b[i] - a[i]);
    if (t > 0 && t < 1 && inNet(mix(a, b, t), center)) return true;
  }
  return false;
}

// Distance to the first point on this run that can put out the lamp.
function entry(a: Point, b: Point, p: Point) {
  const len = dist(a, b);
  if (dist(a, p) <= lampReach) return 0;
  if (!len) return Infinity;
  const along = dot(sub(p, a), sub(b, a)) / len;
  const offset = dist(mix(a, b, along / len), p);
  if (along < 0 || offset > lampReach) return Infinity;
  const start = along - Math.sqrt(lampReach ** 2 - offset ** 2);
  return start <= len ? start : Infinity;
}

function forecast(s: Duel, w: Weave, h: Hunter): { eta: number; cue: FieldWarning } | undefined {
  const wolf = h.kind === 'wolf';
  if (!h.hp || (!wolf && w.feint)) return;
  const jump = w.dodges.get(h);
  if (jump && jump.age < jump.duration) return;
  let delay = jump ? Math.max(0, jump.duration + dodgePause(w) - jump.age) : 0;
  if (h.phase === 'aim') delay += h.timer;
  let from = h.p;
  const wall = w.wall;
  if (wall && h.phase === 'stun') {
    // A fading wall releases the wolf wherever it is, even mid-slide.
    const end = gapTarget(wall, h.last);
    const remaining = Math.max(0, wall.left - delay);
    const stun = Math.min(remaining, Math.max(0, h.timer));
    const slide = Math.min(dist(from, end) / slideSpeed, remaining - stun);
    from = toward(from, end, slide * slideSpeed);
    delay += stun + slide;
  }

  const speed = runnerSpeed(w, h);
  const hit = wolf && wall && !wall.touched.has(h) ? crossing(wall, from, h.lock) : null;
  const block =
    wall && hit && delay + dist(from, hit.p) / speed < wall.left ? dist(from, hit.p) : Infinity;
  const lamps = w.lights
    .map((l, i) => ({ l, i, distance: l.out === null ? entry(from, h.lock, l.p) : Infinity }))
    .filter((v) => v.distance < Infinity)
    .sort((a, b) => a.distance - b.distance);
  if (w.defend && !lamps.length) return;
  const first = lamps[0];
  const distance = first ? first.distance : dist(from, h.lock);
  const eta = delay + distance / speed;
  const caught = (p: Point, left: number, wait: number, limit: number) =>
    entersNet(from, toward(from, h.lock, Math.min(limit, Math.max(0, left - wait) * speed)), p);
  const protectedByNet = (limit: number) =>
    w.net && exposed(w, h) && caught(w.net.p, w.net.left, delay, limit);
  if (protectedByNet(distance)) return;
  const mark = first?.l.p ?? h.lock;
  if (block <= distance) {
    // A valid release removes the only barrier. In wave three it also
    // forces the wolf to charge almost immediately.
    if (!w.defend) return;
    const center = netCenter(s, w);
    const wait = w.wave === 3 ? Math.min(delay, ambushDelay) : delay;
    if (!center || wait + distance / speed > 1.6 || caught(center, netTime, wait, distance)) return;
    return {
      eta,
      cue: {
        label: '收网会放狼',
        tone: 'wait',
        mark,
        riskyRelease: true,
        hint: s.life <= 2 ? '再灭一灯就失败 · 先挡狼' : turnCue(s, w) ? undefined : '等狼撞墙再收网',
      },
    };
  }
  // The focus effect slows all motion. Use the simulation clock to rank
  // threats, without showing a countdown that would drift in real time.
  if (eta > 2.2) return;
  const label = first ? (wolf ? '紫狼扑' : '白狐扑') + lampNames[first.i] : '紫狼将逃出' + exitName(h);
  const cue: FieldWarning = { label, tone: 'danger', mark };
  if (w.defend && s.life <= 2) {
    cue.hint = '再灭一灯就失败 · ' + (wolf ? '织墙挡狼' : '金网捉狐');
  } else if (wolf && lamps[1] && lamps[1].distance < block && !protectedByNet(lamps[1].distance)) {
    cue.hint = '下排两灯告急 · 织墙挡狼';
  }
  return { eta, cue };
}

export function weaveWarnings(s: Duel, w: Weave): FieldWarning[] {
  if (s.mode !== 'play' || w.reset || s.flight) return [];
  const threats = s.foes.flatMap((h) => forecast(s, w, h) ?? []);
  return threats.sort((a, b) => a.eta - b.eta).map((t) => t.cue);
}
