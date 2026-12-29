import { describe, it, expect } from 'vitest';
import {
  act,
  advance,
  createDuel,
  dist,
  hint,
  targets,
  type Duel,
  type Command,
} from '../src/borrow/engine';
import {
  body,
  cutPoint,
  eyeRemaining,
  featherRisk,
  finishing,
  finaleStar,
  goldReady,
  huntGuide,
  progressLeft,
  recoilRisk,
  retryStage,
} from '../src/borrow/finale';
import { opposite } from '../src/borrow/mirror';
import { bossWarnings } from '../src/borrow/bossWarnings';
import { damageHistory, damageTip } from '../src/borrow/damageHud';
import { borrowLevels } from '../src/borrow/levels';

type Input = [number, Command];
const hunt: Input[] = [
  [2.48, 'pin'],
  [7.9, 'pin'],
  [9.17, 'turn'],
  [13.65, 'pin'],
  [14.27, 'special'],
  [15, 'turn'],
  [15.94, 'pin'],
];
const boss: Input[] = [
  [3.52, 'pin'],
  [7, 'pin'],
  [8, 'turn'],
  [10.58, 'pin'],
  [14.08, 'pin'],
  [15.1, 'turn'],
  [17.64, 'pin'],
  [24.9, 'pin'],
  [25.6, 'turn'],
  [28.22, 'pin'],
  [31.16, 'pin'],
  [33.12, 'turn'],
  [38.37, 'pin'],
  [41.3, 'pin'],
  [44.9, 'pin'],
  [49.12, 'pin'],
  [49.72, 'special'],
  [52.37, 'turn'],
  [52.95, 'pin'],
  [53.55, 'special'],
  [56.1, 'pin'],
];
function start(n = 30) {
  const s = createDuel(borrowLevels.find((l) => l.number === n)!);
  act(s, 'pin');
  return s;
}
function play(s: Duel, inputs: Input[], end: number, hz = 60) {
  let t = 0;
  for (const [to, key] of [...inputs, [end, null] as const]) {
    while (t < to - 1e-9) {
      const dt = Math.min(to - t, 1 / hz);
      advance(s, dt);
      t += dt;
    }
    if (key) act(s, key);
  }
  return s;
}
function checkpoint(n: 2 | 3) {
  const s = start();
  s.finale!.phase = n;
  retryStage(s);
  act(s, 'pin');
  return s;
}
describe('29 借刃', () => {
  it('紫狼抵达右门前先提示，突围后保留扣血落点，最后一击也入账', () => {
    const s = start(29);
    const f = s.finale!;
    advance(s, 6.7);
    expect(hint(s, false)).toContain('冲出右门会扣血');
    expect(f.wounds).toHaveLength(0);
    advance(s, 0.5);
    expect(s.life).toBe(2);
    expect(f.wounds).toHaveLength(1);
    expect(f.wounds[0]).toMatchObject({ kind: 'wolf', wave: 1 });
    expect(dist(f.wounds[0].p, s.foes[0].lock)).toBeLessThan(0.025);
    expect(dist(f.wounds[0].p, s.foes[0].p)).toBeGreaterThan(1);
    advance(s, 6);
    expect(s.mode).toBe('loss');
    expect(s.life).toBe(0);
    expect(f.wounds.map((w) => w.kind)).toEqual(['wolf', 'eye', 'wolf']);
    expect(start(29).finale!.wounds).toEqual([]);
  });
  it('每波巨眼从九秒起计，之后间隔 4.6 秒，无敌时不记伤', () => {
    const s = play(start(29), hunt.slice(0, 1), 6.85);
    const f = s.finale!;
    expect(f.wave).toBe(2);
    expect(eyeRemaining(f)).toBeCloseTo(9, 0);
    advance(s, eyeRemaining(f) - 0.05);
    expect(f.wounds).toEqual([]);
    advance(s, 0.1);
    expect(eyeRemaining(f)).toBeCloseTo(4.55, 1);
    expect(f.wounds[0]).toMatchObject({ kind: 'eye', wave: 2 });
    advance(s, 4.6);
    expect(f.wounds[1].at - f.wounds[0].at).toBeCloseTo(4.6, 1);
    advance(s, 4.45);
    s.invincible = 0.3;
    advance(s, 0.2);
    expect(eyeRemaining(f)).toBeGreaterThan(4);
    expect(f.wounds).toHaveLength(2);
    expect(s.life).toBe(1);
  });
  it('小影随鸟飞过较晚的斩线时也会预警，提前飞离不扣血', () => {
    const s = start(29);
    advance(s, 2);
    s.pin = null;
    const f = s.finale!;
    const p = body(s);
    f.blades = [
      { a: [-1, 0], b: [1, 0], left: 0.3 },
      { a: p, b: [0, 0], left: 0.55 },
    ];
    expect(huntGuide(s, f).danger).toBe(true);
    advance(s, 0.7);
    expect(f.wounds).toEqual([]);
    expect(s.life).toBe(3);
  });
  it('按原路线依次提示织墙、等斩、折返与收网，不要求开启轨迹', () => {
    const s = start(29);
    const guide = () => huntGuide(s, s.finale!);
    expect(hint(s, false)).toContain('三秒');
    advance(s, 1.8);
    expect(guide().intercept).toBeDefined();
    expect(guide().action).toBeUndefined();
    for (const [i, [time, key]] of hunt.entries()) {
      advance(s, time - s.time);
      expect(guide().action).toBe(key);
      expect(hint(s, false)).toBe(guide().msg);
      act(s, key);
      if (i === 0) {
        advance(s, 2.5);
        expect(guide().msg).toContain('不用按');
        expect(guide().action).toBeUndefined();
      }
      if (i === 1) {
        advance(s, 0.55);
        expect(guide().msg).toContain('等一拍');
        expect(guide().action).toBeUndefined();
      }
    }
    advance(s, 4);
    expect(s.mode).toBe('win');
    expect(guide().action).toBeUndefined();
  });
  it.each([0.2, 0.4, 0.56])('高亮后延迟 %s 秒按键，也能无伤双擒', (reaction) => {
    const s = start(29);
    let pending: Command | undefined;
    let waiting = 0;
    for (let frame = 0; frame < 21 * 60 && s.mode === 'play'; frame++) {
      advance(s, 1 / 60);
      const { action } = huntGuide(s, s.finale!);
      if (action !== pending) waiting = 0;
      pending = action;
      if (action && ++waiting / 60 >= reaction) {
        act(s, action);
        pending = undefined;
      }
    }
    expect(s.mode).toBe('win');
    expect(s.life).toBe(3);
    expect(s.finale!.double).toBe(true);
  });
  it('未引狐时影斩落空，提示重新钉住，过早引狐则提示稍等', () => {
    const missed = play(start(29), hunt.slice(0, 2), 11.1);
    expect(hint(missed)).toContain('落空');
    expect(huntGuide(missed, missed.finale!).action).toBe('pin');
    const early = play(start(29), [...hunt.slice(0, 2), [8.3, 'turn']], 9.4);
    expect(hint(early)).toContain('太早');
  });
  it.each([30, 60, 120])('每秒 %i 帧，拦狼、引狐，金乌同时收住两只', (hz) => {
    const s = play(start(29), hunt, 21, hz);
    expect(s.mode).toBe('win');
    expect(s.life).toBe(3);
    expect(s.finale!.wave).toBe(3);
    expect(s.finale!.lights.some((l) => l.out === null)).toBe(true);
    expect(finaleStar(s, s.finale!)).toBe(true);
  });
  it('织墙后经过三秒才判定，已破的灯不会在下一波重燃', () => {
    const s = play(start(29), hunt.slice(0, 1), 5.44);
    expect(s.foes[0].hp).toBeGreaterThan(0);
    expect(s.finale!.lights.every((l) => l.out === null)).toBe(true);
    advance(s, 0.1);
    expect(s.foes[0].hp).toBe(0);
    expect(s.finale!.blades[0].left).toBeLessThan(0);
    advance(s, 1.4);
    expect(s.finale!.lights.filter((l) => l.out === null)).toHaveLength(2);
    expect(s.life).toBe(3);
    expect(s.finale!.wounds).toEqual([]);
  });
  it('把小影钉在斩线末端也会受击，影斩只判定一次', () => {
    const s = play(
      start(29),
      [
        [2.48, 'pin'],
        [2.85, 'pin'],
      ],
      5.44
    );
    expect(huntGuide(s, s.finale!).danger).toBe(true);
    expect(s.life).toBe(3);
    advance(s, 0.6);
    expect(s.life).toBe(2);
    expect(s.foes[0].hp).toBe(0);
    advance(s, 1);
    expect(s.finale!.wave).toBe(2);
    expect(s.finale!.wounds).toMatchObject([{ kind: 'slash', wave: 1 }]);
    expect(s.finale!.wounds[0].at).toBeCloseTo(5.48, 1);
  });
  it('收网会撤墙，原线上的斩击仍会落下', () => {
    const s = play(start(29), hunt.slice(0, -1), 15.94);
    expect(targets(s)).toHaveLength(2);
    act(s, 'pin');
    expect(s.finale!.wall).toBeUndefined();
    expect(s.finale!.double).toBe(false);
    advance(s, 0.85);
    expect(s.finale!.double).toBe(true);
  });
  it('不折返时白狐避开影斩。灯光全灭时即使有生命也会失败', () => {
    const s = play(start(29), hunt.slice(0, 2), 11.05);
    expect(s.finale!.wave).toBe(2);
    expect(s.foes[1].hp).toBeGreaterThan(0);
    const dark = play(start(29), hunt.slice(0, 1), 5.3);
    dark.finale!.lights.slice(0, 2).forEach((l) => (l.out = 1));
    advance(dark, 0.3);
    expect(dark.mode).toBe('loss');
    expect(hint(dark)).toBe('灯火尽灭');
    expect(dark.life).toBe(3);
    expect(dark.finale!.wounds).toEqual([]);
  });
});
describe('30 蚀日', () => {
  it.each([30, 60, 120])('每秒 %i 帧，无伤连胜三阶段', (hz) => {
    const s = play(start(), boss, 61, hz);
    expect(s.mode).toBe('win');
    expect(s.finale!.phase).toBe(3);
    expect(progressLeft(s.finale!)).toBe(0);
    expect(finaleStar(s, s.finale!)).toBe(true);
    expect(s.finale!.wounds).toEqual([]);
  });
  it('巨爪打小影，飞羽打飞鸟，分别记录受击位置', () => {
    const s = start();
    const p = body(s);
    advance(s, 8.35);
    expect(featherRisk(s, s.finale!)).toBe(true);
    expect(bossWarnings(s, s.finale!)).toMatchObject([{ mark: 'bird', tone: 'danger' }]);
    advance(s, 1.15);
    expect(s.life).toBe(1);
    expect(s.finale!.wounds).toMatchObject([
      { phase: 1, kind: 'claw', p },
      { phase: 1, kind: 'feather' },
    ]);
    expect(dist(s.finale!.wounds[1].p, p)).toBeGreaterThan(1);
    const dodge = play(start(), [[8.35, 'turn']], 8.35);
    expect(featherRisk(dodge, dodge.finale!)).toBe(false);
    expect(bossWarnings(dodge, dodge.finale!)).toMatchObject([{ tone: 'safe' }]);
    advance(dodge, 1.15);
    expect(dodge.finale!.wounds).toMatchObject([{ kind: 'claw' }]);
  });
  it('最后一斩破甲时也会误伤，跨阶段保留扣血记录，本段重试才清空', () => {
    const s = play(start(), [...boss.slice(0, 7), [18.01, 'pin']], 35.2);
    const f = s.finale!;
    expect(f.phase).toBe(2);
    expect(s.life).toBe(1);
    expect(f.wounds).toMatchObject([
      { phase: 1, kind: 'slash' },
      { phase: 2, kind: 'stealTimeout' },
    ]);
    expect(f.wounds[0].at).toBeCloseTo(20.64, 1);
    expect(f.wounds[1].at).toBeGreaterThan(34);
    expect(damageHistory(f)).toMatch(/第 1 阶段.*红线斩中小影.*第 2 阶段.*夺火超时/);
    expect(damageTip(s, f)).toContain('拔钉传火');
    retryStage(s);
    expect(damageHistory(f)).toBe('');
    expect(s.life).toBe(3);
    expect(f.wounds).toEqual([]);
  });
  it('只在巨爪落地后破甲，出爪前的影斩无效', () => {
    const early = play(start(), [[1.8, 'pin']], 5);
    expect(early.finale!.armor).toBe(3);
    const s = play(start(), boss.slice(0, 1), 6.4);
    expect(s.finale!.strike).toBe(1);
    expect(s.finale!.armor).toBe(3);
    advance(s, 0.2);
    expect(s.finale!.armor).toBe(2);
    advance(s, 2.8);
    expect(s.life).toBeLessThan(3);
  });
  it('转场锁定操作，接火后能自由选择封印。金灯解除截火，青灯解除袭灯', () => {
    const s = play(start(), boss.slice(0, 7), 21);
    const f = s.finale!;
    expect(f.transition).toBeGreaterThan(0);
    act(s, 'turn');
    act(s, 'special');
    act(s, 'pin');
    expect(s.flight).toBeNull();
    expect(f.blades).toHaveLength(1);
    advance(s, 2.2);
    expect(f.phase).toBe(2);
    expect(s.relay!.selected).toBe('white');
    const a = play(start(), boss.slice(0, 10), 29.8);
    expect(a.finale!.lights[1].out).toBeNull();
    expect(a.foes[1].hp).toBe(0);
    const b = play(start(), boss.slice(0, 13), 39.8);
    expect(b.finale!.lights[0].out).toBeNull();
    expect(b.foes[2].hp).toBe(0);
  });
  it('也能按青、赤、金的顺序封印，第三次传火可骗过防折返的白狐', () => {
    const alt: Input[] = [
      [1.9, 'pin'],
      [2.4, 'turn'],
      [8.95, 'pin'],
      [11.88, 'pin'],
      [12.52, 'turn'],
      [15.11, 'pin'],
      [18.08, 'pin'],
    ];
    const s = play(checkpoint(2), alt, 18.5);
    expect(s.finale!.lights.map((l) => l.out === null)).toEqual([true, false, true]);
    expect(s.relay!.pass?.guard?.readsTurn).toBe(true);
    advance(s, 1.49);
    expect(s.relay!.carrying).toBe(true);
    act(s, 'turn');
    advance(s, 2.31);
    act(s, 'pin');
    expect(s.finale!.transition).toBeGreaterThan(0);
    expect(s.life).toBe(3);
    const caught = play(checkpoint(2), [...alt, [18.62, 'turn']], 21.25);
    expect(caught.life).toBe(2);
    expect(caught.finale!.transition).toBe(0);
    expect(caught.finale!.wounds).toMatchObject([{ phase: 2, kind: 'block' }]);
  });
  it('夺火与点灯各有期限，传火途中不显示超时预警', () => {
    const s = checkpoint(2);
    const warnings = () => bossWarnings(s, s.finale!);
    expect(warnings()).toMatchObject([{ label: '夺火倒数', left: 12 }]);
    advance(s, 1.9);
    act(s, 'pin');
    expect(warnings()).toMatchObject([{ label: '金乌接火', tone: 'safe' }]);
    advance(s, 1.75);
    expect(warnings()[0].label).toBe('点灯倒数');
    expect(warnings()[0].left).toBeCloseTo(9, 0);
    advance(s, 8.3);
    expect(warnings()[0].tone).toBe('danger');
    advance(s, 0.85);
    expect(warnings()[0].left).toBeCloseTo(5.8, 0);
    expect(s.life).toBe(2);
  });
  it('灵火落地和接火后未及时点灯是不同的伤害', () => {
    const dropped = play(checkpoint(2), [[8.1, 'pin']], 12);
    expect(dropped.finale!.wounds).toMatchObject([{ phase: 2, kind: 'fall' }]);
    const held = play(checkpoint(2), [[1.9, 'pin']], 5);
    expect(held.relay!.carrying).toBe(true);
    expect(held.finale!.wounds).toEqual([]);
    advance(held, 10);
    expect(held.finale!.wounds).toMatchObject([{ phase: 2, kind: 'lightTimeout' }]);
  });
  it('不封青灯，突袭的紫狼可以熄灭已点亮的灯', () => {
    const s = play(start(), boss.slice(0, 10), 38);
    expect(s.finale!.raidTarget).toBe(1);
    expect(s.foes[2].hp).toBeGreaterThan(0);
    advance(s, 3.1);
    expect(s.finale!.lights[1].out).not.toBeNull();
    expect(s.finale!.raidTarget).toBe(-1);
    expect(s.life).toBe(3);
    expect(s.finale!.wounds).toEqual([]);
  });
  it('在拔钉前区分白狐守点、可以接火和红环会吞火，赤灯点亮后不再误报', () => {
    const s = checkpoint(2);
    const f = s.finale!;
    advance(s, 1.48);
    expect(bossWarnings(s, f).some((w) => w.label === '白狐守落点')).toBe(true);
    advance(s, 0.42);
    expect(bossWarnings(s, f).some((w) => w.riskyRelease)).toBe(false);
    f.hunger = 1.1;
    expect(bossWarnings(s, f).some((w) => w.riskyRelease)).toBe(true);
    f.lights[2].out = null;
    expect(bossWarnings(s, f).some((w) => w.riskyRelease)).toBe(false);
    expect(f.wounds).toEqual([]);
  });
  it('吞火只影响正在空中飞行的灵火，赤灯亮起后不再吞火', () => {
    const s = play(
      checkpoint(2),
      [
        [1.9, 'pin'],
        [2.5, 'turn'],
      ],
      2.95
    );
    const f = s.finale!;
    f.hunger = 0.05;
    expect(bossWarnings(s, f)).toMatchObject([{ mark: 'fire', tone: 'danger' }]);
    advance(s, 0.1);
    expect(s.relay!.pass?.result?.kind).toBe('devoured');
    expect(f.wounds).toEqual([]);
    advance(s, 0.7);
    expect(s.life).toBe(2);
    expect(f.wounds).toMatchObject([{ phase: 2, kind: 'devoured' }]);
    const lit = play(
      checkpoint(2),
      [
        [1.9, 'pin'],
        [2.5, 'turn'],
      ],
      2.95
    );
    lit.finale!.lights[2].out = null;
    lit.finale!.hunger = 0.05;
    advance(lit, 1.5);
    expect(lit.relay!.carrying).toBe(true);
  });
  it('提前预警飞行中的镜斩，折返后解除警告，继续显示暗月倒数', () => {
    const s = play(checkpoint(3), [[4.97, 'pin']], 6.9);
    const f = s.finale!;
    expect(bossWarnings(s, f)).toMatchObject([{ mark: 'body', tone: 'danger' }, { label: '暗月侵蚀' }]);
    advance(s, 0.2);
    act(s, 'turn');
    expect(bossWarnings(s, f).some((w) => w.mark === 'body')).toBe(false);
    advance(s, 1.2);
    expect(f.wounds).toEqual([]);
  });
  it('分身镜斩命中后，保护期内的暗月侵蚀不再记伤', () => {
    const s = play(checkpoint(3), [[4.97, 'pin']], 7.94);
    const f = s.finale!;
    f.timer = 0.12;
    advance(s, 0.3);
    expect(f.timer).toBeGreaterThan(8);
    expect(s.life).toBe(2);
    expect(f.wounds).toMatchObject([{ phase: 3, kind: 'mirrorSlash' }]);
    expect(f.wounds[0].at).toBeCloseTo(7.97, 1);
  });
  it('分身复制的捕获网和白燕提前击中核心的反震分别记伤', () => {
    const net = play(
      checkpoint(3),
      [
        [2.7, 'pin'],
        [4.95, 'special'],
        [5.85, 'pin'],
      ],
      9
    );
    for (let t = 0; t < 45; t++) {
      expect(bossWarnings(net, net.finale!).some((w) => w.mark === 'body')).toBe(true);
      advance(net, 1 / 50);
    }
    advance(net, 0.5);
    expect(net.finale!.wounds).toMatchObject([{ phase: 3, kind: 'mirrorNet' }]);
    const recoil = play(
      checkpoint(3),
      [
        [0.2, 'pin'],
        [0.95, 'pin'],
      ],
      3.5
    );
    expect(recoilRisk(recoil, recoil.finale!)).toBe(true);
    expect(recoil.finale!.wounds).toEqual([]);
    act(recoil, 'pin');
    expect(recoil.finale!.wounds).toMatchObject([{ phase: 3, kind: 'recoil' }]);
  });
  it('分身重演三秒前的折返、换鸟、钉住和飞行位置，复制的墙绕圆心旋转半周', () => {
    const s = checkpoint(3),
      f = s.finale!;
    advance(s, 0.7);
    act(s, 'turn');
    const a = s.angle;
    advance(s, 0.6);
    act(s, 'pin');
    const wall = f.wall!;
    advance(s, 0.15);
    const mid = body(s);
    advance(s, 0.4);
    act(s, 'special');
    const pin = s.pin!;
    advance(s, 1.14);
    expect(f.echo.ghost).toBeUndefined();
    advance(s, 0.71);
    expect(f.echo.ghost!.dir).toBe(-1);
    expect(f.echo.ghost!.angle).toBeCloseTo(a + Math.PI);
    advance(s, 0.55);
    expect(f.echo.wall).toBeUndefined();
    advance(s, 0.2);
    expect(f.echo.wall!.a).toEqual(opposite(wall.a));
    expect(f.echo.wall!.b).toEqual(opposite(wall.b));
    expect(dist(f.echo.ghost!.p, opposite(mid))).toBeLessThan(0.01);
    advance(s, 0.4);
    expect(f.echo.ghost!.selected).toBe('gold');
    expect(f.echo.ghost!.pin).toBeCloseTo(pin + Math.PI);
    advance(s, 6);
    expect(f.echo.samples.length).toBeLessThan(370);
  });
  it('缺少虚影时有交点仍不能收住核心。缚住后停止侵蚀，分身照样复制金网', () => {
    const s = play(start(), boss.slice(0, 17), 52.37);
    const f = s.finale!;
    expect(cutPoint(s, f)).not.toBeNull();
    expect(goldReady(s, f)).toBe(false);
    act(s, 'turn');
    advance(s, 0.58);
    expect(goldReady(s, f)).toBe(true);
    act(s, 'pin');
    const net = f.net!;
    f.timer = 0.02;
    advance(s, 0.6);
    act(s, 'special');
    advance(s, 2.55);
    expect(f.echo.net!.p).toEqual(opposite(net.p));
    expect(bossWarnings(s, f).some((w) => w.label === '暗月侵蚀')).toBe(false);
    expect(s.life).toBe(3);
    expect(finishing(s, f)).toBe(true);
    act(s, 'pin');
    expect(s.mode).toBe('play');
    advance(s, 3.5);
    expect(s.mode).toBe('win');
  });
  it('本段重试清理旧分身、恢复生命，保留累计用时并取消无伤星', () => {
    const s = play(start(), boss.slice(0, 16), 51.5);
    const t = s.time;
    expect(s.finale!.echo.actions.length).toBeGreaterThan(0);
    retryStage(s);
    const f = s.finale!;
    expect(s.mode).toBe('ready');
    expect(s.time).toBe(t);
    expect(s.life).toBe(3);
    expect(f.phase).toBe(3);
    expect(f.echo.actions).toEqual([]);
    expect(f.echo.ghost).toBeUndefined();
    expect(finaleStar(s, f)).toBe(false);
    act(s, 'pin');
    advance(s, 40);
    expect(s.mode).toBe('loss');
    expect(f.wounds.map((w) => w.kind)).toEqual(['eclipse', 'eclipse', 'eclipse']);
    expect(f.wounds[0].at - t).toBeCloseTo(13.5, 1);
    expect(f.wounds[2].at - f.wounds[1].at).toBeCloseTo(9, 1);
  });
});
