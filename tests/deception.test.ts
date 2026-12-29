import { describe, expect, it } from 'vitest';
import {
  arcWidth,
  canLure,
  echoDelay,
  echoLife,
  ghostPosition,
  inDark,
  wardAt,
} from '../src/borrow/deception';
import {
  act,
  advance,
  avatar,
  circle,
  createDuel,
  dist,
  ease,
  flyTime,
  mix,
  radius,
  targets,
  type Command,
  type Duel,
} from '../src/borrow/engine';
import { fieldWarnings } from '../src/borrow/fieldWarnings';
import { borrowLevels } from '../src/borrow/levels';

const level = borrowLevels.find((candidate) => candidate.number === 24)!;

function start() {
  const s = createDuel(level);
  act(s, 'pin');
  return s;
}

// Timings refer to the elapsed game clock. Slow motion and the duration of
// the cat's return flight both count. No enemy or player position is injected.
function at(s: Duel, t: number, key?: Command) {
  advance(s, t - s.time);
  expect(s.time).toBeCloseTo(t, 6);
  if (key) act(s, key);
}

function thirdLamp() {
  const s = start();
  at(s, 1.3, 'special');
  at(s, 5.45, 'special');
  at(s, 6, 'pin');
  at(s, 9.7, 'special');
  at(s, 10.35);
  const r = s.trick!;
  expect(r.lamps.map((lamp) => lamp.broken !== null)).toEqual([true, true, false]);
  expect(r).toMatchObject({ focus: 2, fooled: 2, feint: true, baited: false });
  expect(wardAt(r, avatar(s))).toBe(2);
  return s;
}

describe('第 24 关 · 诈影', () => {
  it('虚影按时重放定身、回弹中的位置和折返，不追随之后的操作', () => {
    const s = start();
    const r = s.trick!;
    at(s, 0.15, 'pin');
    const pinned = avatar(s);
    at(s, 1.15, 'pin');
    const end = s.flight!.to;
    at(s, 1.58, 'turn');
    const turn = avatar(s);
    at(s, echoLife, 'special');

    const g = r.ghost!;
    expect(ghostPosition(g, 0.9)).toEqual(pinned);
    const halfway = ghostPosition(g, 1.15 + flyTime / 2);
    expect(dist(halfway, mix(pinned, end, ease(0.5)))).toBeLessThan(0.01);
    expect(Math.hypot(...halfway)).toBeLessThan(0.95);
    expect(dist(ghostPosition(g, 1.58), turn)).toBeLessThan(0.02);
    expect(ghostPosition(g, 1.85)[0]).toBeLessThan(turn[0]);
    expect(ghostPosition(g, echoLife)).toEqual(avatar(s));

    const snapshot = structuredClone(g.route);
    act(s, 'turn');
    advance(s, 1.15 + flyTime / 2);
    expect(dist(g.p, halfway)).toBeLessThan(0.01);
    expect(dist(g.p, avatar(s))).toBeGreaterThan(0.5);
    expect(g.route).toEqual(snapshot);
  });

  it('虚影消失后仍需等冷却结束，连按不刷新时长', () => {
    const s = start();
    const r = s.trick!;
    act(s, 'special');
    const first = r.ghost;
    expect(first?.lure).toBe(-1);
    expect(r.cooldown).toBe(echoDelay);
    at(s, 0.6, 'special');
    expect(r.ghost).toBe(first);
    expect(r.cooldown).toBeCloseTo(echoDelay - 0.6);
    at(s, echoLife + 0.1, 'special');
    expect(r.ghost).toBeNull();
    at(s, echoDelay + 0.1, 'special');
    expect(r.ghost).toBeTruthy();
    expect(s.sounds.filter((e) => e === 'shine')).toHaveLength(2);
  });

  it('灯弧只接收外圈足迹，虚影真正走到灯下时白狐才锁定', () => {
    const s = start();
    const r = s.trick!;
    const theta = r.lamps[0].angle;
    expect(wardAt(r, circle(theta - arcWidth + 0.01))).toBe(0);
    expect(wardAt(r, circle(theta + arcWidth + 0.01))).toBe(-1);
    expect(wardAt(r, [0, -0.88])).toBe(-1);
    expect(canLure(s, r)).toBe(false);
    at(s, 1.3, 'special');
    expect(r.ghost?.lure).toBe(0);
    at(s, 2.4);
    expect(r.focus).toBe(-1);
    expect(s.foes[0].phase).toBe('stalk');
    at(s, 3);
    expect(r.focus).toBe(0);
    expect(s.foes[0].lock).toEqual(circle(theta));
    at(s, 4.8);
    expect(r.fooled).toBe(1);
    expect(wardAt(r, circle(theta))).toBe(-1);
    expect(inDark(r, circle(theta))).toBe(true);
    expect(s.sounds.filter((e) => e === 'break')).toHaveLength(1);
  });

  it('本体留在冲撞区会受伤，即使回弹穿过白狐也有镇影灯保护', () => {
    const s = start();
    at(s, 1, 'pin');
    at(s, 1.35, 'special');
    at(s, 4.6);
    expect(s.life).toBe(2);
    expect(s.trick!.lamps.every((lamp) => lamp.broken === null)).toBe(true);
    expect(s.foes[0].phase).toBe('rest');
    expect(dist(avatar(s), s.foes[0].p)).toBeLessThan(radius);
    expect(targets(s)).toEqual([]);
    act(s, 'pin');
    expect(s.flight?.targets).toEqual([]);
    advance(s, flyTime + 0.1);
    expect(s.foes[0].hp).toBe(1);
  });

  it('躲在已经熄灭的区域，白狐暂停追踪，离开暗区后重新锁定', () => {
    const s = start();
    at(s, 1.3, 'special');
    at(s, 8.45, 'pin');
    at(s, 13.5);
    expect(inDark(s.trick!, avatar(s))).toBe(true);
    expect(s.foes[0].phase).toBe('stalk');
    expect(s.sounds.filter((e) => e === 'aim')).toHaveLength(1);
    act(s, 'pin');
    at(s, 14.05);
    expect(inDark(s.trick!, avatar(s))).toBe(false);
    expect(s.foes[0].phase).toBe('aim');
  });

  it('连续两次提前拔钉会引来试探，迟些拔钉不触发', () => {
    for (const early of [true, false]) {
      const s = start();
      at(s, 1, 'pin');
      at(s, early ? 2.42 : 3, 'pin');
      at(s, 4.2, 'pin');
      at(s, early ? 7.8 : 8.4, 'pin');
      at(s, 13.5);
      expect(s.foes[0].phase).toBe('aim');
      expect(s.trick!).toMatchObject({ fooled: 0, quick: early ? 2 : 0, feint: early });
    }
  });

  it('第三盏灯下过早撤离，白狐会改扑本体的预计落点', () => {
    const s = thirdLamp();
    const r = s.trick!;
    const lamp = s.foes[0].lock;
    act(s, 'pin');
    expect(r.baited).toBe(true);
    at(s, 11.85);
    expect(r).toMatchObject({ feint: false, focus: -1, baited: true });
    const lock = s.foes[0].lock;
    expect(dist(lock, lamp)).toBeGreaterThan(0.38);
    at(s, 13.5);
    expect(s.life).toBe(2);
    expect(r.lamps[2].broken).toBeNull();
    expect(s.sounds.filter((e) => e === 'break')).toHaveLength(2);
  });

  it('第三盏灯下等到真冲锋也必须离开，不能只靠原地放虚影破灯', () => {
    const s = thirdLamp();
    expect(fieldWarnings(s)).toMatchObject([{ tone: 'wait' }]);
    at(s, 11.8);
    expect(fieldWarnings(s)).toMatchObject([{ tone: 'danger' }]);
    expect(s.losses).toEqual([]);
    at(s, 13.5);
    expect(s.trick!.lamps[2].broken).toBeNull();
    expect(s.trick!.fooled).toBe(2);
    expect(s.life).toBe(2);
    expect(s.losses).toMatchObject([{ kind: 'underLamp' }]);
  });

  it('无伤路线等白狐从佯攻转入真冲锋再拔钉，三灯尽灭后完成最后的反击', () => {
    const s = thirdLamp();
    const r = s.trick!;
    at(s, 11.8);
    expect(r).toMatchObject({ feint: false, focus: 2, baited: false });
    expect(s.foes[0].phase).toBe('aim');
    act(s, 'pin');
    at(s, 12.45, 'pin');
    at(s, 13.5);
    expect(r.lamps.every((lamp) => lamp.broken !== null)).toBe(true);
    expect(s.losses).toEqual([]);
    expect(s.mode).toBe('play');
    expect(s.sounds.filter((e) => e === 'break')).toHaveLength(3);
    at(s, 16.7);
    expect(targets(s)).toEqual(s.foes);
    act(s, 'pin');
    advance(s, 1);
    expect(s).toMatchObject({ mode: 'win', life: 3, trick: { fooled: 3 } });
    expect(s.sounds.filter((e) => e === 'win')).toHaveLength(1);
    expect(s.sounds.filter((e) => e === 'hit')).toHaveLength(1);
  });
});
