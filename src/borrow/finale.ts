import { actRelay, landRelay, relayTargets, stepPass, firePosition, windup, relayHint } from './relay';
import { advanceBirds, contestSpeed, project, swapBirds, type Birds } from './contest';
import {
  circle,
  clamp,
  dist,
  ease,
  effect,
  flyTime,
  mix,
  say,
  type Command,
  type Duel,
  type Hunter,
} from './engine';
import { crossing, inNet } from './weave';
import type { Beacon } from './beacons';
import type { Point } from './levels';
import { mirror, recordShadow, replayShadow, type EchoHistory } from './mirror';

export type Stage = 0 | 1 | 2 | 3;
export type Chord = { a: Point; b: Point };
export type Seam = Chord & { left: number };
export type Blade = Seam & { black?: boolean };
export type DamageKind =
  | 'wolf'
  | 'slash'
  | 'eye'
  | 'claw'
  | 'feather'
  | 'devoured'
  | 'block'
  | 'fall'
  | 'stealTimeout'
  | 'lightTimeout'
  | 'mirrorSlash'
  | 'mirrorNet'
  | 'recoil'
  | 'eclipse';
export type Wound = { kind: DamageKind; phase: Stage; at: number; p: Point; wave: number };
export const delay = 3;
export const slashRadius = 0.145;
export const clawRadius = 0.31;
export const featherRadius = 0.38;
export const titles = ['借刃', '万影围猎', '吞火之夜', '三步后的我'];
export const sockets = [Math.PI, -1.07, 1.07];
export const opening = 1.25;
export const morphTime = 2.3;
export const endTime = 3.4;
const eyeEndTime = 1.65;

export interface Finale extends Birds {
  phase: Stage;
  wave: number;
  armor: number;
  double: boolean;
  clean: boolean;
  elapsed: number;
  transition: number;
  intro: number;
  ending: number;
  rest: number;
  blades: Blade[];
  wounds: Wound[];
  wall?: Seam;
  net?: { p: Point; left: number };
  lure?: { p: Point; left: number };
  lights: Beacon[];
  attack: 'claw' | 'feather' | 'feint' | 'devour' | null;
  target: Point | null;
  strike: number;
  timer: number;
  turns: number;
  early: number;
  pattern: number;
  previous?: Point;
  repeat: number;
  raid: number;
  raidTarget: number;
  lampLostAt?: number;
  hunger: number;
  round: number;
  core: Point;
  bound: number;
  echo: EchoHistory;
}
export function initFinale(s: Duel): Finale {
  const f: Finale = {
    phase: s.level.number === 29 ? 0 : 1,
    wave: 1,
    armor: 3,
    double: false,
    clean: true,
    elapsed: 0,
    transition: 0,
    intro: 0,
    ending: 0,
    rest: 0,
    blades: [],
    wounds: [],
    selected: 'white',
    other: -3.05,
    otherDir: 1,
    lights: [],
    attack: null,
    target: null,
    strike: 0,
    timer: 0,
    turns: 0,
    early: 0,
    pattern: 0,
    repeat: 0,
    raid: 0,
    raidTarget: -1,
    hunger: 0,
    round: 0,
    core: [0, 0],
    bound: 0,
    echo: mirror(),
  };
  enter(s, f);
  return f;
}
function enter(s: Duel, f: Finale) {
  s.pin = -1.67;
  s.angle = 0.08;
  s.dir = 1;
  s.clock = 0;
  s.remaining = s.invincible = 0;
  s.flight = s.queued = null;
  s.relay = undefined;
  f.attack = f.target = null;
  f.blades = [];
  f.wall = f.lure = f.net = undefined;
  f.timer = f.strike = f.transition = f.rest = f.elapsed = 0;
  f.round = 0;
  f.turns = f.early = f.pattern = f.repeat = 0;
  f.previous = undefined;
  f.selected = 'white';
  f.otherDir = 1;
  f.other = -3.05;
  for (const h of s.foes) {
    h.hp = 0;
    h.last = 0;
    h.phase = 'stalk';
    h.timer = 0;
  }
  if (!f.phase) {
    const [wolf, fox] = s.foes;
    if (f.wave === 1)
      f.lights = [
        { p: [0.67, 0.1], out: null },
        { p: [-0.56, -0.45], out: null },
        { p: [0.16, 0.67], out: null },
      ];
    if (f.wave !== 2) {
      wolf.hp = 2;
      wolf.p = wolf.from = s.level.pack[0].at;
      wolf.lock = [0.94, 0.1];
      wolf.timer = s.level.pack[0].delay;
      wolf.phase = 'aim';
    }
    if (f.wave !== 1) {
      fox.hp = 2;
      fox.p = fox.from = s.level.pack[1].at;
      fox.lock = [-0.32, -0.19];
      fox.timer = 1.2;
    }
    if (f.wave === 2) {
      s.pin = -0.6;
      s.angle = 1.2;
      f.other = -2.6;
    }
    if (f.wave === 3) {
      s.pin = -1.25;
      f.other = -1.65;
    }
  } else if (f.phase === 1) {
    f.armor = 3;
    f.timer = 1.8;
  } else if (f.phase === 2) {
    f.lights = sockets.map((a) => ({ p: circle(a), out: 10 }));
    f.hunger = 6.7;
    f.raid = 11.4;
    f.raidTarget = -1;
    f.lampLostAt = undefined;
    f.round = 0;
    nextEmber(s, f);
  } else {
    f.lights = [];
    f.core = [0.12, -0.14];
    f.echo = mirror();
    f.bound = 0;
    f.timer = 13.5;
    s.pin = -1.36;
    f.other = -3.3;
    recordShadow(s, f.echo);
  }
}

export function retryStage(s: Duel) {
  const f = s.finale;
  if (!f || f.phase < 2) return;
  s.mode = 'ready';
  s.life = 3;
  f.wounds = [];
  s.bursts = [];
  s.sounds = [];
  f.clean = false;
  f.intro = 1;
  f.ending = 0;
  enter(s, f);
}
export function finaleStar(s: Duel, f: Finale) {
  return f.phase === 0 ? f.double : f.clean && s.life === 3;
}
export function progressLeft(f: Finale) {
  if (f.phase === 0) return f.wave;
  if (f.phase === 1) return f.armor;
  if (f.phase === 2) return f.lights.filter((l) => l.out !== null).length;
  return f.ending ? 0 : f.bound ? 1 : f.echo.wall ? 2 : 3;
}
export function busy(f: Finale) {
  return f.transition > 0 || f.rest > 0 || f.ending > 0 || f.intro < 1;
}
export function body(s: Duel) {
  return s.flight
    ? mix(s.flight.from, s.flight.to, ease(clamp(s.flight.t / flyTime)))
    : circle(s.pin ?? s.angle);
}
export function hurt(s: Duel, f: Finale, p: Point, msg: string, cause: DamageKind) {
  if (s.mode !== 'play' || s.invincible > 0 || busy(f)) return;
  f.clean = false;
  s.invincible = 1.12;
  s.life--;
  // Only record a confirmed loss of life. A kill or phase change can replace the notice immediately.
  f.wounds.push({ kind: cause, phase: f.phase, at: s.time, p, wave: f.wave });
  effect(s, 'hurt', p);
  say(s, msg, 1.08);
  if (!s.life) {
    s.mode = 'loss';
    effect(s, 'loss');
  }
}
function stageClear(s: Duel, f: Finale) {
  f.attack = f.target = null;
  f.strike = 0;
  s.flight = s.queued = null;
  effect(s, 'break', f.phase === 3 ? f.core : [0, -0.48]);
  if (!f.phase || f.phase === 3) {
    f.ending = 0.001;
  } else f.transition = 0.001;
}
export function cutPoint(s: Duel, f: Finale) {
  const wall = f.phase === 3 ? f.echo.wall : f.wall;
  if (!wall || s.pin === null || f.selected !== 'gold') return null;
  return crossing(wall, circle(s.pin), circle(s.angle))?.p ?? null;
}
export function finishing(s: Duel, f: Finale) {
  return (
    f.phase === 3 &&
    f.bound > 0 &&
    s.pin !== null &&
    f.selected === 'white' &&
    project(circle(s.pin), circle(s.angle), f.core).distance < 0.24
  );
}
export function finaleTargets(s: Duel, f: Finale): Hunter[] {
  if (s.pin === null || busy(f)) return [];
  if (f.phase === 2) return [...relayTargets(s, s.relay!), ...(raidHit(s, f) ? [s.foes[2]] : [])];
  const p = cutPoint(s, f);
  if (!f.phase && p) return s.foes.filter((h) => h.hp && (h.kind !== 'fox' || h.last) && inNet(h.p, p));
  return [];
}
export function goldReady(s: Duel, f: Finale) {
  const p = cutPoint(s, f);
  return !!p && !!f.lure && inNet(p, f.core) && dist(f.core, f.lure.p) < 0.18;
}
export function baitPoint(s: Duel, f: Finale): Point | undefined {
  const wall = f.phase === 3 ? f.echo.wall : f.wall;
  if (!wall || f.bound) return;
  const spot = cutPoint(s, f) ?? mix(wall.a, wall.b, 0.5 + 0.14 * Math.cos(s.angle));
  return mix(spot, mix(wall.a, wall.b, 0.5), 0.26);
}
function bait(s: Duel, f: Finale) {
  const p = baitPoint(s, f);
  if (!p) return;
  if (!f.phase) {
    const fox = s.foes[1];
    if (!fox.hp || fox.last) return;
    fox.from = fox.p;
    fox.lock = p;
    fox.timer = 0.73;
    fox.phase = 'dash';
    fox.last = 1;
  } else if (f.phase !== 3) return;
  f.lure = { p, left: f.phase === 3 ? 3.1 : 2.25 };
  effect(s, 'shine', p);
}
export function recoilRisk(s: Duel, f: Finale) {
  if (f.phase !== 3 || f.bound || !f.echo.wall || f.selected !== 'white' || s.pin === null) return false;
  const from = circle(s.pin),
    to = circle(s.angle);
  return dist(from, to) >= 0.25 && project(from, to, f.core).distance < 0.14;
}

function release(s: Duel, f: Finale, from: Point, to: Point) {
  const white = f.selected === 'white',
    cut = cutPoint(s, f);
  const chord = { a: from, b: to };
  if (f.phase === 3) {
    if (white && finishing(s, f)) {
      effect(s, 'spring', f.core);
      stageClear(s, f);
      return;
    }
    if (!white && cut && goldReady(s, f)) {
      f.bound = 5.6;
      f.core = cut;
      f.net = { p: cut, left: f.bound };
      f.lure = undefined;
      f.echo.wall = undefined;
      effect(s, 'hit', cut);
    } else if (white) {
      if (recoilRisk(s, f)) {
        hurt(s, f, f.core, '核心反震 · 先借黑墙收网', 'recoil');
      }
      f.wall = { ...chord, left: 3 };
    } else if (!cut) {
      if (f.echo.wall) {
        say(s, '让金线穿过黑墙', 0.8);
        return;
      }
      say(s, '换白燕织墙 · 等分身复制', 0.8);
      return;
    } else {
      f.net = { p: cut, left: 0.8 };
      say(s, '核心还没到交点', 0.86);
    }
    f.echo.actions.push({ at: f.elapsed, kind: white ? 'wall' : 'net', ...chord, center: cut });
  } else if (white) {
    f.wall = { ...chord, left: 5 };
    f.blades.push({ ...chord, left: delay });
    if (f.phase === 1 && f.attack === 'claw' && !f.strike) f.early = f.timer > 1 ? f.early + 1 : 0;
    effect(s, 'aim', from);
  } else if (cut) {
    f.net = { p: cut, left: 1.52 };
    f.wall = undefined;
    effect(s, 'shine', cut);
  } else if (!f.phase && f.wall) {
    say(s, '金线穿墙才能收网', 0.74);
    return;
  }
  s.flight = { from, to, targets: [], t: 0, light: false };
  s.pin = null;
  effect(s, 'spring');
}
export function actFinale(s: Duel, f: Finale, key: Command) {
  if (busy(f) || (f.phase === 1 && key === 'special')) return;
  if (f.phase === 2) {
    const r = s.relay!;
    if (r.carrying) {
      if (key === 'turn') {
        s.dir *= -1;
        effect(s, 'turn', circle(s.angle));
      }
      if (key === 'pin') lightSeal(s, f);
      return;
    }
    if (!s.flight && !r.pass && key === 'pin' && raidHit(s, f)) {
      const wolf = s.foes[2];
      wolf.hp = 0;
      f.raid = 10;
      f.raidTarget = -1;
      effect(s, 'hit', wolf.p);
      say(s, '击退袭灯狼', 1);
    }
    actRelay(s, r, key);
    return;
  }
  if (s.flight) {
    if (s.flight.t > 0.1) s.queued = key;
    return;
  }
  if (key === 'turn') {
    s.dir *= -1;
    f.turns++;
    effect(s, 'turn', circle(s.angle));
    bait(s, f);
  } else if (key === 'special') {
    s.pin ??= s.angle;
    if (f.selected === 'white' && f.wall && dist(circle(s.pin), f.wall.b) < 0.43)
      s.pin = Math.atan2(f.wall.b[1], f.wall.b[0]) + s.dir * 0.45;
    swapBirds(s, f);
    effect(s, 'pin', circle(s.pin));
  } else if (s.pin === null) {
    s.pin = s.angle;
    effect(s, 'pin', circle(s.angle));
  } else {
    const from = circle(s.pin),
      to = circle(s.angle);
    if (dist(from, to) < 0.25) {
      say(s, '让鸟再飞远一点', 0.65);
      return;
    }
    release(s, f, from, to);
  }
  if (f.phase === 3) recordShadow(s, f.echo);
}
function resolveBlade(s: Duel, f: Finale, b: Blade) {
  const hit = (p: Point, width: number) => project(b.a, b.b, p).distance <= width;
  effect(s, 'break', mix(b.a, b.b, 0.5));
  if (hit(body(s), slashRadius)) hurt(s, f, body(s), '影斩命中 · 离开红线', 'slash');
  if (s.mode === 'loss') return;
  if (f.phase === 1) {
    if (f.attack === 'claw' && f.strike >= 0.96 && f.target && hit(f.target, 0.21)) {
      effect(s, 'hit', f.target);
      f.armor--;
      f.attack = null;
      f.strike = 0;
      f.timer = 1.1;
      say(s, '巨爪反噬 · 影甲碎裂', 1);
      if (!f.armor) stageClear(s, f);
      else f.pattern = 1;
    }
    return;
  }
  let kills = 0;
  for (const h of s.foes) {
    if (!h.hp || !hit(h.p, 0.155) || (h.kind === 'fox' && !h.last)) continue;
    h.hp = 0;
    h.phase = 'stun';
    kills++;
    effect(s, 'hit', h.p);
  }
  for (const l of f.lights)
    if (l.out === null && hit(l.p, 0.1)) {
      l.out = 0;
      effect(s, 'break', l.p);
    }
  if (!f.lights.some((l) => l.out === null)) {
    s.mode = 'loss';
    effect(s, 'loss');
    return;
  }
  if (kills === 2) f.double = true;
  if (s.foes.every((h) => !h.hp)) {
    if (f.wave === 3) stageClear(s, f);
    else {
      f.rest = 1.3;
      say(s, '影斩破甲', 1);
    }
  } else if (kills) say(s, '一击破甲 · 还剩一只', 0.8);
}
const toward = (a: Point, b: Point, v: number) => mix(a, b, clamp(v / Math.max(0.0001, dist(a, b))));
export function eyeRemaining(f: Finale) {
  return 9 + f.round * 4.6 - f.elapsed;
}
function hunt(s: Duel, f: Finale, dt: number) {
  const [wolf, fox] = s.foes;
  for (const h of s.foes) {
    if (!h.hp) continue;
    if (f.net && inNet(h.p, f.net.p) && (h === wolf || h.last)) {
      h.p = mix(h.p, f.net.p, clamp(dt * 8));
      h.phase = 'stun';
      h.timer = 0.24;
      continue;
    }
    h.timer -= dt;
    if (h === wolf) {
      if (h.phase === 'aim' && h.timer <= 0) h.phase = 'dash';
      if (h.phase === 'dash') {
        const p = toward(h.p, h.lock, dt * (f.wave === 3 ? 0.39 : 0.35));
        const wall = f.wall;
        const hit = wall && !h.last && crossing(wall, h.p, p);
        if (hit) {
          h.last = 1;
          h.phase = 'stun';
          h.p = hit.p;
          h.timer = 0.56;
          effect(s, 'hit', h.p);
        } else h.p = p;
      } else if (h.phase === 'stun' && h.timer <= 0) {
        if (!f.wall || h.timer < (f.wave === 3 ? -0.32 : -0.94)) h.phase = 'dash';
        else {
          const gold = circle(f.selected === 'gold' ? s.angle : f.other);
          const end = dist(gold, f.wall.a) > dist(gold, f.wall.b) ? f.wall.a : f.wall.b;
          h.p = toward(h.p, end, dt * 0.32);
          if (dist(h.p, end) < 0.25) h.phase = 'dash';
        }
      }
      if (dist(h.p, h.lock) < 0.025) {
        hurt(s, f, h.p, '紫狼突围 · 提前织墙', 'wolf');
        h.p = h.from;
        h.last = 0;
        h.phase = 'aim';
        h.timer = 0.55;
      }
    } else if (h === fox) {
      if (h.phase === 'dash') {
        h.p = mix(h.from, h.lock, ease(clamp(1 - h.timer / 0.73)));
        if (h.timer <= 0) {
          h.phase = 'stun';
          h.timer = f.wave === 3 ? 1.05 : 1.6;
        }
      } else if (h.phase === 'stun') {
        if (h.timer <= 0) {
          h.last = 0;
          h.phase = 'stalk';
        }
      } else {
        const threat = f.blades.find((b) => b.left > 0 && project(b.a, b.b, h.p).distance < 0.29);
        if (threat) {
          const a = Math.atan2(threat.b[1] - threat.a[1], threat.b[0] - threat.a[0]);
          const side = Math.sin(a) * (h.p[0] - threat.a[0]) - Math.cos(a) * (h.p[1] - threat.a[1]);
          const normal = circle(a + ((side > 0 ? -1 : 1) * Math.PI) / 2);
          h.p = toward(h.p, mix([0, 0], normal, 0.77), dt * 0.6);
        } else h.p = toward(h.p, mix([0, 0], body(s), 0.47), dt * 0.25);
      }
    }
  }
  if (eyeRemaining(f) < 0) {
    f.round++;
    hurt(s, f, body(s), '巨眼侵蚀 · 尽快借刃', 'eye');
  }
}

export function clawTime(f: Finale) {
  return f.early >= 2 ? 2.55 : 2.28;
}
export function featherRisk(s: Duel, f: Finale) {
  return (
    f.attack === 'feather' &&
    !!f.target &&
    dist(f.target, circle(s.angle + s.dir * contestSpeed(s, f) * f.timer)) < featherRadius
  );
}
const hold = 1.78;
function pursue(s: Duel, f: Finale, dt: number) {
  f.timer -= dt;
  if (!f.attack) {
    if (f.timer > 0) return;
    effect(s, 'aim');
    if (f.pattern) {
      f.attack = 'feather';
      f.pattern = 0;
      f.timer = 1.44;
      // Punish predictable reversals. The violet landing point stays fixed.
      f.repeat = f.turns > 0 ? f.repeat + 1 : 0;
      const dir = f.repeat >= 2 ? -s.dir : s.dir;
      f.target = circle(s.angle + dir * contestSpeed(s, f) * f.timer);
      f.turns = 0;
    } else {
      f.target = body(s);
      const feint = f.previous && dist(f.previous, f.target) < 0.91;
      f.attack = feint ? 'feint' : 'claw';
      f.timer = feint ? 0.88 : clawTime(f);
      f.turns = 0;
    }
    return;
  }
  if (f.attack === 'claw' && f.strike) {
    f.strike = clamp(f.strike + dt * 6);
    if (f.timer <= 0) {
      f.attack = null;
      f.strike = 0;
      f.timer = 0.83;
      f.pattern = 1;
    }
    return;
  }
  if (f.timer > 0) return;
  if (f.attack === 'feint') {
    f.attack = 'claw';
    f.target = body(s);
    f.timer = clawTime(f);
    effect(s, 'aim');
  } else if (f.attack === 'claw') {
    f.previous = f.target!;
    f.strike = 0.01;
    f.timer = hold;
    effect(s, 'break', f.target!);
    if (dist(f.target!, body(s)) < clawRadius) hurt(s, f, body(s), '巨爪命中 · 锁定后织墙脱身', 'claw');
  } else {
    effect(s, 'steal', f.target!);
    if (dist(f.target!, circle(s.angle)) < featherRadius)
      hurt(s, f, circle(s.angle), '飞羽命中白燕 · 留意紫圈', 'feather');
    f.attack = null;
    f.timer = 1.28;
  }
}
function nextEmber(s: Duel, f: Finale) {
  const side = f.round % 2 ? -1 : 1;
  const r = s.relay;
  s.relay = {
    selected: 'white',
    other: -1.33 * side,
    otherDir: side,
    player: 0,
    wolf: 0,
    goal: [1, 0],
    carrying: false,
    stolen: true,
    mistakes: 0,
    reversals: r?.reversals ?? 0,
    round: f.round,
    reset: 0,
  };
  s.angle = -1.45 * side;
  s.pin = Math.PI;
  s.dir = side;
  s.flight = s.queued = null;
  const [wolf, fox] = s.foes;
  wolf.p = [0.16, 0.3 * side];
  wolf.hp = 2;
  wolf.phase = 'stalk';
  wolf.timer = 0.65;
  fox.p = [-0.33, -0.48 * side];
  fox.hp = f.lights[1].out === null ? 0 : 2;
  fox.phase = 'stalk';
  f.rest = 0;
  f.timer = 12;
}
export function nearSeal(s: Duel, f: Finale) {
  return f.lights.findIndex((l) => l.out !== null && dist(circle(s.angle), l.p) < 0.34);
}
function lightSeal(s: Duel, f: Finale) {
  const i = nearSeal(s, f);
  if (i < 0) {
    say(s, '靠近暗灯再点亮', 0.65);
    return;
  }
  const l = f.lights[i];
  l.out = null;
  effect(s, 'shine', l.p);
  if (i === 0) {
    s.foes[2].hp = 0;
    f.raidTarget = -1;
  }
  if (i === 1) s.foes[1].hp = 0;
  if (i === 2) f.attack = null;
  s.relay!.carrying = false;
  say(s, ['青灯封狼 · 灯台安全', '金灯封狐 · 无人截火', '赤灯封喉 · 吞火停止'][i], 1.35);
  if (!progressLeft(f)) {
    stageClear(s, f);
    return;
  }
  f.round++;
  f.rest = 1.03;
}
function raidHit(s: Duel, f: Finale) {
  return (
    f.raidTarget >= 0 &&
    s.relay!.selected === 'white' &&
    s.pin !== null &&
    project(circle(s.pin), circle(s.angle), s.foes[2].p).distance < 0.24
  );
}
function sealsStep(s: Duel, f: Finale, dt: number) {
  const r = s.relay!,
    p = r.pass;
  const [blue, , red] = f.lights;
  const [wolf, , raider] = s.foes;
  if (red.out !== null) {
    f.hunger -= dt;
    if (f.hunger < 2 && f.attack !== 'devour') {
      f.attack = 'devour';
      effect(s, 'aim');
    }
    if (f.hunger <= 0) {
      f.hunger = 7.1;
      f.attack = null;
      effect(s, 'steal', [0, 0]);
      if (p && !p.result && p.age >= windup) {
        p.result = { at: p.age, kind: 'devoured', p: firePosition(p, p.age) };
        say(s, '无相吞火 · 避开红环', 1.5);
      }
    }
  }
  if (blue.out !== null && f.lights.some((l) => l.out === null)) {
    f.raid -= dt;
    if (f.raidTarget < 0 && f.raid <= 3.65) {
      f.raidTarget = f.lights.findIndex((l) => l.out === null);
      raider.hp = 2;
      raider.p = raider.from = [-0.46, 0.25];
      raider.phase = 'dash';
      raider.lock = f.lights[f.raidTarget].p;
      effect(s, 'aim', raider.lock);
    }
    if (f.raidTarget >= 0) {
      raider.p = mix(raider.from, raider.lock, clamp(1 - f.raid / 3.65));
      if (f.raid <= 0) {
        f.lights[f.raidTarget].out = 10;
        f.lampLostAt = s.time;
        if (f.raidTarget === 2) f.hunger = 6.7;
        effect(s, 'break', raider.lock);
        say(s, '狼袭熄灯 · 点青灯可封狼', 1.2);
        f.raid = 11.4;
        f.raidTarget = -1;
        raider.hp = 0;
      }
    }
  }
  if (s.flight) return;
  f.timer -= dt;
  if (p) {
    stepPass(s, r, p, dt);
    if (r.mistakes && p.result && p.result.kind !== 'catch') {
      const miss = p.result;
      hurt(
        s,
        f,
        miss.p,
        miss.kind === 'devoured'
          ? '无相吞火 · 避开红环'
          : miss.kind === 'block'
            ? '白狐截火 · 折返改落点'
            : '丢失灵火 · 留意接火点',
        p.result.kind
      );
      f.rest = 1.04;
    } else if (r.carrying) {
      f.timer = 9;
      say(s, '已接住 · 飞向任意暗灯', 1.04);
    }
  } else {
    if (f.timer <= 0) {
      hurt(
        s,
        f,
        body(s),
        r.carrying ? '点灯超时 · 飞到暗灯旁点亮' : '夺火超时 · 白燕瞄准紫狼',
        r.carrying ? 'lightTimeout' : 'stealTimeout'
      );
      f.timer = 6;
    }
    const tick = dt * (r.carrying && nearSeal(s, f) >= 0 ? 0.54 : relayTargets(s, r).length ? 0.44 : 1);
    advanceBirds(s, r, tick);
    if (!r.carrying) {
      wolf.timer -= tick;
      if (wolf.timer <= 0) wolf.p = toward(wolf.p, [0.67, 0], tick * 0.105);
    }
  }
}

function stepMirror(s: Duel, f: Finale, dt: number) {
  replayShadow(s, f, dt);
  if (f.bound) {
    f.bound = Math.max(0, f.bound - dt);
    if (!f.bound) {
      f.net = undefined;
      say(s, '核心挣脱 · 再借黑墙', 1);
    }
    return;
  } else {
    const p = f.lure?.p ?? circle(f.elapsed * 0.75);
    f.core = toward(f.core, f.lure ? p : mix([0, 0], p, 0.43), dt * (f.lure ? 1.57 : 0.48));
  }
  f.timer -= dt;
  if (f.timer <= 0) {
    f.timer = 9;
    hurt(s, f, body(s), '暗月侵蚀 · 尽快缚住核心', 'eclipse');
  }
}

export function stepFinale(s: Duel, f: Finale, dt: number) {
  s.remaining -= dt;
  s.invincible = Math.max(0, s.invincible - dt);
  if (f.intro < 1) {
    f.intro = clamp(f.intro + dt / opening);
    return;
  }
  // Resolve no further hits in a cutscene, but let the last slash dissipate.
  if (busy(f)) for (const b of f.blades) if (b.left <= 0) b.left -= dt;
  if (f.transition > 0) {
    f.transition += dt / morphTime;
    if (f.transition >= 1) {
      f.phase++;
      enter(s, f);
      effect(s, 'shine');
    }
    return;
  }
  if (f.ending > 0) {
    f.ending = clamp(f.ending + dt / (f.phase ? endTime : eyeEndTime));
    if (f.ending === 1) {
      s.mode = 'win';
      effect(s, 'win');
    }
    return;
  }
  if (f.rest > 0) {
    f.rest -= dt;
    if (f.rest <= 0) {
      if (f.phase === 2) nextEmber(s, f);
      else {
        f.wave++;
        enter(s, f);
      }
    }
    return;
  }
  f.elapsed += dt;
  if (f.wall && (f.wall.left -= dt) <= 0) f.wall = undefined;
  if (f.lure && (f.lure.left -= dt) <= 0) f.lure = undefined;
  if (f.net && (f.net.left -= dt) <= 0) f.net = undefined;
  if (s.flight) {
    s.flight.t += dt;
    if (s.flight.t >= flyTime) {
      s.flight = null;
      if (s.relay?.pass) landRelay(s, s.relay);
      const key = s.queued;
      s.queued = null;
      if (key) actFinale(s, f, key);
    }
  } else if (!s.relay) {
    // Keep the 3 s echo clock exact. Ease the gold bird alone while the
    // core is within reach, giving touch players time to close the net.
    if (f.phase === 3 && goldReady(s, f)) s.angle -= s.dir * contestSpeed(s, f) * dt * 0.53;
    advanceBirds(s, f, dt);
  }
  if (!f.phase) {
    for (const l of f.lights) if (l.out !== null) l.out += dt;
    hunt(s, f, dt);
  } else if (f.phase === 1) pursue(s, f, dt);
  else if (f.phase === 2) sealsStep(s, f, dt);
  else stepMirror(s, f, dt);
  for (const b of f.blades) {
    const armed = b.left > 0;
    b.left -= dt;
    if (armed && b.left <= 0 && s.mode === 'play' && !busy(f)) resolveBlade(s, f, b);
  }
  if (f.blades.some((b) => b.left < -0.48)) f.blades = f.blades.filter((b) => b.left >= -0.48);
}
export interface HuntGuide {
  msg: string;
  action?: Command;
  intercept?: Point;
  danger?: boolean;
}

/** Level 29 only. A white line can cross the route long before a wall would stop
 * the wolf in time for the slash. Use the actual remaining route after retries. */
export function huntGuide(s: Duel, f: Finale): HuntGuide {
  if (s.mode === 'loss') return { msg: s.life ? '灯火尽灭' : '生命耗尽' };
  if (s.mode === 'win' || f.ending) return { msg: '巨眼已破' };
  if (s.mode === 'ready' || f.intro < 1) return { msg: '墙只拦狼 · 三秒后红线斩敌' };
  if (f.rest) return { msg: f.wave === 1 ? '影斩击败紫狼 · 下波引狐' : '末波 · 换金乌收网困敌' };

  const [wolf, fox] = s.foes;
  const blade = f.blades.find((b) => b.left > 0);
  const newest = f.blades.at(-1);
  const wall = f.wall && newest && newest.left > 0 ? newest : undefined;
  const white = f.selected === 'white';
  const chord = wall ?? (white && s.pin !== null ? { a: circle(s.pin), b: circle(s.angle) } : null);
  const intercept = wolf.hp && !wolf.last && chord ? crossing(chord, wolf.p, wolf.lock)?.p : undefined;
  const cue = (msg: string, action?: Command, danger = false): HuntGuide => ({
    msg,
    action,
    intercept,
    danger,
  });
  if (!blade) {
    if (wolf.hp && wolf.phase === 'dash' && dist(wolf.p, wolf.lock) < 0.45)
      return cue('小心 · 紫狼冲出右门会扣血');
    if (s.flight) return cue('回弹后再钉住');
    if (s.remaining > 0.42) return cue(s.notice);
    if (!white) return cue('换白燕 · 重新织墙', 'special');
    if (s.pin === null) return cue(f.wall ? '影斩落空 · 钉住再织墙' : '钉住小影 · 拉开白线', 'pin');
    if (!chord || dist(chord.a, chord.b) < 0.25) return cue('等白燕飞远再织墙');
    const lit = f.lights.filter((l) => l.out === null);
    const atRisk = lit.filter((l) => project(chord.a, chord.b, l.p).distance <= 0.1);
    if (atRisk.length === lit.length) return cue('避开最后的灯再织墙');
    if (!wolf.hp) {
      return !atRisk.length && f.elapsed > 0.6
        ? cue('先织墙 · 等一拍再折返', 'pin')
        : cue('白线避开灯台 · 先别折返');
    }
    if (!intercept) return cue('等白线横切紫狼路线');
    const eta = dist(wolf.p, intercept) / (f.wave === 3 ? 0.39 : 0.35) + Math.max(0, wolf.timer);
    if (eta > (fox.hp ? 2.62 : 3.34)) return cue('等交点变青再织墙');
    if (eta < (fox.hp ? 0.84 : 1.4)) return cue('狼离墙太近 · 等下一次');
    return cue('现在织墙 · 拦住紫狼', 'pin');
  }

  const danger = f.blades.some(
    (b) =>
      b.left > 0 &&
      (s.pin !== null || b.left <= 0.65) &&
      project(b.a, b.b, body(s)).distance <= slashRadius
  );
  if (danger) return cue('小影在红线上 · 尽快离开', undefined, true);
  if (s.queued) return cue('回弹后执行');
  if (!wall || f.net) return cue('撤墙仍会斩 · 远离红线');
  const age = delay - wall.left;
  if (!fox.hp) {
    if (wolf.last && project(wall.a, wall.b, wolf.p).distance <= 0.155)
      return cue('拦住了 · 不用按，等影斩');
    if (!intercept) return cue('墙没拦住狼 · 躲开红线');
    return cue('随鸟飞离红线 · 不用按');
  }
  if (wolf.hp && white && wall.left > 1.1) {
    if (s.flight && s.flight.t <= 0.12) return cue('准备换金乌');
    return cue('换金乌 · 准备折返', 'special');
  }
  if (!fox.last) {
    if (wall.left < 0.72) return cue('白狐来不及了 · 等下一斩');
    // During the joint attack, the wolf needs time to approach the crossing.
    // A later wall shortens this wait, but still leaves time to switch birds.
    if (age < 0.8 || (wolf.hp && age < 1.16 && dist(wolf.from, wolf.p) < 0.65))
      return cue('等一拍 · 先别折返');
    return cue('现在折返 · 引狐上红线', 'turn');
  }
  if (!wolf.hp) {
    if (fox.phase === 'dash') return cue('白狐追虚影 · 等它上钩');
    if (fox.timer < wall.left) return cue('折返太早 · 下次多等一拍');
    return cue('白狐已上钩 · 等影斩');
  }
  if (white) return cue('换金乌 · 准备收网', 'special');
  if (!cutPoint(s, f)) return cue('金线穿过墙才能收网');
  const caught = finaleTargets(s, f);
  if (wall.left <= 1.5 && wall.left > 0.31 && caught.includes(wolf))
    return cue(caught.includes(fox) ? '狐狼入网 · 现在收网' : '收网留住狼 · 等影斩', 'pin');
  return cue(wall.left <= 0.31 ? '远离红线 · 等影斩' : '等菱形罩住狐狼');
}

export function finaleHint(s: Duel, f: Finale, trail: boolean): string {
  if (f.phase === 0) return huntGuide(s, f).msg;
  if (s.mode === 'loss') return '生命耗尽';
  if (s.mode === 'win' || f.ending) return '天亮了';
  if (f.transition) return f.phase === 1 ? '影甲尽碎 · 三灯待燃' : '三灯封印 · 对影而战';
  if (s.mode === 'ready' || f.intro < 1) {
    if (f.phase === 1) return '诱爪落在三秒影斩上';
    if (f.phase === 2) return '接火点灯 · 青封狼 金封狐 赤封吞火';
    return '分身晚三秒 · 借黑墙收网';
  }
  if (s.remaining > 0) return s.notice;
  if (f.phase === 2) {
    const r = s.relay!;
    if (f.rest) return '下一盏';
    if (r.carrying) return nearSeal(s, f) >= 0 ? '点亮封印灯' : '青封狼 · 金封狐 · 赤封吞火';
    if (f.attack === 'devour' && !r.pass && f.hunger > windup + flyTime) return '吞火将至 · 稍等再传';
    if (raidHit(s, f)) return '白燕拔钉击退袭灯狼';
    return relayHint(s, r);
  }
  if (s.flight) return '回弹';
  if (f.phase === 3) {
    if (f.bound)
      return f.selected === 'gold'
        ? '核心已缚 · 换白燕'
        : s.pin === null
          ? '钉住 · 再瞄准核心'
          : finishing(s, f)
            ? '斩断核心！'
            : '让白线穿过核心';
    if (!f.echo.wall)
      return f.echo.actions.some((a) => a.kind === 'wall')
        ? f.selected === 'white'
          ? '避开紫线 · 可先换金乌'
          : '避开紫线 · 等分身织黑墙'
        : f.selected === 'gold'
          ? '换回白燕织墙'
          : s.pin === null
            ? '先钉住小影'
            : '白燕织墙 · 三秒后对面复制';
    if (f.selected === 'white') return '换金乌 · 借黑墙';
    if (s.pin === null) return '钉住小影';
    if (goldReady(s, f)) return '核心入网 · 收网！';
    if (!cutPoint(s, f)) return '让金线穿过黑墙';
    return f.lure ? '让菱形罩住核心' : '折返 · 在交点留虚影';
  }
  const blade = f.blades.find((b) => b.left > 0);
  if (f.attack === 'feint') return '虚爪 · 等它重新锁定';
  if (f.attack === 'feather')
    return trail && featherRisk(s, f) ? '飞羽预判 · 折返躲避' : '羽箭锁定飞鸟 · 留意紫圈';
  if (blade && f.attack === 'claw') return '离开红线 · 让巨爪吃下影斩';
  if (s.pin === null) return '钉住小影 · 引爪锁定';
  if (f.attack === 'claw') return f.strike ? '巨爪已落 · 等下一次' : '红爪锁定 · 织墙脱身';
  return '保持钉住 · 等红爪锁定';
}
