import {
  advanceBirds,
  altarRadius,
  den,
  denRadius,
  home,
  project,
  swapBirds,
  type Flock,
} from './contest';
import {
  circle,
  clamp,
  dist,
  dot,
  ease,
  effect,
  mix,
  radius,
  say,
  sub,
  type Command,
  type Duel,
  type Hunter,
} from './engine';
import { recordLoss } from './fieldFeedback';
import type { BorrowLevel, Point } from './levels';

// All times for the pass, including the fox's run-up, are real play seconds.
// Coordinates are on the same unit disc as the normal rebound.
export const guardRadius = 0.17;
export const windup = 0.55;
export const handoff = 0.43;
const sweep = 0.83;
const catchRadius = 0.095;
const foxDelay = 0.41;
const foxSpeed = 1.02;

interface Arc {
  pin: Point;
  from: Point;
  via: Point;
  end: Point;
  duration: number;
}
interface Meeting {
  p: Point;
  time: number;
  angle: number;
}
interface Guard {
  from: Point;
  lock: Point;
  eta: number;
  readsTurn: boolean;
}
export interface Pass extends Arc {
  white: Point;
  age: number;
  startDir: number;
  reversedTime: number;
  guard?: Guard;
  catchAt?: Meeting;
  result?: { p: Point; at: number; kind: 'catch' | 'block' | 'fall' | 'devoured' };
}
export interface Relay extends Flock {
  pass?: Pass;
  mistakes: number;
  reversals: number;
  round: number;
  reset: number;
}

export function createRelay(config: NonNullable<BorrowLevel['relay']>): Relay {
  return {
    selected: 'white',
    other: config.gold,
    otherDir: 1,
    player: 0,
    wolf: 0,
    carrying: false,
    stolen: true,
    goal: den,
    mistakes: 0,
    reversals: 0,
    round: 0,
    reset: 0,
  };
}

export function relayTargets(s: Duel, r: Relay): Hunter[] {
  if (s.pin === null || s.flight || r.pass || r.reset || !r.stolen || r.selected !== 'white') return [];
  const wolf = s.foes[0];
  return project(circle(s.pin), circle(s.angle), wolf.p).distance <= radius ? [wolf] : [];
}

export function firePosition(p: Arc, elapsed: number): Point {
  const u = clamp((elapsed - windup) / p.duration);
  return mix(mix(p.from, p.via, u), mix(p.via, p.end, u), u);
}

export function returnToWolf(p: Pass): Point {
  return mix(p.from, den, p.result?.kind === 'block' ? 0.4 : 0.25);
}

// Use the actual moving, finite gold chord. Reversing changes only the future
// angular motion, never the point the fox committed to before the launch.
function meeting(p: Arc, time: number, angle: number): Meeting | undefined {
  if (time < windup + p.duration * 0.14 || time >= windup + p.duration) return;
  const at = firePosition(p, time);
  if (project(p.pin, circle(angle), at).distance <= catchRadius) return { p: at, time, angle };
}

export function forecast(p: Pass, angle: number, dir: number): Meeting | undefined {
  const now = Math.max(0, p.age - windup);
  const start = Math.max(p.age, windup + p.duration * 0.14);
  for (let time = start; time < windup + p.duration; time += 1 / 120) {
    const next = angle + (dir * sweep * (time - windup - now)) / p.duration;
    const hit = meeting(p, time, next);
    if (hit) return hit;
  }
}

export function covered(p: Pass, m: Meeting) {
  const g = p.guard;
  return !!g && m.time >= g.eta && dist(g.lock, m.p) <= guardRadius;
}

export function planPass(s: Duel, r: Relay): Pass | undefined {
  if (r.pass) return r.pass;
  if (s.pin === null || !relayTargets(s, r).length) return;
  const pin = circle(s.pin),
    from = s.foes[0].p;
  const [x, y] = sub(circle(s.angle), pin);
  const n = Math.hypot(x, y);
  // Deflect across the white strike toward the side occupied by the sunbird.
  const normal: Point = [-y / n, x / n];
  const side = dot(sub(circle(r.other), from), normal) > 0 ? 1 : -1;
  const end: Point = [normal[0] * side * 0.79, normal[1] * side * 0.79];
  const mid = mix(from, end, 0.5);
  const p: Pass = {
    pin,
    from,
    end,
    white: circle(s.angle),
    via: [mid[0] - (x / n) * 0.21, mid[1] - (y / n) * 0.21],
    age: 0,
    duration: s.level.relay?.flight ?? 2.35,
    startDir: r.otherDir,
    reversedTime: 0,
  };
  const fox = s.foes[1];
  p.catchAt = forecast(p, r.other, r.otherDir);
  if (fox?.hp) {
    const readsTurn = r.reversals >= 2;
    const target = readsTurn ? forecast(p, r.other, -r.otherDir) : p.catchAt;
    const lock = target?.p ?? end;
    p.guard = { from: fox.p, lock, eta: foxDelay + dist(lock, fox.p) / foxSpeed, readsTurn };
  }
  return p;
}

export function actRelay(s: Duel, r: Relay, key: Command) {
  if (r.reset) return;
  if (s.flight) {
    if (r.pass ? key === 'turn' : s.flight.t > 0.12) s.queued = key;
    return;
  }
  if (r.pass && (key !== 'turn' || r.pass.result)) return;
  if (key === 'turn') {
    s.dir *= -1;
    if (r.pass) r.pass.catchAt = forecast(r.pass, s.angle, s.dir);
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
  const p = planPass(s, r);
  r.pass = p;
  s.flight = {
    from: circle(s.pin),
    to: circle(s.angle),
    targets: p ? [s.foes[0]] : [],
    t: 0,
    light: false,
  };
  if (p?.guard) {
    const fox = s.foes[1];
    fox.phase = 'aim';
    fox.lock = p.guard.lock;
    fox.from = fox.p;
    effect(s, 'aim');
  }
  s.pin = null;
  s.remaining = 0;
  effect(s, 'spring');
}

export function landRelay(s: Duel, r: Relay) {
  if (r.pass) {
    swapBirds(s, r);
    r.stolen = false;
    s.pin = Math.atan2(r.pass.pin[1], r.pass.pin[0]);
  } else deliver(s, r);
}

function score(s: Duel, r: Relay, team: 'player' | 'wolf') {
  const ours = team === 'player';
  r[team]++;
  if (!ours) recordLoss(s, 'score', den);
  r.stolen = r.carrying = false;
  effect(s, ours ? 'shine' : 'steal', ours ? home : den);
  if (r[team] === 3) {
    s.mode = ours ? 'win' : 'loss';
    effect(s, s.mode);
  } else {
    r.reset = 0.92;
    say(s, ours ? '灵火归台' : '对方点灯', r.reset);
  }
}

function deliver(s: Duel, r: Relay) {
  if (r.carrying && s.pin === null && dist(circle(s.angle), home) <= altarRadius) score(s, r, 'player');
}

// Each point starts a fresh possession. Vary the wing and approach so one
// memorised release time cannot play the whole match. Fox memory survives.
function nextRound(s: Duel, r: Relay) {
  const i = ++r.round;
  const side = i % 2 ? -1 : 1;
  r.stolen = true;
  r.selected = 'white';
  r.goal = den;
  s.pin = Math.PI + side * (i === 2 ? 0.39 : 0.14);
  s.angle = -side * [0, 1.26, 1.67, 1.12, 1.42][i];
  s.dir = side;
  const [angle, dir] = s.level.relay!.receivers[i - 1];
  r.other = angle;
  r.otherDir = dir;
  const [wolf, fox] = s.foes;
  wolf.p = [-0.24 + 0.045 * i, side * (i === 2 ? 0.43 : 0.26)];
  wolf.phase = 'stalk';
  wolf.timer = 0.42;
  if (fox) {
    fox.phase = 'stalk';
    fox.p = [-0.36, -side * 0.4];
  }
  effect(s, 'aim', wolf.p);
}

export function stepPass(s: Duel, r: Relay, p: Pass, dt: number) {
  const [wolf, fox] = s.foes;
  p.age += dt;
  if (p.result) {
    const { at, kind } = p.result;
    if (kind !== 'catch') {
      const rush = ease(clamp((p.age - at) / handoff));
      wolf.p = mix(p.from, returnToWolf(p), rush);
    }
    if (p.age - at < handoff) return;
    r.pass = undefined;
    if (fox) fox.phase = 'rest';
    if (kind === 'catch') {
      r.carrying = true;
      s.pin = null;
      wolf.timer = 1.7;
      r.goal = home;
      effect(s, 'shine', circle(s.angle));
      say(s, Math.sin(s.angle) * s.dir < 0 ? '接住了 · 折返抄近路回左台' : '凌空接住 · 送回左台', 1.05);
      if (!s.finale) deliver(s, r);
    } else {
      r.stolen = true;
      wolf.phase = 'stalk';
      r.mistakes++;
      swapBirds(s, r);
      say(s, kind === 'block' ? '白狐截火 · 留意红爪' : '灵火落地 · 紫狼收回', 1.25);
    }
    return;
  }
  const g = p.guard;
  if (g) {
    const u = clamp((p.age - foxDelay) / Math.max(0.001, g.eta - foxDelay));
    fox.phase = u === 0 ? 'aim' : u < 1 ? 'dash' : 'rest';
    fox.p = u === 1 ? g.lock : mix(g.from, g.lock, ease(u));
  }
  const tick = (Math.max(0, p.age - windup) - Math.max(0, p.age - dt - windup)) / p.duration;
  if (s.dir !== p.startDir) p.reversedTime += tick;
  s.angle += s.dir * sweep * tick;
  r.other += r.otherDir * s.level.speed * tick;
  const hit = p.catchAt;
  if (p.age < (hit?.time ?? p.duration + windup)) return;
  if (hit) s.angle = hit.angle;
  const kind = hit ? (covered(p, hit) ? 'block' : 'catch') : 'fall';
  p.result = { p: hit?.p ?? p.end, at: p.age, kind };
  if (!s.finale && kind !== 'catch') recordLoss(s, kind, p.result.p);
  r.reversals = p.reversedTime > (0.5 * (p.age - windup)) / p.duration ? r.reversals + 1 : 0;
  effect(s, kind === 'catch' ? 'shine' : kind === 'block' ? 'steal' : 'miss', p.result.p);
}

function follow(h: Hunter, target: Point, speed: number, dt: number) {
  h.p = mix(h.p, target, Math.min(1, (speed * dt) / Math.max(0.001, dist(h.p, target))));
}

export function stepRelay(s: Duel, r: Relay, dt: number) {
  if (r.reset) {
    r.reset = Math.max(0, r.reset - dt);
    if (!r.reset) nextRound(s, r);
    return;
  }
  if (r.pass) return stepPass(s, r, r.pass, dt);
  const tick = dt * (relayTargets(s, r).length ? 0.44 : 1);
  advanceBirds(s, r, tick);
  deliver(s, r);
  if (s.mode !== 'play' || r.reset) return;
  const [wolf, fox] = s.foes;
  if (fox) {
    fox.phase = 'stalk';
    const gold = circle(r.selected === 'white' ? r.other : s.angle);
    fox.lock = mix(wolf.p, gold, 0.5);
    follow(fox, mix([0, 0], gold, 0.64), 0.26, tick);
  }
  wolf.timer = Math.max(0, wolf.timer - tick);
  if (wolf.timer > 0) return;
  wolf.phase = 'stalk';
  if (r.stolen) {
    follow(wolf, den, s.level.relay!.wolfSpeed, tick);
    if (dist(wolf.p, den) <= denRadius) score(s, r, 'wolf');
  } else if (r.carrying) {
    const player = circle(s.pin ?? s.angle);
    r.goal = s.pin === null ? circle(s.angle + s.dir * 0.32) : player;
    follow(wolf, r.goal, 0.48, tick);
    if (dist(wolf.p, player) < 0.19) {
      r.carrying = false;
      r.stolen = true;
      r.mistakes++;
      recordLoss(s, 'stolen', wolf.p);
      r.goal = den;
      wolf.timer = 0.5;
      say(s, '紫狼夺回灵火', 1);
      effect(s, 'steal', wolf.p);
    }
  }
}

export function relayHint(s: Duel, r: Relay) {
  if (s.mode === 'ready') return s.foes[1] ? '红爪封接火点 · 诱它扑空' : '白燕击火 · 金乌接力 · 先送三盏';
  if (s.mode === 'win') return '三盏灵火归台';
  if (s.mode === 'loss') return '对方抢先点灯';
  const p = r.pass;
  if (p?.result) return { catch: '金乌接住了', block: '白狐截火', fall: '灵火落地', devoured:'无相吞火' }[p.result.kind];
  if (p) {
    if (s.flight) return p.guard ? '红爪锁定 · 金乌接应' : '金乌接应';
    const m = p.catchAt;
    if (m && covered(p, m)) return '红爪封住接火点';
    if (m) return p.guard && m.time < p.guard.eta ? '金乌能抢先接火' : '金线将接住灵火';
    return '金线会错过 · 试试折返';
  }
  if (s.remaining > 0) return s.notice;
  if (r.carrying) return s.pin !== null ? '拔钉 · 飞回左台' : '送火回左台 · 折返可抄近路';
  if (s.flight) return '回到鸟影';
  if (r.selected === 'gold') return '调好金乌方向 · 换白燕出击';
  if (s.pin === null) return '钉住小影 · 瞄准紫狼';
  const plan = planPass(s, r);
  if (plan) {
    if (!plan.catchAt && !forecast(plan, r.other, -r.otherDir)) return '金线够不到 · 调方向或等下一圈';
    if (!plan.catchAt) return '拔钉后让金乌折返接火';
    if (plan.guard?.readsTurn) return '白狐在防折返 · 看准红爪';
    if (plan.guard && plan.catchAt.time < plan.guard.eta) return '白狐来不及 · 可抢先接火';
    if (plan.guard) return '红爪预判接火点 · 拔钉后锁定';
    return '白燕拔钉 · 金线凌空接火';
  }
  if (r.reversals >= 2 && s.foes[1]?.hp) return '白狐在防折返';
  if (!s.foes[1] && r.round === 2 && r.otherDir === 1) return '可提前换金乌折返，再换回白燕';
  return '让白燕的实线扫过紫狼';
}
