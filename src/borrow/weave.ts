import { advanceBirds, swapBirds, type Birds } from './contest';
import {
  circle,
  clamp,
  dist,
  dot,
  ease,
  mix,
  sub,
  effect,
  say,
  type Duel,
  type Hunter,
  type Command,
  type Flight,
} from './engine';
import type { Point } from './levels';
import type { Beacon } from './beacons';
import { recordLoss } from './fieldFeedback';

export const wallTime = 5;
export const gap = 0.105;
export const netRadius = 0.34;
export const netTime = 1.05;
export const lampReach = 0.065;
export const lampNames = ['上灯', '下排左灯', '下排右灯'];
export const exitName = (h: Hunter) => (h.lock[1] > 0.5 ? '下门' : h.lock[0] > 0 ? '右门' : '左门');
export const dodgePause = (w: Weave) => (w.defend ? 0.68 : 1.18);
export const slideSpeed = 0.26;
export const ambushDelay = 0.22;
export const chargeDelay = [2.35, 4.25, 3.78];
type Chord = { a: Point; b: Point };
interface Dodge {
  from: Point;
  to: Point;
  age: number;
  duration: number;
}
export interface Wall extends Chord {
  left: number;
  touched: Set<Hunter>;
  ripple?: { at: Point; age: number };
}
export interface Weave extends Birds {
  defend: boolean;
  wave: number;
  reset: number;
  retry: boolean;
  double: boolean;
  lights: Beacon[];
  wall: Wall | null;
  net: { p: Point; left: number; caught: number; age: number } | null;
  after?: Chord & { age: number };
  ghosts: { p: Point; kind: Hunter['kind']; age: number; snared: boolean }[];
  // The previous two opening walls, by lane reached first from the left.
  openings: number[];
  feint: Point | null;
  leap: number;
  focus: number;
  dodges: Map<Hunter, Dodge>;
}
const cross = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0];

// Both parameters refer to finite segments. The outer tassels of a wall
// are open so that a runner reaching a post can slip around it.
export function crossing(wall: Chord, a: Point, b: Point) {
  const u = sub(wall.b, wall.a),
    v = sub(b, a),
    offset = sub(a, wall.a);
  const det = cross(u, v);
  if (Math.abs(det) < 1e-9) return null;
  const t = cross(offset, v) / det,
    k = cross(offset, u) / det;
  if (t < gap || t > 1 - gap || k < -1e-8 || k > 1 + 1e-8) return null;
  return { p: mix(wall.a, wall.b, t), t, k };
}
export function netCenter(s: Duel, w: Weave) {
  if (!w.wall || w.selected !== 'gold' || s.pin === null) return null;
  return crossing(w.wall, circle(s.pin), circle(s.angle))?.p ?? null;
}
export function inNet(p: Point, q: Point) {
  return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) <= netRadius;
}
export function armored(w: Weave, h: Hunter) {
  return !w.defend && w.wave > 1 && !h.last;
}
function elusive(w: Weave, h: Hunter) {
  return w.defend ? h.kind === 'fox' && w.wave !== 2 : w.wave > 1;
}
export function exposed(w: Weave, h: Hunter) {
  if (!elusive(w, h)) return true;
  const jump = w.dodges.get(h);
  return !!jump && jump.age >= jump.duration;
}
export function weaveTargets(s: Duel, w: Weave) {
  const p = netCenter(s, w);
  return p ? s.foes.filter((h) => h.hp && exposed(w, h) && inNet(h.p, p)) : [];
}

function launch(h: Hunter, from: Point, lock: Point, delay: number) {
  h.p = h.from = from;
  h.lock = lock;
  h.timer = delay;
  h.phase = 'aim';
  h.hp = 2;
  h.last = 0;
}
function prepare(s: Duel, w: Weave) {
  const [wolf, other] = s.foes,
    config = s.level.weave!;
  w.selected = 'white';
  w.other = config.gold;
  w.otherDir = s.dir = 1;
  s.pin = -1.63;
  s.angle = 0.14;
  w.wall = w.net = w.feint = null;
  w.leap = 0;
  w.focus = 0;
  w.dodges.clear();
  s.queued = null;
  s.remaining = 0;
  const pack = s.level.pack;
  if (!w.defend) {
    const single = w.retry && w.wave === 3;
    if (w.wave === 1) {
      launch(wolf, pack[0].at, [0.92, 0.16], pack[0].delay);
      other.hp = 0;
    } else if (w.wave === 2) {
      s.pin += Math.PI / 2;
      s.angle += Math.PI / 2;
      w.other += Math.PI / 2 - 0.68;
      launch(wolf, [0.22, -0.88], [0.22, 0.9], 0.48);
    } else {
      s.pin = -1.28;
      w.other = -3.39;
      if (!single || wolf.hp) launch(wolf, [-0.85, 0], [0.91, 0], 0.81);
      if (!single || other.hp) launch(other, pack[1].at, [-0.88, -0.34], pack[1].delay);
    }
  } else if (w.wave === 1) {
    launch(wolf, pack[0].at, [0.93, 0.26], pack[0].delay);
    launch(other, pack[1].at, w.lights[0].p, pack[1].delay);
  } else if (w.wave === 2) {
    s.pin = -1.99;
    s.angle = 0.55;
    w.other = -2.86;
    // The fox changes lanes and seeks a working lamp even after a breach.
    launch(wolf, [-0.81, -0.45], [0.86, -0.45], chargeDelay[1]);
    launch(other, [-0.9, 0.26], w.lights[1].out === null ? w.lights[1].p : w.lights[2].p, 0.62);
  } else {
    s.pin = -1.1;
    w.other = -3.44;
    const lure = w.openings.length === 2 && w.openings[0] === w.openings[1];
    // With two lower openings the fox baits low and the wolf hits high.
    // Never divert the charge onto an already extinguished, empty lane.
    const high = lure && w.openings[0] === 1 && w.lights[0].out === null;
    if (lure) w.feint = [-0.32, high ? 0.31 : -0.57];
    if (high) {
      s.pin = -1.67;
      w.other = -2.8;
      launch(wolf, [-0.84, -0.45], [0.86, -0.45], chargeDelay[2]);
    } else launch(wolf, [-0.88, 0.26], [0.93, 0.26], chargeDelay[2]);
    const lower = w.lights[1].out === null ? w.lights[1].p : w.lights[2].p;
    const goal = high || w.lights[0].out !== null ? lower : w.lights[0].p;
    launch(other, [-0.78, w.feint ? -0.08 : -0.45], goal, high ? 2.04 : 1.24);
  }
  w.retry = false;
}
export function initWeave(s: Duel): Weave {
  const defend = s.level.weave!.defend;
  const w: Weave = {
    defend,
    selected: 'white',
    other: 0,
    otherDir: 1,
    wave: 1,
    reset: 0,
    retry: false,
    double: false,
    wall: null,
    net: null,
    ghosts: [],
    openings: [],
    feint: null,
    leap: 0,
    focus: 0,
    dodges: new Map(),
    lights: defend
      ? [
          [0.48, -0.45],
          [0.2, 0.26],
          [0.7, 0.26],
        ].map(([x, y]) => ({ p: [x, y], out: null }))
      : [],
  };
  prepare(s, w);
  return w;
}
export function actWeave(s: Duel, w: Weave, key: Command) {
  if (w.reset) return;
  if (key === 'turn') {
    s.dir *= -1;
    effect(s, 'turn', circle(s.angle));
    return;
  }
  if (key === 'special') {
    s.pin ??= s.angle;
    // A queued swap would otherwise pin the exact end of the new wall:
    // slide the peg a short way ahead on the rim to give the gold line room.
    if (w.selected === 'white' && w.wall && dist(circle(s.pin), w.wall.b) < 0.47) {
      s.pin = Math.atan2(w.wall.b[1], w.wall.b[0]) + s.dir * 0.48;
    }
    swapBirds(s, w);
    effect(s, 'pin', circle(s.pin));
    s.remaining = 0;
    return;
  }
  if (s.pin === null) {
    s.pin = s.angle;
    effect(s, 'pin', circle(s.angle));
    return;
  }
  if (w.selected === 'gold' && w.wall && !netCenter(s, w)) {
    say(s, '金线要穿过青墙', 0.76);
    return;
  }
  if (w.selected === 'gold' && w.wall && waitingForDodge(s, w)) {
    say(s, '等金线逼出闪避', 0.65);
    return;
  }
  const from = circle(s.pin),
    to = circle(s.angle);
  if (w.selected === 'white' && dist(from, to) < 0.33) {
    say(s, '等白燕飞远些', 0.64);
    return;
  }
  s.flight = { from, to, t: 0, light: false, targets: weaveTargets(s, w) };
  s.pin = null;
  effect(s, 'spring');
}
function dismiss(s: Duel, w: Weave, h: Hunter, snared: boolean) {
  h.hp = 0;
  w.ghosts.push({ p: h.p, kind: h.kind, age: 0, snared });
  if (!snared) return;
  const net = w.net!;
  if (++net.caught === 2) w.double = true;
  effect(s, 'hit', h.p);
  say(s, net.caught === 2 ? '一网双擒！' : h.kind === 'wolf' ? '紫狼入网' : '白狐入网', 0.87);
}
function dropWall(s: Duel, w: Weave) {
  if (!w.wall) return;
  w.after = { a: w.wall.a, b: w.wall.b, age: 0 };
  w.wall = null;
  for (const h of s.foes) if (h.hp && h.phase === 'stun') h.phase = 'dash';
}
export function impactWeave(s: Duel, w: Weave, f: Flight) {
  if (w.selected === 'white') {
    dropWall(s, w);
    // A new seam has different gaps and a new approach. A jump on the
    // previous seam cannot expose a hunter on this one.
    w.dodges.clear();
    w.focus = 0.45;
    w.wall = { a: f.from, b: f.to, left: wallTime, touched: new Set() };
    if (w.defend && w.wave < 3 && w.openings.length === w.wave - 1) {
      const high = f.from[1] < f.to[1] ? f.from : f.to;
      const low = high === f.from ? f.to : f.from;
      w.openings.push(low[0] < high[0] ? 1 : -1);
    }
    effect(s, 'shine', mix(f.from, f.to, 0.5));
    s.remaining = 0;
  } else if (w.wall) {
    const center = crossing(w.wall, f.from, f.to);
    if (!center) return;
    dropWall(s, w);
    w.net = { p: center.p, left: netTime, caught: 0, age: 0 };
    for (const h of f.targets) dismiss(s, w, h, true);
    const wolf = s.foes[0];
    if (w.defend && w.wave === 3 && wolf.hp && wolf.phase === 'aim') {
      wolf.timer = Math.min(wolf.timer, ambushDelay);
      effect(s, 'aim', wolf.p);
      say(s, '影墙消失 · 紫狼突袭！', 0.8);
    }
  }
}

export function ageWeave(w: Weave, dt: number, finished: boolean) {
  if (w.net) {
    w.net.age += dt;
    if (finished && (w.net.left -= dt) <= 0) w.net = null;
  }
  for (const l of w.lights) if (l.out !== null) l.out += dt;
  if (w.after && (w.after.age += dt) > 0.44) w.after = undefined;
  if (w.wall?.ripple && (w.wall.ripple.age += dt) > 0.66) w.wall.ripple = undefined;
  for (const g of w.ghosts) g.age += dt;
  if (w.ghosts[0]?.age > 0.65) w.ghosts = w.ghosts.filter((g) => g.age < 0.65);
}
export const toward = (a: Point, b: Point, step: number) =>
  mix(a, b, clamp(step / Math.max(1e-8, dist(a, b))));
export function gapTarget(wall: Chord, side: number) {
  return mix(wall.a, wall.b, side < 0 ? gap : 1 - gap);
}
// A scout chooses the opening farthest from the gold bird only once,
// at contact. Turning afterwards cannot change its decision.
export function gapSide(s: Duel, w: Weave, wall: Chord, t: number) {
  if (w.wave !== 2) return t < 0.5 ? -1 : 1;
  const gold = circle(w.selected === 'gold' ? s.angle : w.other);
  return dist(gold, wall.a) > dist(gold, wall.b) ? -1 : 1;
}
function catchRunner(s: Duel, w: Weave, h: Hunter) {
  if (w.net && exposed(w, h) && inNet(w.net.p, h.p)) {
    dismiss(s, w, h, true);
    return true;
  }
  return false;
}
function shatter(s: Duel, w: Weave, h: Hunter) {
  for (const [i, l] of w.lights.entries()) {
    if (l.out !== null || dist(h.p, l.p) > lampReach) continue;
    l.out = 0;
    s.life--;
    recordLoss(s, h.kind === 'wolf' ? 'wolfLamp' : 'foxLamp', l.p, lampNames[i]);
    effect(s, 'break', l.p);
    say(s, '灯台已灭 · 守住余下两盏', 1.32);
    if (s.life < 2) {
      s.mode = 'loss';
      effect(s, 'loss');
    }
  }
}
// With a fixed peg the intersection moves monotonically along the wall.
// The sign follows from differentiating pin + k*(bird-pin) = a + t*(b-a).
function sweep(s: Duel, wall: Wall) {
  return -Math.sign(s.dir * cross(sub(wall.b, wall.a), sub(circle(s.angle), circle(s.pin!))));
}
function behind(s: Duel, w: Weave) {
  const center = netCenter(s, w);
  if (!center || !w.wall) return false;
  const d = sub(w.wall.b, w.wall.a);
  const side = sweep(s, w.wall);
  for (const [h, j] of w.dodges) {
    if (!h.hp || j.age > j.duration + 1.45) continue;
    const offset = sub(j.age < j.duration ? j.to : h.p, center);
    if (dot(d, offset) * side < -0.07) return true;
  }
  return false;
}
// An alert target can see a stationary net. Keep the wall in place if
// nothing in the active wave can enter it yet.
export function waitingForDodge(s: Duel, w: Weave) {
  return s.foes.every((h) => !h.hp || !exposed(w, h));
}
export function turnCue(s: Duel, w: Weave) {
  if (w.reset || s.flight || s.pin === null || s.mode !== 'play') return false;
  if (w.selected === 'white') {
    return (
      w.defend &&
      w.wave === 2 &&
      s.foes[0].hp > 0 &&
      !s.foes[1].hp &&
      !w.wall &&
      s.dir === 1 &&
      !coversWolf(s)
    );
  }
  if (!w.wall) return false;
  if (waitForPair(s, w)) return false;
  return behind(s, w) && !weaveTargets(s, w).length;
}
function waitForPair(s: Duel, w: Weave) {
  if (w.defend || w.wave !== 3 || w.dodges.size !== 1 || !w.wall) return false;
  const other = s.foes.find((h) => h.hp && !w.dodges.has(h));
  if (!other || other.phase !== 'stun') return false;
  const first = w.dodges.values().next().value;
  return !!first && first.age < 0.59;
}
export function coversWolf(s: Duel) {
  const wolf = s.foes[0];
  return s.pin !== null && !!crossing({ a: circle(s.pin), b: circle(s.angle) }, wolf.p, wolf.lock);
}
function sidestep(s: Duel, w: Weave, h: Hunter, dt: number) {
  if (!elusive(w, h)) return false;
  const jump = w.dodges.get(h);
  if (jump) {
    jump.age += dt;
    if (jump.age - dt < jump.duration) {
      h.p = mix(jump.from, jump.to, ease(clamp(jump.age / jump.duration)));
      return true;
    }
    return jump.age < jump.duration + dodgePause(w);
  }
  const wall = w.wall;
  if (!wall || s.pin === null || w.selected !== 'gold' || h.phase === 'aim' || armored(w, h) || w.feint)
    return false;
  const cut = crossing(wall, circle(s.pin), circle(s.angle));
  if (!cut || dist(cut.p, h.p) > (w.defend ? 0.24 : 0.2)) return false;
  const dir = -sweep(s, wall);
  const d = sub(wall.b, wall.a);
  const t = cut.t + (dir * 0.45) / (Math.abs(d[0]) + Math.abs(d[1]));
  const to = mix(wall.a, wall.b, Math.min(1 - gap, Math.max(gap, t)));
  if (inNet(cut.p, to)) return false;
  w.dodges.set(h, { from: h.p, to, age: 0, duration: 0.36 });
  w.focus = 0.49;
  if (w.defend) w.leap = 0;
  else h.last = dir;
  effect(s, 'miss', h.p);
  return true;
}
export function runnerSpeed(w: Weave, h: Hunter) {
  if (!w.defend) return [0.32, 0.4, 0.4][w.wave - 1];
  if (h.kind === 'wolf') return 1.08;
  return w.feint ? 0.58 : w.wave === 2 ? 0.38 : 0.32;
}
function move(s: Duel, w: Weave, h: Hunter, dt: number) {
  if (!h.hp || catchRunner(s, w, h)) return;
  if (sidestep(s, w, h, dt)) return;
  const wolf = h.kind === 'wolf',
    wall = w.wall;
  if (h.phase === 'aim') {
    h.timer -= dt;
    if (h.timer > 0) return;
    h.phase = 'dash';
    effect(s, 'aim');
  }
  if (h.phase === 'stun' && wall) {
    h.timer -= dt;
    if (h.timer <= 0) {
      const end = gapTarget(wall, h.last);
      h.p = toward(h.p, end, dt * slideSpeed);
      if (dist(h.p, end) < 1e-6) h.phase = 'dash';
    }
    catchRunner(s, w, h);
    return;
  }
  const to = !wolf && w.feint ? w.feint : h.lock;
  const next = toward(h.p, to, runnerSpeed(w, h) * dt);
  const contact = wall && !wall.touched.has(h) ? crossing(wall, h.p, next) : null;
  if (wall && contact) {
    wall.touched.add(h);
    h.last = gapSide(s, w, wall, contact.t);
    if (wolf) {
      h.p = contact.p;
      wall.ripple = { at: h.p, age: 0 };
      effect(s, 'hit', h.p);
      if (w.defend) {
        dismiss(s, w, h, false);
        say(s, '紫狼撞停 · 可以收网', 0.74);
      } else {
        h.phase = 'stun';
        h.timer = w.wave === 1 ? 0.57 : 0.29;
      }
      return;
    }
    w.leap = 0.46;
    effect(s, 'miss', contact.p);
  }
  h.p = next;
  if (catchRunner(s, w, h)) return;
  if (w.defend) {
    if (wolf || !w.feint) shatter(s, w, h);
    if (dist(h.p, to) > 1e-6 || s.mode === 'loss') return;
    if (!wolf && w.feint) {
      w.feint = null;
      h.from = h.p;
      say(s, '白狐变向 · 看紫狼', 0.93);
      return;
    }
    dismiss(s, w, h, false);
  } else if (dist(h.p, to) < 1e-6) {
    s.life--;
    recordLoss(s, 'escape', h.p, exitName(h));
    effect(s, 'hurt', h.p);
    if (!s.life) {
      s.mode = 'loss';
      effect(s, 'loss');
    } else {
      w.retry = true;
      w.reset = 1.12;
    }
  }
}
export function stepWeave(s: Duel, w: Weave, dt: number) {
  if (w.reset) {
    w.reset = Math.max(0, w.reset - dt);
    if (!w.reset) {
      if (!w.retry) w.wave++;
      prepare(s, w);
    }
    return;
  }
  const point = netCenter(s, w);
  const near = point && s.foes.some((h) => h.hp && !armored(w, h) && dist(h.p, point) < 0.39);
  const jumping = s.foes.some((h) => {
    const j = w.dodges.get(h);
    return h.hp && j && j.age < j.duration;
  });
  // Allow time for the return pass at a narrow gap, without slowing the
  // whole pursuit or freezing a wolf's charge throughout the first sweep.
  const slow = jumping || (near && w.focus > 0);
  const tick = dt * (slow ? 0.4 : 1);
  if (slow && !jumping) w.focus -= tick;
  advanceBirds(s, w, tick);
  w.leap = Math.max(0, w.leap - tick);
  if (w.wall && (w.wall.left -= tick) <= 0) {
    dropWall(s, w);
    say(s, '影墙消散 · 换白燕再织', 0.94);
  }
  if (w.net && (w.net.left -= tick) <= 0) w.net = null;
  for (const h of s.foes) {
    move(s, w, h, tick);
    if (s.mode === 'loss' || w.reset) return;
  }
  if (s.foes.some((h) => h.hp)) return;
  if (w.wave < 3) w.reset = 1;
  else {
    s.mode = 'win';
    effect(s, 'win');
  }
}
export function weaveHint(s: Duel, w: Weave, trail: boolean): string {
  if (s.mode === 'ready') return w.defend ? '墙挡狼 · 网捉狐 · 保两灯' : '白燕织墙 · 换金乌收网';
  if (s.mode !== 'play')
    return w.defend ? (s.life >= 2 ? '灯火长明' : '灯台失守') : s.life ? '围猎成功' : '紫狼逃脱';
  if (w.reset)
    return w.retry
      ? '紫狼逃脱 · 本波再试'
      : w.wave === 1
        ? w.defend
          ? '下一波 · 狐狼换路'
          : '下一波 · 狼会避开金乌'
        : w.defend
          ? '末波 · 小心佯攻'
          : '末波 · 一网双擒';
  const hits = weaveTargets(s, w);
  if (waitForPair(s, w) && !hits.length) return trail ? '等第二只狼回跳' : '一只狼已回跳';
  if (turnCue(s, w)) {
    if (w.selected === 'white') return trail ? '白燕折返 · 回封上路' : '白燕已飞过狼的路线';
    if (!trail && w.wave === 3) {
      if (w.defend) return '白狐回跳 · 留意狼的位置';
      return w.dodges.size === 2 ? '双狼已回跳' : '紫狼已回跳';
    }
    return w.defend
      ? '白狐回跳 · 折返追狐'
      : w.dodges.size === 2
        ? '双狼回跳 · 折返包抄'
        : '紫狼回跳 · 折返追击';
  }
  if (hits.length === 2) return w.defend ? '狐狼入圈 · 收网' : '双狼入圈 · 收网';
  if (w.defend && s.foes[0].hp && hits[0]?.kind === 'fox')
    return w.wave === 2 ? '先网狐 · 再补墙' : '收网会撤墙 · 留意紫狼';
  if (hits.length) return '猎物入圈 · 收网';
  if (w.dodges.size && w.wall && w.selected === 'gold' && s.foes.some((h) => h.hp && w.dodges.has(h)))
    return '瞄准落点 · 变青收网';
  if (w.defend && s.foes[0].hp && !s.foes[1].hp && !s.flight) {
    if (!w.wall)
      return w.selected === 'gold'
        ? '快换白燕补墙'
        : coversWolf(s)
          ? '白线已截狼 · 织墙'
          : '让白线截住紫路';
    const wolf = s.foes[0];
    return crossing(w.wall, wolf.p, wolf.lock) ? '留墙挡狼' : '狼会穿过缺口 · 补墙';
  }
  if (s.remaining > 0) return s.notice;
  if (w.feint && s.foes[1].hp)
    return s.foes[0].lock[1] < 0 ? '白狐佯攻 · 狼冲上路' : '白狐佯攻 · 狼冲下路';
  if (w.wall) {
    if (w.selected === 'white') return '跟飞调位置 · 换金乌';
    if (s.pin === null) return '钉住 · 金线穿墙';
    if (!netCenter(s, w)) return '让金线穿过青墙';
    if (!w.defend) {
      if (w.wave === 1) return '对准猎物 · 可提前张网';
      return s.foes.some((h) => h.hp && armored(w, h)) ? '等狼撞墙破甲' : '金线逼狼 · 留意回跳';
    }
    return w.wave === 2
      ? '网住白狐 · 换白燕补墙'
      : s.foes[0].hp
        ? '撞停紫狼再收网'
        : '金线逼狐 · 留意回跳';
  }
  if (w.net) return '金网已张开';
  if (w.selected === 'gold') return '换白燕 · 再织一道墙';
  if (s.pin === null) return '钉住影子 · 拉开白线';
  if (w.defend)
    return w.wave === 3
      ? s.foes[0].lock[1] < 0
        ? '斜封上路 · 先挡狼'
        : '斜封下路 · 先挡狼'
      : w.wave === 2
        ? '狐先到 · 网住再补墙'
        : '沿白线织墙拦狼';
  return w.wave === 1
    ? '白线横截紫路时织墙'
    : w.wave === 2
      ? '撞墙破甲 · 狼会避开金乌'
      : s.foes.every((h) => h.hp)
        ? '引双狼回跳 · 再折返'
        : '截住最后一只狼';
}
