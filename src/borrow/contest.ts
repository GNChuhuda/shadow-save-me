import {
  circle,
  clamp,
  dist,
  dot,
  effect,
  mix,
  radius,
  say,
  sub,
  tau,
  type Command,
  type Duel,
  type Flight,
  type Hunter,
} from './engine';
import { recordLoss } from './fieldFeedback';
import type { Point } from './levels';

export const home: Point = [-1, 0];
export const den: Point = [1, 0];
export const fireRadius = 0.19;
export const altarRadius = 0.24;
export const denRadius = 0.14;
export const tossTime = 0.48;
const dropRadius = 0.74;
const goldSpeed = 0.69;
// Five flames total. Two start on the altar; each of the first three scores
// lights a new one. At 2–2 the last flame is the only route to victory.
const ways: readonly Point[] = [
  [-0.26, 0.58],
  [0.12, -0.49],
  [-0.38, -0.17],
  [0.41, 0.23],
  [0, 0.17],
];
export interface Fire {
  p: Point;
  wait: number;
  launchedFrom?: Point;
}
export interface Birds {
  selected: 'white' | 'gold';
  other: number;
  otherDir: number;
}
export interface Flock extends Birds {
  player: number;
  wolf: number;
  carrying: boolean;
  stolen: boolean;
  goal: Point;
}
export interface Contest extends Flock {
  fires: Fire[];
  next: number;
  taking?: Fire;
  landing?: Point;
  intent: 'seek' | 'steal' | 'deliver' | 'dodge' | 'stun';
  rethink: number;
  wary: number;
}

export function createContest(): Contest {
  return {
    selected: 'white',
    other: -0.24,
    otherDir: 1,
    player: 0,
    wolf: 0,
    carrying: false,
    stolen: false,
    fires: ways.slice(0, 2).map((p) => ({ p, wait: 0 })),
    next: 2,
    intent: 'seek',
    goal: ways[1],
    rethink: 0,
    wary: 0,
  };
}

export function contestSpeed(s: Duel, r: Birds) {
  return r.selected === 'gold' ? goldSpeed : s.level.speed;
}

export function advanceBirds(s: Duel, r: Birds, tick: number) {
  s.clock += tick;
  s.angle = (s.angle + s.dir * contestSpeed(s, r) * tick) % tau;
  r.other = (r.other + r.otherDir * (r.selected === 'gold' ? s.level.speed : goldSpeed) * tick) % tau;
}

export function swapBirds(s: Duel, r: Birds) {
  [s.angle, r.other] = [r.other, s.angle];
  [s.dir, r.otherDir] = [r.otherDir, s.dir];
  r.selected = r.selected === 'gold' ? 'white' : 'gold';
}

export function contestAvatar(s: Duel, _r: Contest) {
  return circle(s.pin ?? s.angle);
}

// Distance to the finite rebound, including a grab at either end of the line.
export function project(a: Point, b: Point, p: Point): { t: number; distance: number } {
  const v = sub(b, a);
  const n = dot(v, v);
  if (n < 0.06) return { t: 0, distance: Infinity };
  const t = clamp(dot(sub(p, a), v) / n);
  return { t, distance: dist(p, mix(a, b, t)) };
}

export function collectible(s: Duel, r: Contest): Fire | undefined {
  if (s.pin === null || s.flight || r.selected !== 'gold' || r.carrying) return;
  const a = circle(s.pin),
    b = circle(s.angle);
  let best: Fire | undefined;
  let min = Infinity;
  for (const fire of r.fires) {
    if (fire.wait > 0) continue;
    const { t, distance } = project(a, b, fire.p);
    if (distance <= fireRadius && t < min) {
      min = t;
      best = fire;
    }
  }
  return best;
}

export function contestCollects(s: Duel, r: Contest) {
  return !!collectible(s, r);
}

export function contestTargets(s: Duel, _r: Contest): Hunter[] {
  const h = s.foes[0];
  if (s.pin === null || s.flight || h.phase === 'stun') return [];
  return project(circle(s.pin), circle(s.angle), h.p).distance <= radius ? [h] : [];
}

function insideField(p: Point): Point {
  const size = Math.hypot(...p);
  return size > dropRadius ? mix([0, 0], p, dropRadius / size) : p;
}

export function tossLanding(s: Duel, r: Contest): Point | undefined {
  if (s.flight) return r.landing;
  if (r.selected !== 'white' || !r.stolen || s.pin === null || !contestTargets(s, r).length) return;
  const start = circle(s.pin);
  const [dx, dy] = sub(circle(s.angle), start);
  const angle = Math.atan2(dy, dx);
  const wolf = s.foes[0].p;
  const occupied = r.carrying ? insideField(start) : r.fires[0]?.p;
  const separation = fireRadius * 2;
  // Follow the strike, bouncing back along the same line at the rim.
  for (const offset of [0, Math.PI]) {
    const [x, y] = circle(angle + offset);
    let p = insideField([wolf[0] + x * 0.8, wolf[1] + y * 0.8]);
    if (dist(p, wolf) < 0.6) continue;
    if (occupied) {
      const gap = dist(p, occupied);
      if (gap < separation) {
        // Ease apart nearby rings as the aim moves past another flame.
        if (gap < 0.001) continue;
        p = insideField(mix(occupied, p, (separation + 0.01) / gap));
        if (dist(p, wolf) < 0.6 || dist(p, wolf) > 0.9 || dist(p, occupied) < separation) continue;
      }
    }
    return p;
  }
  // Both inward diagonals fit inside the field even from the rim. The
  // only other flame cannot cover both, so use the clearer side.
  const inward = Math.atan2(-wolf[1], -wolf[0]);
  const diagonal = (offset: number): Point => {
    const [x, y] = circle(inward + offset);
    return [wolf[0] + x * dropRadius, wolf[1] + y * dropRadius];
  };
  const left = diagonal(Math.PI / 4);
  return occupied && dist(left, occupied) < separation ? diagonal(-Math.PI / 4) : left;
}

export function actContest(s: Duel, r: Contest, key: Command) {
  if (key === 'turn') {
    s.dir *= -1;
    effect(s, 'turn', circle(s.angle));
    return;
  }
  if (s.pin === null) {
    s.pin = s.angle;
    effect(s, 'pin', circle(s.pin));
    if (key === 'pin') return;
  }
  if (key === 'special') {
    swapBirds(s, r);
    effect(s, 'turn', circle(s.angle));
    return;
  }
  // The chosen bird, any pickup, and the target are locked on the same frame.
  r.taking = collectible(s, r);
  r.landing = tossLanding(s, r);
  s.flight = {
    from: circle(s.pin),
    to: circle(s.angle),
    t: 0,
    targets: contestTargets(s, r),
    light: !!r.taking,
  };
  s.pin = null;
  effect(s, 'spring');
}

function drop(r: Contest, p: Point) {
  // Keep dropped lights off the rim so another rebound can collect them.
  r.fires.push({ p: insideField(p), wait: 0.26 });
}

export function impactContest(s: Duel, r: Contest, f: Flight) {
  if (f.targets.length) {
    const h = f.targets[0];
    if (r.carrying) {
      drop(r, f.from);
      recordLoss(s, 'dropped', insideField(f.from));
      say(s, '出手丢火 · 可再次取回', 1.2);
    } else if (r.landing) say(s, '灯火已击飞 · 金乌可取回', 1.2);
    else if (r.stolen) say(s, '紫狼掉火 · 快用金乌接住', 1.2);
    else say(s, '紫狼眩晕', 0.8);
    if (r.landing) {
      r.fires.push({ p: r.landing, wait: tossTime, launchedFrom: h.p });
      r.landing = undefined;
    } else if (r.stolen) drop(r, h.p);
    r.carrying = r.stolen = false;
    h.phase = 'stun';
    h.timer = 2.8;
    r.intent = 'stun';
    r.goal = h.p;
    r.wary = Math.min(2.5, r.wary + 1.25);
    effect(s, 'hit', h.p);
  }
  if (r.taking) {
    r.carrying = true;
    r.fires = r.fires.filter((fire) => fire !== r.taking);
    effect(s, 'shine', r.taking.p);
    r.taking = undefined;
    say(s, '已取火 · 送往左侧灯台', 1.3);
  }
}

function bank(s: Duel, r: Contest, side: 'player' | 'wolf') {
  const ours = side === 'player';
  r[side]++;
  if (!ours) recordLoss(s, 'score', den);
  if (ours) r.carrying = false;
  else r.stolen = false;
  effect(s, ours ? 'shine' : 'steal', ours ? home : den);
  say(s, ours ? '灯火已送达' : '紫狼得分', 1);
  if (r[side] === 3) {
    s.mode = ours ? 'win' : 'loss';
    effect(s, s.mode);
  } else if (r.next < ways.length) {
    r.fires.push({ p: ways[r.next++], wait: 0.6 });
  }
}

function deliver(s: Duel, r: Contest) {
  if (r.carrying && s.pin === null && dist(circle(s.angle), home) <= altarRadius) bank(s, r, 'player');
}

export function landContest(s: Duel, r: Contest, _f: Flight) {
  deliver(s, r);
}

function chooseGoal(s: Duel, r: Contest, h: Hunter) {
  if (r.stolen) {
    r.intent = 'deliver';
    r.goal = den;
    return;
  }
  const p = contestAvatar(s, r);
  let free: Fire | undefined;
  for (const fire of r.fires) {
    if (!fire.wait && (!free || dist(h.p, fire.p) < dist(h.p, free.p))) free = fire;
  }
  // A trailing wolf will give up a nearby flame to cut off our route.
  const steal =
    r.carrying &&
    (!free || r.player > r.wolf || (r.player === r.wolf && dist(h.p, p) < dist(h.p, free.p) + 0.29));
  if (steal) {
    r.intent = 'steal';
    r.goal = s.pin === null ? circle(s.angle + s.dir * contestSpeed(s, r) * 0.6) : p;
  } else {
    r.intent = 'seek';
    r.goal = free?.p ?? r.fires[0]?.p ?? [0, 0];
  }
}

function wolfStep(s: Duel, r: Contest, dt: number) {
  const h = s.foes[0];
  h.timer -= dt;
  r.rethink = Math.max(0, r.rethink - dt);
  r.wary = Math.max(0, r.wary - dt * 0.053);
  if (h.timer > 0 && r.intent !== 'dodge') return;
  if (r.intent !== 'dodge' || h.timer <= 0) {
    h.phase = 'stalk';
    chooseGoal(s, r, h);
    if (s.pin !== null && !r.rethink && (r.wary > 0.55 || r.wolf > r.player)) {
      const a = circle(s.pin),
        b = circle(s.angle);
      const { distance: d, t } = project(a, b, h.p);
      if (d < 0.36 && d > radius) {
        const foot = mix(a, b, t);
        const escape = mix(foot, h.p, 1 + 0.25 / d);
        const goal = mix([0, 0], escape, 1 / Math.max(1, Math.hypot(...escape)));
        if (dist(goal, h.p) > 0.13) {
          r.intent = 'dodge';
          r.goal = goal;
          h.timer = 0.38;
          r.rethink = 2.8;
        }
      }
    }
  }
  const speed = r.intent === 'dodge' ? 0.62 : r.intent === 'steal' ? 0.49 : r.stolen ? 0.21 : 0.26;
  h.p = mix(h.p, r.goal, Math.min(1, (speed * dt) / Math.max(1e-6, dist(h.p, r.goal))));
  if (r.stolen) {
    if (dist(h.p, den) < denRadius) {
      bank(s, r, 'wolf');
      h.timer = 0.68;
      chooseGoal(s, r, h);
    }
    return;
  }
  const grab = r.fires.find((f) => !f.wait && dist(h.p, f.p) <= 0.14);
  const steal = r.carrying && dist(h.p, contestAvatar(s, r)) <= 0.21;
  if (!steal && !grab) return;
  if (steal) {
    r.carrying = false;
    recordLoss(s, 'stolen', h.p);
    say(s, '灯火被抢 · 回弹截住紫狼', 1.1);
    effect(s, 'steal', h.p);
  } else {
    r.fires = r.fires.filter((fire) => fire !== grab);
    effect(s, 'aim', h.p);
  }
  r.stolen = true;
  h.phase = 'stalk';
  h.timer = 0.42;
  chooseGoal(s, r, h);
}

// A launched flame keeps moving during the rest of the bird's rebound.
export function stepToss(s: Duel, r: Contest, dt: number) {
  for (const fire of r.fires) {
    if (!fire.launchedFrom) continue;
    fire.wait = Math.max(0, fire.wait - dt);
    if (!fire.wait) {
      fire.launchedFrom = undefined;
      effect(s, 'shine', fire.p);
    }
  }
}

export function stepContest(s: Duel, r: Contest, dt: number) {
  const tick = dt * (contestCollects(s, r) ? 0.44 : contestTargets(s, r).length ? 0.68 : 1);
  advanceBirds(s, r, tick);
  for (const fire of r.fires) {
    if (!fire.launchedFrom) fire.wait = Math.max(0, fire.wait - tick);
  }
  deliver(s, r);
  if (s.mode === 'play') wolfStep(s, r, tick);
}

export function contestHint(s: Duel, r: Contest): string {
  if (s.mode === 'ready') return '换金乌取火 · 送回左台 · 先得三分';
  if (s.mode === 'win') return '三盏灯已点亮';
  if (s.mode === 'loss') return '紫狼抢先点灯';
  if (s.flight) return r.taking ? '取火中' : '回到鸟影';
  const attack = contestTargets(s, r).length > 0;
  if (r.carrying && attack) return '反击会丢火 · 等一等或换影';
  if (contestCollects(s, r)) return attack ? '一击取火 · 同时击晕紫狼' : '金线碰到灯火 · 拔钉取火';
  if (attack && r.stolen && r.selected === 'white') return '白燕击飞灯火 · 金圈是落点';
  if (s.remaining > 0) return s.notice;
  if (r.carrying) {
    if (r.intent === 'steal') return '紫狼来抢火了 · 换影避开';
    if (s.pin !== null) return '拔钉回鸟影 · 送火到左台';
    return '带火飞到左台 · 可折返抄近路';
  }
  if (attack && r.stolen) return '截住紫狼 · 拔钉打落灯火';
  if (r.stolen && r.selected === 'white') return '瞄准紫狼 · 白燕能击飞灯火';
  if (!r.fires.length && r.stolen) return '最后一盏 · 回弹拦截紫狼';
  if (r.selected === 'white') return '换金乌 · 用实线穿过灯火';
  if (s.pin === null) return '钉住小影 · 拉线取火';
  return '瞄准灯火 · 折返可改变金乌方向';
}
