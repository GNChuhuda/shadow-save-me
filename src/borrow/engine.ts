import type { BorrowLevel, Point, Kind } from './levels';
import { recordLoss, type FieldLoss } from './fieldFeedback';
import { actFinale, initFinale, stepFinale, finaleHint, finaleTargets, type Finale } from './finale';
import {
  actWeave, initWeave, impactWeave, stepWeave, ageWeave, weaveTargets, weaveHint, type Weave,
} from './weave';
import {
  actRelay, createRelay, landRelay, relayHint, relayTargets, stepRelay, type Relay,
} from './relay';
import {
  actContest,
  contestAvatar,
  contestHint,
  contestTargets,
  createContest,
  impactContest,
  landContest,
  stepContest,
  stepToss,
  type Contest,
} from './contest';
import {
  createTrick,
  trickHint,
  stepTrick,
  echo,
  observeTrick,
  trickTargets,
  springMemory,
  type Trick,
} from './deception';

export type Phase = 'stalk' | 'aim' | 'dash' | 'rest' | 'stun';
export interface Hunter {
  kind: Kind;
  hp: number;
  p: Point;
  phase: Phase;
  timer: number;
  from: Point;
  lock: Point;
  last: number;
}
export type Command = 'pin' | 'turn' | 'special';
export type Effect =
  'turn' | 'pin' | 'aim' | 'shine' | 'hit' | 'hurt' | 'steal' | 'spring' | 'miss' | 'win' | 'loss' | 'break';
export interface Flight {
  from: Point;
  to: Point;
  t: number;
  targets: Hunter[];
  light: boolean;
}
export interface Duel {
  finale?: Finale;
  weave?: Weave;
  relay?: Relay;
  contest?: Contest;
  trick?: Trick;
  level: BorrowLevel;
  mode: 'ready' | 'play' | 'win' | 'loss';
  life: number;
  losses: FieldLoss[];
  time: number;
  clock: number;
  angle: number;
  dir: number;
  pin: number | null;
  light: boolean;
  foes: Hunter[];
  invincible: number;
  flight: Flight | null;
  queued: Command | null;
  notice: string;
  remaining: number;
  bursts: { at: Point; t: number; effect: Effect }[];
  sounds: Effect[];
}

export const tau = Math.PI * 2;
export const radius = 0.245,
  reach = 0.31,
  aimTime = 1.35,
  dashTime = 0.32,
  flyTime = 0.31;
export const circle = (a: number): Point => [Math.cos(a), Math.sin(a)];
export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const ease = (t: number) => t * t * (3 - 2 * t);
export const mix = (a: Point, b: Point, k: number): Point => [
  a[0] + k * (b[0] - a[0]),
  a[1] + k * (b[1] - a[1]),
];
export const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
export const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
export const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const avatar = (s: Duel) => (s.contest ? contestAvatar(s, s.contest) : circle(s.pin ?? s.angle));
export const shield = (h: Hunter) => h.hp === 1 && h.phase !== 'rest';
export const lamp = (s: Duel) =>
  s.level.light ? (s.level.light.start + s.clock * s.level.light.speed) % tau : 0;
export const inLight = (s: Duel, a: number) =>
  !!s.level.light && Math.cos(a - lamp(s)) >= Math.cos(s.level.light.width);
export const seconds = (s: Duel) => Math.max(1, Math.ceil(s.time));

export function createDuel(level: BorrowLevel): Duel {
  const s: Duel = {
    level,
    relay: level.relay ? createRelay(level.relay) : undefined,
    contest: level.number === 23 ? createContest() : undefined,
    trick: level.number === 24 ? createTrick() : undefined,
    mode: 'ready',
    time: 0,
    clock: 0,
    life: 3,
    losses: [],
    angle: level.relay ? -1.45 : 3.82,
    pin: level.number === 24 ? null : level.relay ? Math.PI : 2.42,
    dir: 1,
    light: false,
    invincible: 0,
    flight: null,
    queued: null,
    notice: '',
    remaining: 0,
    bursts: [],
    sounds: [],
    foes: level.pack.map((h) => ({
      kind: h.kind,
      hp: h.hp,
      p: h.at,
      from: h.at,
      lock: h.at,
      phase: 'stalk',
      timer: h.delay,
      last: 0,
    })),
  };
  if (level.weave) s.weave = initWeave(s);
  if (level.number >= 29) s.finale = initFinale(s);
  return s;
}

// Work on a unit circle. Projecting both the slash and the hit discs into
// the same ellipse keeps the preview exact on portrait and landscape screens.
export function targets(s: Duel): Hunter[] {
  if (s.pin === null || s.flight) return [];
  if (s.finale) return finaleTargets(s, s.finale);
  if (s.weave) return weaveTargets(s, s.weave);
  if (s.relay) return relayTargets(s, s.relay);
  if (s.contest) return contestTargets(s, s.contest);
  if (s.trick) return trickTargets(s, s.trick);
  const a = avatar(s),
    v = sub(circle(s.angle), a),
    n = dot(v, v);
  if (n < 0.06) return [];
  return s.foes.filter((h) => {
    if (!h.hp || h.phase === 'stun' || h.phase === 'dash' || (shield(h) && !s.light)) return false;
    return dist(h.p, mix(a, circle(s.angle), clamp(dot(sub(h.p, a), v) / n))) <= radius;
  });
}

export function effect(s: Duel, e: Effect, p?: Point) {
  if (p) s.bursts.push({ effect: e, at: p, t: 0 });
  s.sounds.push(e);
}
export function say(s: Duel, message: string, duration: number) {
  s.notice = message;
  s.remaining = duration;
}
function charge(s: Duel) {
  if (s.light || s.pin === null || !(inLight(s, s.pin) || inLight(s, s.angle))) return;
  s.light = true;
  effect(s, 'shine', avatar(s));
  say(s, '借到灯光 · 此次可破盾', 1.2);
}
export function act(s: Duel, key: Command) {
  if (s.mode === 'ready') {
    if (key === 'pin') s.mode = 'play';
    return;
  }
  if (s.mode !== 'play') return;
  if (s.finale) return actFinale(s, s.finale, key);
  if (s.relay) return actRelay(s, s.relay, key);
  if (s.flight) {
    if (s.flight.t > 0.12) s.queued = key;
    return;
  }
  if (s.weave) return actWeave(s, s.weave, key);
  if (s.contest) return actContest(s, s.contest, key);
  if (key === 'special') {
    if (s.trick) echo(s, s.trick);
    return;
  }
  if (s.trick) observeTrick(s, s.trick, key);
  if (key === 'turn') {
    s.dir = -s.dir;
    effect(s, 'turn', circle(s.angle));
    say(s, '白鸟折返', 0.45);
    return;
  }
  if (s.pin === null) {
    s.pin = s.angle;
    s.remaining = 0;
    effect(s, 'pin', avatar(s));
    charge(s);
    return;
  }
  const hits = targets(s);
  s.flight = { from: avatar(s), to: circle(s.angle), t: 0, targets: hits, light: s.light };
  s.pin = null;
  s.light = false;
  effect(s, 'spring');
}

function fly(s: Duel, f: Flight, dt: number) {
  const before = f.t;
  f.t += dt;
  if (s.trick) springMemory(s.trick, f, dt);
  // Resolve the frozen preview on impact, never against a later hunter position.
  if (before < flyTime * 0.51 && f.t >= flyTime * 0.51) {
    if (s.weave) impactWeave(s, s.weave, f);
    else if (s.relay) {
      if (f.targets.length) {
        const wolf = f.targets[0];
        wolf.phase = 'stun';
        effect(s, 'hit', wolf.p);
      }
    } else if (s.contest) impactContest(s, s.contest, f);
    else {
      for (const h of f.targets) {
        h.hp--;
        h.last = s.dir;
        h.phase = 'stun';
        h.timer = 0.96;
        effect(s, 'hit', h.p);
      }
      if (f.targets.length) say(s, f.targets.length > 1 ? '一线双击！' : '反击命中', 0.87);
    }
  }
  if (f.t < flyTime) return;
  s.flight = null;
  if (s.relay) landRelay(s, s.relay);
  else if (s.contest) landContest(s, s.contest, f);
  else if (!s.weave && !s.foes.some((h) => h.hp)) {
    s.mode = 'win';
    effect(s, 'win');
    return;
  }
  if (s.queued) {
    const key = s.queued;
    s.queued = null;
    act(s, key);
  }
}
const wolf = (h: Hunter) => h.kind === 'wolf';
function detect(s: Duel, h: Hunter) {
  const a = wolf(h) ? s.angle : (s.pin ?? s.angle);
  if (h.phase === 'stalk') {
    // Each pursuer flanks the direction that hit it last. The wolf watches
    // the bird even if the little shadow is pinned on the other side.
    const lead = s.pin === null || wolf(h) ? a + s.dir * 0.55 : a;
    const side = h.last * (h.hp === 1 ? 0.55 : 0.45) || (wolf(h) ? -0.42 : 0);
    const d = wolf(h) ? 0.39 : 0.33;
    return [d * Math.cos(lead) + side * Math.sin(lead), d * Math.sin(lead) - side * Math.cos(lead)] as Point;
  }
  return h.phase === 'rest' ? mix([0, 0], h.lock, 0.48) : ([0, 0] as Point);
}

// Hunter timers and the bird advance on the same clock, even in slow motion.
export function strikeIn(h: Hunter) {
  return h.timer + (h.phase === 'aim' ? dashTime : 0);
}
function hunterTarget(s: Duel, h: Hunter, left: number) {
  const to = s.angle + s.dir * s.level.speed * left;
  return circle(wolf(h) ? to : (s.pin ?? to));
}
export function hunterRisk(s: Duel, h: Hunter, left: number) {
  return s.invincible <= left && dist(hunterTarget(s, h, left), h.lock) < reach;
}

function strike(s: Duel, h: Hunter) {
  h.p = h.lock;
  if (hunterRisk(s, h, 0)) {
    const at = hunterTarget(s, h, 0);
    s.life--;
    recordLoss(s, wolf(h) ? 'wolf' : 'fox', at);
    s.invincible = 1.12;
    effect(s, wolf(h) ? 'steal' : 'hurt', at);
    if (wolf(h)) {
      s.dir = -s.dir;
      say(s, '鸟影被抢 · 白鸟折返', 1.22);
    } else say(s, '小影受伤', 0.92);
    h.phase = 'stun';
    h.timer = 0.96;
    if (!s.life) {
      s.mode = 'loss';
      effect(s, 'loss');
    }
  } else {
    h.phase = 'rest';
    h.timer = wolf(h) ? 3.15 : 3.65;
    effect(s, 'miss', h.lock);
    say(s, (wolf(h) ? '紫狼' : '赤狐') + '扑空 · 可反击', 0.95);
  }
}
function follow(s: Duel, h: Hunter, dt: number) {
  if (!h.hp) return;
  h.timer -= dt;
  if (h.phase === 'dash') h.p = mix(h.from, h.lock, ease(clamp(1 - h.timer / dashTime)));
  else if (h.phase !== 'aim') {
    const k = h.phase === 'stalk' ? 2.7 : h.phase === 'rest' ? 3.4 : 1.9;
    h.p = mix(h.p, detect(s, h), 1 - Math.exp(-dt * k));
  }
  if (h.timer > 1e-8) return;
  if (h.phase === 'stalk') {
    h.phase = 'aim';
    h.timer = aimTime;
    h.from = h.p;
    const target = s.angle + s.dir * s.level.speed * (aimTime + dashTime);
    h.lock = circle(wolf(h) ? target : (s.pin ?? target));
    effect(s, 'aim');
  } else if (h.phase === 'aim') {
    h.phase = 'dash';
    h.timer = dashTime;
  } else if (h.phase === 'dash') strike(s, h);
  else {
    h.phase = 'stalk';
    h.timer = wolf(h) ? 2.24 : h.hp >= 3 ? 2.85 : 2.05;
  }
}
function step(s: Duel, dt: number) {
  for (const b of s.bursts) b.t += dt;
  if (s.bursts[0]?.t > 0.76) s.bursts = s.bursts.filter((b) => b.t <= 0.76);
  if (s.weave) ageWeave(s.weave, dt, s.mode !== 'play' || s.weave.reset > 0);
  if (s.mode !== 'play') return;
  s.time += dt;
  if (s.finale) return stepFinale(s, s.finale, dt);
  if (s.contest) stepToss(s, s.contest, dt);
  if (s.flight) {
    fly(s, s.flight, dt);
    return;
  }
  s.remaining -= dt;
  if (s.weave) return stepWeave(s, s.weave, dt);
  if (s.relay) return stepRelay(s, s.relay, dt);
  if (s.contest) return stepContest(s, s.contest, dt);
  if (s.trick) return stepTrick(s, s.trick, dt);
  const speed = targets(s).length ? 0.42 : 1;
  const tick = dt * speed;
  s.clock += tick;
  s.angle = (s.angle + s.dir * s.level.speed * tick) % tau;
  s.invincible = Math.max(0, s.invincible - tick);
  charge(s);
  for (const h of s.foes) {
    follow(s, h, tick);
    if (!s.life) break;
  }
}
export function advance(s: Duel, seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0 || s.mode === 'ready') return;
  for (let left = seconds; left > 1e-8; left -= 1 / 120) step(s, Math.min(left, 1 / 120));
}

export function hint(s: Duel, trail = true): string {
  if (s.finale) return finaleHint(s, s.finale, trail);
  if (s.weave) return weaveHint(s, s.weave, trail);
  if (s.relay) return relayHint(s, s.relay);
  if (s.contest) return contestHint(s, s.contest);
  if (s.trick) return trickHint(s, s.trick);
  if (s.mode === 'ready')
    return s.level.light ? '赤狐追你 · 紫狼抢鸟影 · 青灯可破盾' : '小影已钉住 · 等金线变青，拔钉反击';
  if (s.mode !== 'play') return s.mode === 'win' ? '反猎成功' : '小影被捕';
  const hits = targets(s);
  if (hits.length > 1) return '一线双击 · 快拔钉';
  if (hits.length) return '青线穿过' + (wolf(hits[0]) ? '紫狼' : '赤狐') + ' · 拔钉反击';
  if (s.flight) return s.flight.targets.length ? '回弹反击' : '回到鸟影';
  const locks = s.foes
    .filter((h) => h.hp && (h.phase === 'aim' || h.phase === 'dash'))
    .sort((a, b) => strikeIn(a) - strikeIn(b));
  const aim = locks.find((h) => hunterRisk(s, h, strikeIn(h)));
  if (aim) {
    if (wolf(aim)) return '紫狼锁定鸟影 · 折返躲避';
    return s.pin === null ? '赤狐预判落点 · 钉住或折返' : '赤狐锁定小影 · 拔钉躲避';
  }
  if (locks.length) return '已避开锁定的落点';
  if (s.remaining > 0) return s.notice;
  if (s.foes.some((h) => h.hp && h.phase === 'rest'))
    return s.pin === null ? '猎手扑空了 · 钉住准备反击' : '猎手露出破绽 · 调整回弹线';
  if (s.light) return '已借青灯 · 回弹可破盾';
  if (s.foes.some(shield)) return s.level.light ? '让鸟影或影钉碰到青灯破盾' : '狐盾升起 · 诱它扑空再反击';
  if (s.foes.some((h) => h.last === s.dir && h.hp)) return '猎手绕到后方 · 试试折返';
  return s.pin === null ? '钉住小影，拉开回弹线' : '等金线穿过猎手的影子';
}
