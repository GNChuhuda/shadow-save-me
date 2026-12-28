import { describe, it, expect } from 'vitest';
import { Theater, type Input } from '../src/theater/engine';
import { concerts, SEA, RUNWAY, beamSource, missedGoal, sealed, tuned } from '../src/theater/concert';
import { prompt } from '../src/theater/panel';
import { prismPattern, prismChangeProgress } from '../src/theater/prism';

// Each route contains complete takes at 60 Hz. Tuples hold the number of frames,
// direction (right by default), and a single jump on the first frame.
type Hold = [number, Input['move']?, boolean?];
const routes: Record<number, Hold[][]> = {
  16: [
    [[134], [70, 1, true], [110, 0, true], [183, -1], [60, 0, true]],
    [
      [66, 0],
      [48, 1, true],
      [35, 0],
      [48, 1, true],
      [30, 0],
      [35, 1, true],
      [11, 0],
      [35, -1],
      [30, 0],
      [48, -1, true],
      [32, 0],
      [48, -1, true],
      [52, 0],
      [31, -1, true],
      [26, 0],
    ],
  ],
  17: [
    [
      [30],
      [80, 1, true],
      [24, 1, true],
      [40, 0],
      [61, -1],
      [26, -1, true],
      [21, 0],
      [60],
      [25, 1, true],
      [9, 0],
      [58, -1],
      [63, -1, true],
    ],
    [
      [21, 0],
      [33],
      [59, 1, true],
      [65, 1, true],
      [40, 0],
      [26, -1],
      [55, -1, true],
      [56, 0],
      [19],
      [75, 1, true],
      [108, 1, true],
    ],
  ],
  18: [
    [[60], [74, 0, true], [42], [83, 1, true], [68, 0, true]],
    [[65], [89, 0, true], [22], [73, 1, true], [10, 0], [68, 0, true]],
    [[81, 0], [49, 0, true], [48, 0], [48, 1, true], [54, 0], [39, 1, true], [45]],
  ],
  19: [
    [
      [50],
      [66, 0, true],
      [49],
      [83, 1, true],
      [56, 0],
      [79, 0, true],
      [35, -1],
      [82, -1, true],
      [56, 0],
      [78, 0, true],
      [32],
      [136, 1, true],
      [20, 0],
    ],
    [
      [121, 0],
      [49, -1, true],
      [62, 0],
      [48, 0, true],
      [215, 0],
      [48, 0, true],
      [205, 0],
      [77, -1, true],
    ],
  ],
  20: [
    [
      [21, -1],
      [64, 0, true],
      [137, -1],
      [55, 0],
      [83, 0, true],
      [90],
      [55, 0],
      [80, 0, true],
      [139, -1],
      [10, 0],
    ],
    [
      [10, 0],
      [139],
      [34, 0],
      [46, 0, true],
      [55, 0],
      [90, -1],
      [36, 0],
      [47, 0, true],
      [55, 0],
      [137],
      [17, 0],
      [58, 0, true],
    ],
    [
      [77, 0],
      [48, 1, true],
      [76, 0],
      [48, 0, true],
      [60, 0],
      [48, -1, true],
      [61, 0],
      [48, 0, true],
      [62, 0],
      [48, 1, true],
      [116, 0],
      [70, 1, true],
    ],
  ],
};

function stage(n: number) {
  return new Theater(concerts.find((l) => l.number === n)!);
}
function run(t: Theater, steps: Hold[]) {
  for (const [duration, move = 1, jump = false] of steps) {
    for (let frame = 0; frame < duration; frame++) t.step({ move, jump: jump && !frame, play: !t.tick });
  }
}
function record(t: Theater, steps: Hold[]) {
  run(t, steps);
  expect(t.frame.performance?.practice).toBe(true);
  expect(t.frame.spark || t.frame.won).toBe(false);
  expect(t.save()).toBe(true);
}
function prepare(n: number) {
  const t = stage(n);
  for (const steps of routes[n].slice(0, -1)) record(t, steps);
  return t;
}
describe('时间剧场进阶', () => {
  it.each(concerts)(
    '$number $name 可以用正常输入依次取目标、摘星、进环，重试结果一致',
    ({ number, slots, concert }) => {
      const t = prepare(number);
      expect(t.takes).toHaveLength(slots);
      expect(t.canJoin).toBe(false);
      expect(t.frame.performance?.practice).toBe(false);
      expect(t.step({ move: 0 })).toBe(false);
      expect(prompt(t)).toContain('开演');
      const live = routes[number].at(-1)!;
      run(t, live);
      expect(t.frame.won).toBe(true);
      expect(t.frame.spark).toBe(true);
      expect(t.frame.performance?.note).toBe(concert!.notes.length);
      const first = t.frame;
      t.retry();
      expect(t.frame.performance?.note).toBe(0);
      run(t, live);
      expect(t.frame).toEqual(first);
      t.reset();
      expect(t.frame).toEqual(stage(number).frame);
      expect(t.takes).toHaveLength(0);
    }
  );
  it.each(concerts)('$name 的上层不能靠站定搭乘或长按右键通关', ({ number }) => {
    const t = prepare(number);
    for (const move of [0, 1] as const) {
      run(t, [[1200, move]]);
      expect(t.frame.won).toBe(false);
      t.retry();
    }
  });
  it('踏潮可以不摘星通关，撞刺后可以倒带，月光在回退时复原', () => {
    const t = stage(16);
    record(t, [[204], [110, 0, true], [183, -1], [60, 0, true]]);
    run(t, [[130, 0]]);
    expect(t.frame.performance?.reason).toBe('spike');
    expect(t.step({ move: 1 })).toBe(false);
    t.rewind(t.tick);
    const route: Hold[] = [
      [66, 0],
      [48, 1, true],
      [36, 0],
      [48, 1, true],
      [29, 0],
      [29, 1, true],
      [17, 0],
      [34, -1],
      [32, 0],
      [48, -1, true],
      [32, 0],
      [48, -1, true],
      [51, 0],
      [31, -1, true],
      [26, 0],
    ];
    run(t, route.slice(0, 6));
    expect(t.frame.performance?.note).toBe(1);
    t.rewind(29);
    expect(t.frame.performance?.note).toBe(0);
    run(t, route.slice(5));
    expect(t.frame.won).toBe(true);
    expect(t.frame.spark).toBe(false);
  });
  it('不按方向跳跃会随浪板前进，加方向即可脱离，倒带能恢复跟随状态', () => {
    const t = prepare(16);
    run(t, [
      [66, 0],
      [20, 0, true],
    ]);
    const before = t.frame;
    expect(before.performance?.follow).toBe(true);
    expect(before.actor.x).toBeCloseTo(before.performance!.deck!.x);
    run(t, [[4, -1]]);
    expect(t.frame.performance?.follow).toBe(false);
    t.rewind(4);
    expect(t.frame).toEqual(before);
    run(t, [[27, 0]]);
    expect(t.frame.actor.grounded).toBe(true);
    expect(t.frame.actor.x).toBeCloseTo(t.frame.performance!.deck!.x);
    expect(t.frame.failed).toBeUndefined();
  });
  it('折光的光幕需要重复熄灭，熄灭余量与失误都能倒带', () => {
    const t = prepare(17);
    run(t, [[58, 0]]);
    const first = t.frame;
    expect(first.performance?.open).toEqual([24, 0, 24]);
    run(t, [[69, 0]]);
    expect(t.frame.performance?.open).toEqual([0, 24, 0]);
    t.rewind(69);
    expect(t.frame).toEqual(first);
    run(t, [[50, 0], [33], [45, 1, true]]);
    expect(t.frame.performance?.reason).toBe('beam');
    t.rewind(t.tick);
    expect(t.frame.failed).toBeUndefined();
    run(t, routes[17].at(-1)!);
    expect(t.frame.won).toBe(true);
  });
  it('折光的原三跳路线会被换色后的光幕拦住', () => {
    const t = stage(17);
    record(t, [[30], [73, 1, true], [25, 1, true], [39, -1], [63, -1, true]]);
    run(t, [[21, 0], [33], [59, 1, true], [74, 1, true], [108, 1, true]]);
    expect(t.frame.performance).toMatchObject({ note: 1, reason: 'beam' });
    expect(t.frame.won).toBe(false);
  });
  it('折光预览只展示三道光幕的顺序，换色提示跟随拾取和倒带', () => {
    const t = prepare(17);
    const s = t.level.concert!;
    const initial = ['blue', 'pink', 'blue'];
    const swapped = ['pink', 'blue', 'pink'];
    expect([0, 1, 2].map((note) => prismPattern(s, note))).toEqual([initial, swapped, initial]);
    expect(t.tick).toBe(0);
    expect(t.frame.performance?.note).toBe(0);
    run(t, routes[17][1].slice(0, 7));
    const progress = () => prismChangeProgress(t.history, t.tick);
    const pattern = () => prismPattern(s, t.frame.performance!.note);
    t.rewind(t.tick - 290);
    expect(progress()).toBe(0);
    expect(pattern()).toEqual(initial);
    t.rewind(1);
    expect(progress()).toBeUndefined();
    expect(pattern()).toEqual(swapped);
    t.rewind(t.tick - 175);
    expect(progress()).toBeCloseTo(4 / 48);
    t.rewind(4);
    expect(progress()).toBe(0);
    t.rewind(1);
    expect(progress()).toBeUndefined();
    expect(pattern()).toEqual(initial);
  });
  it('折光每次取镜片都对调同色光路，保留剩余时间，倒带后能恢复', () => {
    const t = prepare(17);
    const s = t.level.concert!;
    const curtains = () =>
      s.beams.map((_, i) => t.frame.performance!.open[beamSource(s, t.frame.performance!, i)]);
    const live = routes[17][1];
    run(t, live.slice(0, 7));
    expect(t.frame.performance?.note).toBe(2);
    t.rewind(t.tick - 290);
    expect(curtains()).toEqual([12, 0, 12]);
    t.rewind(1);
    expect(curtains()).toEqual([0, 13, 0]);
    t.rewind(t.tick - 171);
    expect(curtains()).toEqual([6, 0, 6]);
    t.rewind(1);
    expect(curtains()).toEqual([0, 7, 0]);
    t.rewind(t.tick);
    run(t, live);
    expect(t.frame.won).toBe(true);
  });
  it('折光没有折返取第二枚时，即使到达右岸也不会通关', () => {
    const t = prepare(17);
    run(t, routes[17][1].slice(0, 4));
    run(t, [[155, 0], [14], [110, 1, true]]);
    expect(t.frame.won).toBe(false);
    expect(missedGoal(t.level, t.frame)).toBe(true);
    expect(prompt(t)).toContain('镜片 ②');
  });
  it('织桥两次照抄同一段动作只能奏响短弦，换成错开的紫影即可通过', () => {
    const t = stage(18);
    const [blue, purple, live] = routes[18];
    record(t, blue);
    record(t, blue);
    run(t, live);
    expect(t.frame.won).toBe(false);
    expect(t.frame.performance?.note).toBe(1);
    expect(missedGoal(t.level, t.frame)).toBe(true);
    expect(prompt(t)).toContain('缺长弦音符');
    expect(prompt(t)).toContain('改录');
    expect(prompt(t)).toContain('落后');
    expect(t.editLast()).toBe(true);
    t.rewind(t.tick);
    record(t, purple);
    run(t, live);
    expect(t.frame.won).toBe(true);
  });
  it('织桥漏跳第一枚，摘到金星仍会锁环，等两影停下也应提示倒带补跳', () => {
    const t = prepare(18);
    const live = routes[18][2];
    run(t, [[130, 0], ...live.slice(2), [60, 0]]);
    expect(t.frame.spark).toBe(true);
    expect(t.frame.performance?.note).toBe(0);
    expect(missedGoal(t.level, t.frame)).toBe(true);
    expect(prompt(t)).toContain('缺短弦音符');
    expect(prompt(t)).toContain('倒带');
    t.rewind(t.tick - 81);
    run(t, live.slice(1));
    expect(t.frame.won).toBe(true);
    expect(sealed(t.level.concert!, t.frame.performance!)).toBe(false);
  });
  it('织桥误触长弦音符会记住弦长不符的原因，回到起跳前清除', () => {
    const t = stage(18);
    record(t, routes[18][0]);
    record(t, [[61], [74, 0, true], [41], [81, 1, true], [2, 0], [68, 0, true]]);
    run(t, [...routes[18][2].slice(0, 5), [8, 0, true], [70]]);
    expect(t.frame.performance).toMatchObject({ note: 1, offKey: true });
    expect(prompt(t)).toContain('改录');
    t.rewind(t.tick - 280);
    expect(t.frame.performance?.offKey).toBe(false);
    expect(t.frame.performance?.note).toBe(1);
  });
  it('织桥允许两个音符各自弦长的边界，间隔区不计入任意一枚', () => {
    const s = stage(18).level.concert!;
    const deck = (right: number) => ({ left: 0, right, top: 350, x: right / 2, solid: true });
    expect([105, 210, 211, 239, 240, 345].map((n) => [tuned(s, 0, deck(n)), tuned(s, 1, deck(n))])).toEqual([
      [true, false],
      [true, false],
      [false, false],
      [false, false],
      [false, true],
      [false, true],
    ]);
  });
  it('织桥集齐长短弦音符即可进环，金星不参与判定', () => {
    const t = stage(18);
    record(t, [[60], [74, 0, true], [125], [68, 0, true]]);
    record(t, [[65], [89, 0, true], [95], [10, 0], [68, 0, true]]);
    run(t, routes[18][2]);
    expect(t.frame.spark).toBe(false);
    expect(t.frame.performance?.note).toBe(2);
    expect(t.frame.won).toBe(true);
  });
  it('织桥只有一人跳时弦不上升，离开允许范围时断弦', () => {
    const t = stage(18);
    record(t, routes[18][0]);
    run(t, [[60], [22, 0]]);
    expect(t.frame.performance?.deck?.solid).toBe(true);
    expect(t.ghosts()[0].y).toBeLessThan(RUNWAY);
    expect(t.frame.performance?.deck?.top).toBe(SEA);
    run(t, [[120, 0]]);
    expect(t.frame.performance?.deck?.solid).toBe(false);
  });
  it.each([19, 20])('第 %i 关蓝影必须到达倒放区，倒放保留真实等待、起跳和折返', (n) => {
    const t = stage(n);
    run(t, [[30, n === 20 ? -1 : 1]]);
    expect(t.save()).toBe(false);
    t.retry();
    record(t, routes[n][0]);
    const take = t.takes[0];
    for (let i = 0; i < take.length; i += 7) {
      const actual = t.ghosts(i)[0];
      const original = take[take.length - 1 - i].actor;
      expect([actual.x, actual.y]).toEqual([original.x, original.y]);
    }
    expect(t.ghosts(take.length + 5)[0].x).toBe(take[0].actor.x);
  });
  it('逆流直接横穿不破冰会被拦截，改录可以恢复蓝影的原始方向', () => {
    const t = stage(19);
    record(t, [[240]]);
    run(t, [[160, 0]]);
    expect(t.frame.performance?.reason).toBe('beam');
    const end = t.takes[0].at(-1)!;
    expect(t.editLast()).toBe(true);
    expect(t.frame).toEqual(end);
    t.rewind(10);
    expect(t.frame.actor.x).toBeLessThan(end.actor.x);
  });
  it('合奏第二段正放且第一段倒放，错过第一个音符不能跳过顺序', () => {
    const t = prepare(20);
    expect(t.ghosts(120)[1]).toEqual(t.takes[1][120].actor);
    const live = routes[20].at(-1)!.map((step) => [...step] as Hold);
    live[3][2] = false;
    run(t, live);
    expect(t.frame.performance?.note).toBe(0);
    expect(t.frame.won).toBe(false);
    expect(t.frame.actor.x).toBeGreaterThan(1050);
  });
});
