import { describe, it, expect } from 'vitest';
import {
  act,
  advance,
  circle,
  createDuel,
  dist,
  hint,
  targets,
  type Duel,
  type Command,
} from '../src/borrow/engine';
import { fieldWarnings } from '../src/borrow/fieldWarnings';
import { borrowLevels } from '../src/borrow/levels';
import {
  armored,
  coversWolf,
  crossing,
  gapSide,
  inNet,
  netCenter,
  turnCue,
  wallTime,
} from '../src/borrow/weave';

function start(n: 27 | 28) {
  const s = createDuel(borrowLevels.find((l) => l.number === n)!);
  act(s, 'pin');
  return s;
}

// All times are relative to the start of the wave. Inputs go through the
// actual three-button controller, including flight and wave transitions.
type Input = number | [time: number, command: Command];
function play(s: Duel, times: Input[], fps = 60) {
  const origin = s.time;
  let pin = true;
  for (const input of times) {
    const [at, cmd]: [number, Command] =
      typeof input === 'number' ? [input, pin ? 'pin' : 'special'] : input;
    while (s.time + 1 / fps < origin + at && s.mode === 'play') advance(s, 1 / fps);
    advance(s, origin + at - s.time);
    act(s, cmd);
    if (cmd !== 'turn') pin = cmd === 'special';
  }
}
function settle(s: Duel, fps = 60) {
  const w = s.weave!;
  for (let f = 0; f < 14 * fps && s.mode === 'play' && !w.reset; f++) advance(s, 1 / fps);
  expect(s.mode !== 'play' || w.reset > 0).toBe(true);
  while (w.reset > 0) advance(s, 1 / fps);
}
const turn = (t: number): Input => [t, 'turn'];
const first = [1.55, 2.4, 4],
  scout = [1.26, 2.12, turn(4.65), 5.65],
  twins = [1.43, 2.83, turn(5.7), 7.1];
const block = [1.85, 2.98, turn(4.08), 5.1],
  repair = [1.04, 1.88, 3.81, 4.27, turn(4.52), 5.45],
  slant = [2.04, 3.14, turn(5.01), 5.9];
function defendLast() {
  const s = start(28);
  play(s, block);
  settle(s);
  play(s, repair);
  settle(s);
  expect(s.weave!.wave).toBe(3);
  expect(s.life).toBe(3);
  expect(s.weave!.feint).toBeNull();
  return s;
}
describe('织影与弃影 · 两线相交', () => {
  it('只在有效墙段内相交，端点、缺口、平行和延长线不张网', () => {
    const wall = { a: [-1, 0], b: [1, 0] } as const;
    expect(crossing(wall, [0, -1], [0, 1])?.p).toEqual([0, 0]);
    expect(crossing(wall, [0, 1], wall.a)).toBeNull();
    expect(crossing(wall, [0.92, 1], [0.92, -1])).toBeNull();
    expect(crossing(wall, [-1, 1], [1, 1])).toBeNull();
    expect(crossing(wall, [0, 0.2], [0, 1])).toBeNull();
    expect(inNet([0, 0], [0.18, 0.17])).toBe(false);
    expect(inNet([0, 0], [0.19, 0.12])).toBe(true);
  });
  it('快速换鸟预输入会错开墙端。折返只改变所选鸟，相交才收网', () => {
    const s = start(27),
      w = s.weave!;
    play(s, [1.55, 1.75]);
    advance(s, 0.14);
    expect(w.selected).toBe('gold');
    expect(dist(circle(s.pin!), w.wall!.b)).toBeGreaterThan(0.4);
    const dir = w.otherDir;
    act(s, 'turn');
    expect(w.otherDir).toBe(dir);
    act(s, 'turn');
    expect(netCenter(s, w)).toBeNull();
    act(s, 'pin');
    expect(s.flight).toBeNull();
    advance(s, 2);
    const p = netCenter(s, w);
    expect(p).not.toBeNull();
    act(s, 'pin');
    advance(s, 0.23);
    expect(w.net!.p).toEqual(p);
    expect(w.wall).toBeNull();
    expect(w.net!.caught).toBe(1);
  });
  it('普通白线无伤，影墙按场内时间消散，撞墙后沿墙走向缺口', () => {
    const s = start(27),
      w = s.weave!;
    play(s, [1.54]);
    advance(s, 0.4);
    expect(w.wall!.left).toBeLessThan(wallTime);
    expect(s.foes[0].hp).toBe(2);
    advance(s, 2.1);
    const h = s.foes[0],
      startY = h.p[1];
    expect(h.phase).toBe('stun');
    advance(s, 1.1);
    expect(h.p[1]).toBeGreaterThan(startY);
    advance(s, 2.2);
    expect(w.wall).toBeNull();
    expect(h.phase).toBe('dash');
  });
  it('重织会替换旧墙，曾碰过旧墙的狼仍能被新墙截住', () => {
    const s = start(27),
      w = s.weave!,
      h = s.foes[0];
    play(s, [1.5]);
    advance(s, 2.5);
    const old = w.wall!;
    expect(old.touched.has(h)).toBe(true);
    s.pin = -Math.PI / 3;
    s.angle = Math.PI / 3;
    act(s, 'pin');
    advance(s, 0.4);
    expect(w.wall).not.toBe(old);
    expect(w.wall!.touched.has(h)).toBe(false);
    advance(s, 2.3);
    expect(w.wall!.touched.has(h)).toBe(true);
  });
  it.each([27, 28] as const)('第 %i 关不操作会失败，结算锁定', (n) => {
    const s = start(n);
    advance(s, 40);
    expect(s.mode).toBe('loss');
    expect(s.life).toBe(n === 27 ? 0 : 1);
    const end = s.time;
    act(s, 'pin');
    advance(s, 3);
    expect(s.time).toBe(end);
    expect(s.sounds.filter((e) => e === 'loss')).toHaveLength(1);
  });
});
describe('27 织影', () => {
  it('第一遍金线只能逼出回跳，顺飞不能捉住第二波的狼', () => {
    const s = start(27),
      w = s.weave!;
    play(s, first);
    settle(s);
    play(s, [1.26, 2.12]);
    advance(s, 2.53);
    const jump = w.dodges.get(s.foes[0])!;
    expect(jump.age).toBeLessThan(jump.duration);
    expect(turnCue(s, w)).toBe(true);
    expect(targets(s)).toEqual([]);
    expect(inNet(netCenter(s, w)!, jump.to)).toBe(false);
    act(s, 'pin');
    expect(s.flight).toBeNull();
    while (w.wall) {
      advance(s, 0.025);
      expect(targets(s)).toEqual([]);
    }
    settle(s);
    expect(s.life).toBe(2);
    expect(w.wave).toBe(2);
  });
  it('连续折返两次抵消方向，不能替代实际反扫', () => {
    const s = start(27);
    play(s, first);
    settle(s);
    play(s, [1.26, 2.12, turn(4.65), turn(4.66), 5.65]);
    expect(s.flight?.targets.length ?? 0).toBe(0);
    settle(s);
    expect(s.life).toBe(2);
  });
  it('重织须重新逼出闪避，旧墙的落点不会沿用', () => {
    const s = start(27),
      w = s.weave!;
    play(s, first);
    settle(s);
    play(s, [1.2, 2.1, [5.88, 'special']]);
    expect(w.dodges.size).toBe(1);
    const old = w.wall;
    play(s, [0.07, 0.48]);
    expect(w.wall).not.toBe(old);
    expect(w.dodges.size).toBe(0);
    advance(s, 3.9);
    act(s, 'pin');
    expect(s.flight?.targets.length ?? 0).toBe(0);
  });
  it('末波第一次回跳要等，第二只狼起跳后再反扫能同时捕获', () => {
    const s = start(27),
      w = s.weave!;
    for (const route of [first, scout]) {
      play(s, route);
      settle(s);
    }
    play(s, [1.43, 2.83]);
    advance(s, 2);
    expect(w.dodges.size).toBe(1);
    expect(turnCue(s, w)).toBe(false);
    advance(s, 0.87);
    expect(w.dodges.size).toBe(2);
    expect(turnCue(s, w)).toBe(true);
    expect(hint(s, true)).toContain('折返');
    expect(hint(s, false)).not.toContain('折返');
    act(s, 'turn');
    advance(s, 1.4);
    expect(targets(s)).toHaveLength(2);
  });
  it.each([30, 60, 120])('%i FPS 按实时时序过三波，最后同一网双擒', (fps) => {
    const s = start(27);
    for (const [i, route] of [first, scout, twins].entries()) {
      expect(s.weave!.wave).toBe(i + 1);
      play(s, route, fps);
      expect(s.flight?.targets).toHaveLength(i === 2 ? 2 : 1);
      settle(s, fps);
    }
    expect(s.weave!.double).toBe(true);
    expect(s.life).toBe(3);
    expect(s.mode).toBe('win');
  });
  it('侦察狼撞墙前有甲，撞墙后选择远离金乌的一端', () => {
    const s = start(27),
      w = s.weave!;
    play(s, first);
    settle(s);
    const h = s.foes[0];
    play(s, [1.26]);
    advance(s, 0.5);
    expect(armored(w, h)).toBe(true);
    const wall = w.wall!,
      angle = w.other;
    w.other = Math.atan2(wall.a[1], wall.a[0]);
    expect(gapSide(s, w, wall, 0.25)).toBe(1);
    w.other = Math.atan2(wall.b[1], wall.b[0]);
    expect(gapSide(s, w, wall, 0.75)).toBe(-1);
    w.other = angle;
    advance(s, 1.5);
    expect(armored(w, h)).toBe(false);
    expect(h.phase).toBe('stun');
  });
  it('漏网后只重试余下的狼，分两网通关不得星', () => {
    const s = start(27);
    for (const route of [first, scout, [1.43, 2.83, turn(4.88), 6.08]]) {
      play(s, route);
      settle(s);
    }
    expect(s.life).toBe(2);
    expect(s.foes.filter((h) => h.hp)).toHaveLength(1);
    play(s, twins);
    settle(s);
    expect(s.mode).toBe('win');
    expect(s.weave!.double).toBe(false);
    expect(s.losses).toMatchObject([{ kind: 'escape', wave: 3 }]);
  });
});

describe('28 弃影', () => {
  it('同样的织墙位置，金乌顺飞会漏狐，反扫能保住上灯', () => {
    const s = start(28);
    play(s, [1.85, 2.98]);
    advance(s, 1.1);
    expect(turnCue(s, s.weave!)).toBe(true);
    expect(s.weave!.dodges.has(s.foes[1])).toBe(true);
    advance(s, 1.02);
    expect(targets(s)).toEqual([]);
    settle(s);
    expect(s.life).toBe(2);
    const other = start(28);
    play(other, block);
    settle(other);
    expect(other.life).toBe(3);
  });
  it('第二波捉狐后换白燕，只有反向拉回的白线能在该时刻挡住紫狼', () => {
    for (const reverse of [true, false]) {
      const s = start(28),
        w = s.weave!;
      play(s, block);
      settle(s);
      play(s, repair.slice(0, 4));
      advance(s, 0.25);
      expect(w.selected).toBe('white');
      expect(turnCue(s, w)).toBe(true);
      if (reverse) act(s, 'turn');
      advance(s, 0.93);
      expect(coversWolf(s)).toBe(reverse);
      act(s, 'pin');
      settle(s);
      expect(s.life).toBe(reverse ? 3 : 2);
    }
  });
  it('首波舍灯后仍能用折返补墙和反扫保住两灯', () => {
    const s = start(28);
    for (const route of [[1.85], repair, [1.42, 2.36, turn(5.28), 6.5]]) {
      play(s, route);
      settle(s);
    }
    expect(s.mode).toBe('win');
    expect(s.life).toBe(2);
  });
  it.each([30, 60, 120])('%i FPS 首波挡狼、第二波先网再补、末波斜封保三灯', (fps) => {
    const s = start(28);
    for (const route of [block, repair, slant]) {
      play(s, route, fps);
      settle(s, fps);
      expect(s.life).toBe(3);
    }
    expect(s.mode).toBe('win');
    expect(s.weave!.lights.every((l) => l.out === null)).toBe(true);
  });
  it('首波只挡狼，狐会越墙熄上灯。第二波继续只守墙就会失败', () => {
    const s = start(28);
    play(s, [1.85]);
    settle(s);
    expect(s.life).toBe(2);
    expect(s.weave!.lights[0].out).not.toBeNull();
    play(s, [1.55]);
    settle(s);
    expect(s.mode).toBe('loss');
  });
  it('末波见狐先收，会撤墙放狼连毁下路两灯', () => {
    const s = defendLast();
    play(s, [1.5, 2.79, turn(5.05)]);
    advance(s, 0.92);
    expect(targets(s).map((h) => h.kind)).toEqual(['fox']);
    expect(hint(s)).toContain('撤墙');
    const [, a, b] = s.weave!.lights;
    expect(fieldWarnings(s).find((w) => w.riskyRelease)?.mark).toEqual(a.p);
    act(s, 'pin');
    advance(s, 0.31);
    expect(s.weave!.wall).toBeNull();
    settle(s);
    expect(s.mode).toBe('loss');
    expect(s.weave!.lights.map((l) => l.out !== null)).toEqual([false, true, true]);
    expect(a.out!).toBeGreaterThan(b.out!);
    expect(s.losses).toMatchObject([
      { kind: 'wolfLamp', wave: 3, p: a.p },
      { kind: 'wolfLamp', wave: 3, p: b.p },
    ]);
  });
  it('末波可以留墙放狐，舍掉一灯保住两灯', () => {
    const s = defendLast();
    play(s, [1.5]);
    settle(s);
    expect(s.mode).toBe('win');
    expect(s.life).toBe(2);
    expect(s.weave!.lights.map((l) => l.out !== null)).toEqual([true, false, false]);
  });
  it('原版不折返的摘星路线会漏掉白狐，无法连续保灯', () => {
    const s = start(28);
    for (const route of [
      [1.85, 2.98, 3.89],
      [1.55, 2.15, 3.37, 3.83, 4.19],
      [2.04, 3.14, 4.77],
    ]) {
      play(s, route);
      settle(s);
      if (s.mode === 'loss') break;
    }
    expect(s.mode).toBe('loss');
  });
  it.each([
    { opening: [1.28, 2.82, turn(4.62), 5.75], second: repair, answer: slant, lamps: 3, side: -1 },
    { opening: block, second: [2.22], answer: [1.4, 2.59, turn(4.72), 6.82], lamps: 2, side: 1 },
  ])(
    '连守同侧 $side，白狐诱敌，紫狼突袭另一侧，灭灯不会复燃',
    ({ opening, second, answer, lamps, side }) => {
      const s = start(28),
        w = s.weave!;
      play(s, opening);
      settle(s);
      play(s, second);
      settle(s);
      expect(w.openings).toEqual([side, side]);
      expect(Math.sign(w.feint![1])).toBe(side);
      expect(Math.sign(s.foes[0].lock[1])).toBe(-side);
      expect(hint(s)).toContain('佯攻');
      play(s, answer);
      settle(s);
      expect(s.mode).toBe('win');
      expect(s.life).toBe(lamps);
      expect(w.lights.filter((l) => l.out === null)).toHaveLength(lamps);
    }
  );
});
