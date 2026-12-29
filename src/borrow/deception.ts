import {
  avatar,
  circle,
  clamp,
  dist,
  dot,
  ease,
  effect,
  flyTime,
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
import type { Point } from './levels';
import { recordLoss } from './fieldFeedback';

export interface Ward {
  angle: number;
  broken: number | null;
}
interface Sample {
  at: number;
  p: Point;
}
interface Ghost {
  route: Sample[];
  age: number;
  p: Point;
  // A crossing is only a lure if this recording actually reaches a lit arc.
  lure: number;
}
export interface Trick {
  lamps: Ward[];
  memory: Sample[];
  elapsed: number;
  ghost: Ghost | null;
  cooldown: number;
  feint: boolean;
  fooled: number;
  quick: number;
  baited: boolean;
  lastTurn: number;
  turns: number;
  watching: boolean;
  focus: number;
}
export const echoLife = 2.15,
  echoDelay = 3.9,
  arcWidth = 0.365;
export const trickReach = 0.38;
export const trickDash = 0.38;
const windup = 1.35,
  bluff = 1.07;
const count = (r: Trick) => r.lamps.filter((w) => w.broken === null).length;
export function createTrick(): Trick {
  return {
    lamps: [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6].map((angle) => ({ angle, broken: null })),
    memory: [],
    elapsed: 0,
    ghost: null,
    cooldown: 0,
    feint: false,
    fooled: 0,
    quick: 0,
    baited: false,
    lastTurn: 0,
    turns: 0,
    watching: false,
    focus: -1,
  };
}
export function wardAt(r: Trick, p: Point): number {
  if (Math.hypot(...p) < 0.92) return -1;
  return r.lamps.findIndex((l) => l.broken === null && dot(p, circle(l.angle)) >= Math.cos(arcWidth));
}
export function inDark(r: Trick, p: Point) {
  return r.lamps.some((l) => l.broken !== null && dot(p, circle(l.angle)) >= 0.49999);
}
function record(r: Trick, p: Point, dt: number) {
  r.elapsed += dt;
  const m = r.memory;
  if (m.length && r.elapsed - m[m.length - 1].at < 1 / 45) return;
  m.push({ at: r.elapsed, p });
  while (m.length > 2 && m[1].at < r.elapsed - echoLife) m.shift();
}
export function springMemory(r: Trick, f: Flight, dt: number) {
  record(r, mix(f.from, f.to, ease(clamp(f.t / flyTime))), dt);
}
export function ghostPosition(g: Ghost, age: number): Point {
  const i = g.route.findIndex((sample) => sample.at >= age);
  if (i === -1) return g.route[g.route.length - 1].p;
  if (!i) return g.route[0].p;
  const a = g.route[i - 1],
    b = g.route[i];
  return mix(a.p, b.p, clamp((age - a.at) / (b.at - a.at)));
}
export function canLure(s: Duel, r: Trick) {
  return wardAt(r, avatar(s)) !== -1 || r.memory.some((sample) => wardAt(r, sample.p) !== -1);
}
export function echo(s: Duel, r: Trick) {
  if (r.cooldown > 0 || !count(r)) return;
  const p = avatar(s);
  // The recording is a snapshot, never a reference to the live trail.
  const route = r.memory.map((v) => ({ at: Math.max(0, v.at - r.elapsed + echoLife), p: v.p }));
  route.push({ at: echoLife, p });
  const lamp = route.map((v) => wardAt(r, v.p)).find((i) => i !== -1) ?? -1;
  const g = { route, age: 0, p: route[0].p, lure: lamp };
  r.ghost = g;
  r.cooldown = echoDelay;
  effect(s, 'shine', g.p);
  say(s, lamp !== -1 ? '虚影将经过灯下' : '虚影在重走刚才的路', 1.1);
}
export function observeTrick(s: Duel, r: Trick, key: Command) {
  const h = s.foes[0];
  if (key === 'turn') {
    r.turns++;
    r.lastTurn = s.dir;
    return;
  }
  if (s.pin === null) return;
  if (r.watching) {
    r.quick = h.timer > windup - 0.64 ? r.quick + 1 : Math.max(0, r.quick - 1);
    r.watching = false;
  }
  if (r.feint) {
    // The fox is still watching. Showing your landing now gives it a new target.
    r.baited = true;
    say(s, '白狐看见了你的落点', 0.85);
  }
}
export function trickTargets(s: Duel, r: Trick): Hunter[] {
  const h = s.foes[0];
  if (count(r) > 0 || s.pin === null || s.flight || !h.hp || h.phase === 'dash' || h.phase === 'stun')
    return [];
  const a = avatar(s),
    b = circle(s.angle),
    v = sub(b, a),
    len = dot(v, v);
  return len > 0.06 && dist(h.p, mix(a, b, clamp(dot(sub(h.p, a), v) / len))) <= radius ? [h] : [];
}

function aim(s: Duel, r: Trick, h: Hunter, focus: number, feint: boolean) {
  r.focus = focus;
  r.feint = feint;
  r.baited = false;
  r.watching = !feint;
  h.phase = 'aim';
  h.timer = feint ? bluff : windup;
  h.from = h.p;
  const predicted = s.pin ?? s.angle + s.dir * s.level.speed * (windup + trickDash);
  h.lock = focus >= 0 ? circle(r.lamps[focus].angle) : r.ghost && !feint ? r.ghost.p : circle(predicted);
  effect(s, 'aim');
}
export function foxContact(r: Trick, target: Point, p: Point) {
  if (dist(p, target) >= trickReach) return 'miss';
  if (r.lamps[r.focus]) return 'underLamp';
  return inDark(r, p) ? 'hidden' : 'whiteFox';
}

function resolve(s: Duel, r: Trick, h: Hunter) {
  h.p = h.lock;
  const p = avatar(s);
  const contact = foxContact(r, h.p, p);
  const lamp = r.lamps[r.focus];
  if (lamp && lamp.broken === null && contact === 'miss') {
    lamp.broken = 0;
    r.fooled++;
    r.ghost = null;
    effect(s, 'break', h.p);
    say(s, count(r) ? '镇影灯碎了 · 暗处能藏身' : '三灯已碎 · 拉线反击', 1.3);
  } else if (contact === 'underLamp' || contact === 'whiteFox') {
    s.life--;
    recordLoss(s, contact, p);
    effect(s, 'hurt', p);
    s.invincible = 1.15;
    say(s, lamp ? '本体也在灯下 · 诱敌后撤开' : '受伤了 · 锁定后再动', 1.25);
    if (!s.life) {
      s.mode = 'loss';
      effect(s, 'loss');
    }
  } else {
    effect(s, 'miss', h.p);
    say(s, '白狐扑空了', 0.75);
  }
  h.phase = 'rest';
  h.timer = 1.42;
  r.focus = -1;
  r.feint = false;
  r.watching = false;
  r.baited = false;
}
function trickFox(s: Duel, r: Trick, h: Hunter, dt: number) {
  const p = avatar(s);
  const ghost = r.ghost,
    live = ghost ? wardAt(r, ghost.p) : -1;
  // An attentive fox can change focus before it commits to a charge.
  if (
    live >= 0 &&
    (h.phase === 'stalk' || (h.phase === 'aim' && r.focus < 0 && h.timer > 0.24 && !r.baited))
  ) {
    aim(s, r, h, live, r.fooled >= 2 || r.quick >= 2);
  }
  h.timer -= dt;
  if (h.phase === 'stalk') {
    const prey = ghost?.p ?? p;
    const side = (r.turns >= 2 ? r.lastTurn : s.dir) * 0.18;
    const next: Point = [prey[0] * 0.28 + prey[1] * side, prey[1] * 0.28 - prey[0] * side];
    h.p = mix(h.p, next, 1 - Math.exp(-dt * 2.8));
    if (h.timer <= 0) {
      if (ghost && ghost.lure >= 0 && ghost.age < echoLife) return;
      if (!ghost && inDark(r, p) && count(r)) return;
      aim(s, r, h, -1, r.quick >= 2);
    }
  } else if (h.phase === 'aim') {
    if (h.timer > 0) return;
    if (r.feint) {
      // After being fooled twice the fox first checks whether the real shadow
      // stayed under the lamp. Premature flight exposes the destination.
      const bait = r.baited || (r.focus >= 0 && wardAt(r, p) !== r.focus);
      r.quick = 0;
      aim(s, r, h, bait ? -1 : r.focus, false);
      if (bait) {
        h.lock = circle(s.pin ?? s.angle + s.dir * s.level.speed * (windup + trickDash));
        r.baited = true;
        say(s, '白狐识破虚影 · 快避开红圈', 1.2);
      }
    } else {
      h.phase = 'dash';
      h.timer = trickDash;
      r.watching = false;
    }
  } else if (h.phase === 'dash') {
    h.p = mix(h.from, h.lock, ease(clamp(1 - h.timer / trickDash)));
    if (h.timer <= 0) resolve(s, r, h);
  } else {
    h.p = mix(h.p, [0, 0], 1 - Math.exp(-dt * 1.65));
    if (h.timer <= 0) {
      h.phase = 'stalk';
      h.timer = 1.95;
    }
  }
}
export function stepTrick(s: Duel, r: Trick, dt: number) {
  const n = count(r);
  const tick = dt * (trickTargets(s, r).length ? 0.42 : r.feint ? 0.72 : 1);
  s.clock += tick;
  s.angle = (s.angle + s.dir * s.level.speed * tick) % tau;
  s.invincible = Math.max(0, s.invincible - tick);
  for (const l of r.lamps) if (l.broken !== null) l.broken += dt;
  r.cooldown = Math.max(0, r.cooldown - tick);
  record(r, avatar(s), tick);
  if (r.ghost) {
    r.ghost.age += tick;
    r.ghost.p = ghostPosition(r.ghost, r.ghost.age);
  }
  const fox = s.foes[0];
  if (n > 0) trickFox(s, r, fox, tick);
  else {
    // All sectors are now dark, so the fox can no longer lock onto the player.
    fox.phase = 'rest';
    fox.p = mix(fox.p, [0, 0], 1 - Math.exp(-tick * 1.65));
  }
  if (r.ghost && r.ghost.age >= echoLife) r.ghost = null;
}
export function trickHint(s: Duel, r: Trick) {
  if (s.mode === 'ready') return '飞过金色灯弧 · 放虚影引白狐撞灯';
  if (s.mode === 'loss') return '小影被识破';
  if (s.mode === 'win') return '三灯尽灭 · 反击成功';
  const h = s.foes[0];
  if (!count(r))
    return s.flight
      ? '回弹反击'
      : trickTargets(s, r).length
        ? '白狐失去庇护 · 拔钉反击'
        : s.pin === null
          ? '三灯已碎 · 钉住小影'
          : '让回弹线扫过白狐';
  if (r.feint)
    return r.baited
      ? '白狐发现了你 · 准备变向'
      : r.focus < 0
        ? '紫眼竖耳 · 等它真冲锋'
        : s.pin === null
          ? '紫眼试探 · 它还没扑过来'
          : '紫眼竖耳 · 白狐正在试探';
  if (r.focus >= 0) {
    if (dist(avatar(s), h.lock) < 0.39) return '红眼真冲 · 离开灯下';
    return '白狐已锁定虚影 · 避开红圈';
  }
  if (h.phase === 'aim')
    return r.baited
      ? '白狐识破了虚影 · 避开红圈'
      : s.pin === null
        ? '白狐在预判 · 钉住或折返'
        : '红眼锁定 · 拔钉躲避';
  if (r.ghost && r.ghost.lure >= 0)
    return r.fooled >= 2 || r.quick >= 2 ? '虚影正走向灯下 · 本体守住金弧' : '虚影正走向灯下 · 本体撤开';
  if (s.remaining > 0) return s.notice;
  if ((r.fooled >= 2 || r.quick >= 2) && r.focus < 0) {
    if (wardAt(r, avatar(s)) < 0) return s.pin === null ? '靠近亮灯 · 在金色弧内钉住' : '拔钉前往下一盏亮灯';
    return s.pin === null
      ? '它会佯攻 · 在灯下钉住'
      : r.cooldown
        ? '守住灯弧 · 等虚影恢复'
        : '放虚影 · 等红眼再撤离';
  }
  if (!r.cooldown && canLure(s, r)) return '足迹经过镇影灯 · 释放虚影';
  if (s.pin !== null) return '拔钉回到鸟影 · 靠近亮灯';
  if (inDark(r, avatar(s))) return '暗处能藏身 · 朝下一盏灯飞';
  return '经过金色灯弧后 · 放虚影';
}
