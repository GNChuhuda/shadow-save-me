import { describe, expect, it } from 'vitest';
import {
  act,
  advance,
  avatar,
  circle,
  createDuel,
  dist,
  hint,
  targets,
  type Command,
  type Duel,
} from '../src/borrow/engine';
import { borrowLevels } from '../src/borrow/levels';
import { covered, firePosition, guardRadius, planPass } from '../src/borrow/relay';
import { project } from '../src/borrow/contest';

type Input = readonly [number, Command];
const routes: Record<25 | 26, Input[]> = {
  25: [
    [1.95, 'pin'],
    [4.73, 'turn'],
    [11.58, 'pin'],
    [12.2, 'turn'],
    [14.75, 'turn'],
    [20.7, 'special'],
    [21.05, 'turn'],
    [21.48, 'special'],
    [22.15, 'pin'],
    [25.3, 'turn'],
  ],
  26: [
    [1.87, 'pin'],
    [2.48, 'turn'],
    [10.18, 'pin'],
    [10.8, 'turn'],
    [19.2, 'pin'],
  ],
};

function start(level: 25 | 26) {
  const s = createDuel(borrowLevels.find((l) => l.number === level)!);
  act(s, 'pin');
  return s;
}

function at(s: Duel, t: number, key?: Command) {
  advance(s, t - s.time);
  if (key) act(s, key);
  const r = s.relay!;
  // Exactly one owner, including during the release, catch and handback.
  const owners = Number(r.stolen) + Number(r.carrying) + Number(!!r.pass && !s.flight);
  expect(owners).toBe(s.mode === 'play' && !r.reset ? 1 : 0);
}

function replay(level: 25 | 26, until: number, inputs: Input[] = routes[level]) {
  const s = start(level);
  for (const [t, key] of inputs) if (t <= until) at(s, t, key);
  at(s, until);
  return s;
}

describe('传影 · 飞行中的灵火', () => {
  it('开局等待不移动，调整金乌不挪动影钉，只有白燕能传火', () => {
    const s = createDuel(borrowLevels.find((l) => l.number === 25)!);
    advance(s, 10);
    expect(s.time).toBe(0);
    act(s, 'pin');
    at(s, 1.95);
    expect(targets(s)).toEqual([s.foes[0]]);
    const pin = avatar(s),
      r = s.relay!;
    act(s, 'special');
    act(s, 'turn');
    expect(avatar(s)).toEqual(pin);
    expect(targets(s)).toEqual([]);
    act(s, 'special');
    expect([s.dir, r.otherDir]).toEqual([1, -1]);
    expect(planPass(s, r)?.catchAt).toBeUndefined();
  });

  it('保留原钉，自动换鸟，接火点与金线、轨迹预告一致，接住后仍须送达', () => {
    const s = start(25),
      r = s.relay!;
    at(s, 1.95);
    const preview = planPass(s, r)!;
    const hit = preview.catchAt!;
    expect(firePosition(preview, hit.time)).toEqual(hit.p);
    expect(project(preview.pin, circle(hit.angle), hit.p).distance).toBeLessThan(0.1);
    act(s, 'pin');
    at(s, 2.02, 'special');
    at(s, 2.45, 'pin');
    expect(s.pin).not.toBeNull();
    expect(avatar(s)).toEqual(preview.pin);
    expect(r.selected).toBe('gold');
    expect(s.flight).toBeNull();
    expect(r.pass?.catchAt).toEqual(hit);
    at(s, 3.9);
    expect(r.pass?.result).toMatchObject({ kind: 'catch', p: hit.p });
    at(s, 4.4);
    expect(r).toMatchObject({ carrying: true, player: 0 });
    at(s, 4.73, 'turn');
    at(s, 9.1);
    expect(r.player).toBe(1);
  });

  it('第二轮直传落地归狼，及时折返能接上，失误记入摘星', () => {
    const miss = replay(25, 15, routes[25].slice(0, 3));
    expect(miss.relay!.pass?.result?.kind).toBe('fall');
    at(miss, 16);
    expect(miss.relay).toMatchObject({ mistakes: 1, stolen: true, carrying: false, player: 1 });
    const good = replay(25, 13.8);
    expect(good.relay!.pass?.result?.kind).toBe('catch');
    expect(good.relay!.mistakes).toBe(0);
  });

  it('第三轮可以提前调金乌，也可以放过第一次机会等下一次相遇', () => {
    const wait = replay(25, 22.15, routes[25].slice(0, 5));
    expect(targets(wait)).toHaveLength(1);
    expect(planPass(wait, wait.relay!)?.catchAt).toBeUndefined();
    expect(hint(wait)).toContain('够不到');
    at(wait, 28.53, 'pin');
    at(wait, 35);
    expect(wait.mode).toBe('win');
    const arranged = replay(25, 30);
    expect(arranged.mode).toBe('win');
    expect(arranged.time).toBeLessThan(wait.time);
  });
});

describe('截影 · 白狐的预判', () => {
  it('同一次传火，直传被截；拔钉后折返才能甩开已锁点的白狐', () => {
    const s = start(26);
    at(s, 1.87, 'pin');
    const plan = s.relay!.pass!;
    const lock = plan.guard!.lock;
    expect(lock).toEqual(plan.catchAt!.p);
    expect(covered(plan, plan.catchAt!)).toBe(true);
    const bait = structuredClone(s);
    at(s, 3.25);
    expect(s.foes[1].p).toEqual(lock);
    expect(plan.result?.kind).toBe('block');
    at(s, 3.9);
    expect(s.relay).toMatchObject({ mistakes: 1, stolen: true, player: 0 });
    at(bait, 2.48, 'turn');
    at(bait, 3.9);
    expect(bait.foes[1].lock).toEqual(lock);
    expect(bait.relay!.pass!.result?.kind).toBe('catch');
    expect(dist(bait.relay!.pass!.result!.p, lock)).toBeGreaterThan(guardRadius);
  });

  it('白狐赶不到时，原计划的直传能够抢先接火', () => {
    const s = start(26);
    at(s, 2.42);
    const plan = planPass(s, s.relay!)!;
    expect(plan.catchAt!.time).toBeLessThan(plan.guard!.eta);
    expect(hint(s)).toContain('抢先');
    act(s, 'pin');
    at(s, 3.75);
    expect(s.relay!.pass!.result?.kind).toBe('catch');
  });

  it('连续两次折返会让白狐改防，第三次重复折返反而被截', () => {
    const s = replay(26, 19.5);
    expect(s.relay).toMatchObject({ player: 2, wolf: 0, reversals: 2 });
    const p = s.relay!.pass!;
    expect(p.guard!.readsTurn).toBe(true);
    expect(covered(p, p.catchAt!)).toBe(false);
    const again = structuredClone(s);
    at(again, 19.8, 'turn');
    at(again, 22.45);
    expect(again.relay).toMatchObject({ mistakes: 1, stolen: true, player: 2 });
    at(s, 26);
    expect(s.mode).toBe('win');
  });

  it('回弹动画内提前按折返有效，反复点换鸟或拔钉不会打断接力', () => {
    const s = start(26);
    at(s, 1.87, 'pin');
    at(s, 1.91, 'turn');
    at(s, 1.97, 'pin');
    at(s, 2.04, 'special');
    at(s, 2.52, 'special');
    at(s, 2.83, 'pin');
    at(s, 4.38);
    expect(s.relay).toMatchObject({ carrying: true, reversals: 1, selected: 'gold' });
  });
});

for (const level of [25, 26] as const) {
  describe('第 ' + level + ' 关', () => {
    it.each([24, 60, 120])('在 %i FPS 下能零失误三比零获胜', (fps) => {
      const s = start(level);
      for (const [t, key] of routes[level]) {
        while (s.time + 1 / fps < t && s.mode === 'play') advance(s, 1 / fps);
        at(s, t, key);
      }
      at(s, 35);
      expect(s.mode).toBe('win');
      expect(s.relay).toMatchObject({ player: 3, wolf: 0, mistakes: 0 });
      const before = structuredClone(s.relay);
      at(s, 80, 'pin');
      expect(s.relay).toEqual(before);
      expect(s.sounds.filter((e) => e === 'win')).toHaveLength(1);
    });

    it('只等待会输给紫狼', () => {
      const s = replay(level, 60, []);
      expect(s.mode).toBe('loss');
      expect(s.relay).toMatchObject({ player: 0, wolf: 3 });
    });
  });
}
