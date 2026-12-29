import { describe, expect, it } from 'vitest';
import { act, advance, createDuel, type Command, type Duel } from '../src/borrow/engine';
import { fieldWarnings } from '../src/borrow/fieldWarnings';
import { fieldHistory } from '../src/borrow/fieldHistory';
import { borrowLevels } from '../src/borrow/levels';

function start(number: number) {
  const s = createDuel(borrowLevels.find((level) => level.number === number)!);
  act(s, 'pin');
  return s;
}

function at(s: Duel, time: number, key?: Command) {
  advance(s, time - s.time);
  if (key) act(s, key);
}

function danger(s: Duel) {
  return fieldWarnings(s).find((w) => w.tone === 'danger');
}

describe('第三章 21–28 关的预警与损失记录', () => {
  it.each([
    { n: 21, time: 5.1, kind: 'fox' },
    { n: 22, time: 8.2, kind: 'wolf' },
    { n: 23, time: 5.9, kind: 'score' },
    { n: 24, time: 3.3, kind: 'whiteFox' },
    { n: 25, time: 9.3, kind: 'score' },
    { n: 26, time: 7.7, kind: 'score' },
    { n: 27, time: 6, kind: 'escape' },
    { n: 28, time: 2.98, kind: 'wolfLamp' },
  ])('第 $n 关先预警再结算，结束后记录冻结，重新开局清空', ({ n, time, kind }) => {
    const s = start(n);
    expect(fieldHistory(s)).toBe('');
    at(s, time);
    const before = structuredClone(s);
    const cue = danger(s);
    expect(cue?.mark).toHaveLength(2);
    expect(s).toEqual(before);
    advance(s, 1.1);
    const hit = s.losses[before.losses.length];
    expect(hit.kind).toBe(kind);
    expect(hit.at).toBeGreaterThan(time);
    expect(hit.p.every(Number.isFinite)).toBe(true);
    if (s.weave) {
      expect(hit.p).toEqual(cue?.mark);
      expect(hit.detail).toBeTruthy();
      expect(hit.wave).toBe(1);
    }

    advance(s, 60);
    expect(s.mode).toBe('loss');
    expect(fieldWarnings(s)).toEqual([]);
    const final = structuredClone(s.losses);
    expect(final).toHaveLength(n === 28 ? 2 : 3);
    expect(final.at(-1)?.at).toBeCloseTo(s.time, 5);
    if (kind === 'score') {
      expect(s.life).toBe(3);
      expect(final.map((e) => e.score)).toEqual(['0∶1', '0∶2', '0∶3']);
    }
    const log = fieldHistory(s);
    expect(log).toContain(kind === 'score' ? '失误与丢分记录' : n === 28 ? '熄灯记录' : '扣血记录');
    expect(log.match(/<li /g)).toHaveLength(final.length);
    expect(log).toContain(final.at(-1)!.at.toFixed(1) + ' 秒');
    if (n === 28) expect(log).toContain('紫狼扑灭下排右灯');
    if (n === 27) expect(log).toContain('紫狼逃出右门');
    advance(s, 3);
    expect(start(n).losses).toEqual([]);
    expect(s.losses).toEqual(final);
  });

  it('22 折返避开紫狼，保留上一击的记录', () => {
    const s = start(22);
    at(s, 8.2);
    expect(danger(s)).toBeDefined();
    act(s, 'turn');
    expect(fieldWarnings(s)).toMatchObject([{ tone: 'safe' }]);
    at(s, 9.4);
    expect(s.life).toBe(2);
    expect(s.losses).toMatchObject([{ kind: 'fox' }]);
  });

  it('23 携火反击前就提示会掉火，掉火本身不算对方得分', () => {
    const s = start(23);
    at(s, 0.4, 'special');
    at(s, 1.05, 'pin');
    at(s, 1.65, 'turn');
    at(s, 2.2, 'special');
    at(s, 5.9);
    expect(fieldWarnings(s).some((w) => w.riskyRelease)).toBe(true);
    act(s, 'pin');
    at(s, 6.4);
    expect(s.losses).toMatchObject([{ kind: 'dropped', score: '0∶0' }]);
  });

  it.each([23, 25])('%i 紫狼抢火和送火得分分开记录', (n) => {
    const s = start(n);
    if (n === 23) {
      at(s, 0.4, 'special');
      at(s, 1.05, 'pin');
      at(s, 1.45, 'pin');
      at(s, 2.4);
    } else {
      at(s, 1.95, 'pin');
      at(s, 4.35, 'pin');
      at(s, 7.25);
    }
    expect(danger(s)).toBeDefined();
    expect(s.losses).toEqual([]);
    advance(s, 0.75);
    expect(s.losses).toMatchObject([{ kind: 'stolen', score: '0∶0' }]);
    expect(fieldHistory(s)).toContain('未计分');
    expect(fieldHistory(s)).not.toContain('+1');
    advance(s, 2.5);
    const log = fieldHistory(s);
    expect(log.indexOf('紫狼 +1')).toBeLessThan(log.indexOf('未计分'));
    expect(log).toContain('0∶1');
    expect(log).not.toContain('−1');
    expect(s.losses).toMatchObject([
      { kind: 'stolen', score: '0∶0' },
      { kind: 'score', score: '0∶1' },
    ]);
  });

  it('25 传火落地只记录一次失误，保留我方已得的分', () => {
    const s = start(25);
    at(s, 1.95, 'pin');
    at(s, 4.73, 'turn');
    at(s, 11.58, 'pin');
    at(s, 13);
    expect(danger(s)?.left).toBeGreaterThan(0);
    expect(s.losses).toEqual([]);
    at(s, 16);
    expect(s.relay!.mistakes).toBe(1);
    expect(s.losses).toMatchObject([{ kind: 'fall', score: '1∶0' }]);
  });

  it.each([true, false])('26 回弹时预输入折返 %s，截火预警与接火结果一致', (turn) => {
    const s = start(26);
    at(s, 1.87, 'pin');
    at(s, 2);
    expect(danger(s)?.left).toBeGreaterThan(0);
    if (turn) {
      act(s, 'turn');
      expect(fieldWarnings(s).map((w) => w.tone)).toEqual(['safe']);
    }
    expect(s.losses).toEqual([]);
    at(s, 4.4);
    expect(s.relay!.carrying).toBe(turn);
    expect(s.losses).toMatchObject(turn ? [] : [{ kind: 'block', score: '0∶0' }]);
  });

  it('26 截火瞬间就记录，回收动画结束后不重复记账', () => {
    const s = start(26);
    at(s, 1.87, 'pin');
    while (s.relay!.pass && !s.relay!.pass.result && s.time < 6) advance(s, 1 / 60);
    expect(s.relay!.pass?.result?.kind).toBe('block');
    expect(fieldHistory(s)).toContain('白狐拦截传火');
    expect(s.losses[0].at).toBeCloseTo(s.time, 1);
    advance(s, 0.6);
    expect(s.losses).toHaveLength(1);
  });

  it('28 白狐灭灯按波次保留，下一波再灭灯才落败', () => {
    const s = start(28);
    at(s, 1.85, 'pin');
    at(s, 4.5);
    expect(danger(s)).toBeDefined();
    at(s, 6.5);
    expect(s.weave!.wave).toBe(2);
    expect(s.life).toBe(2);
    expect(s.losses).toMatchObject([{ kind: 'foxLamp', wave: 1 }]);
    at(s, 10);
    expect(s.mode).toBe('loss');
    expect(s.losses).toMatchObject([
      { kind: 'foxLamp', wave: 1 },
      { kind: 'foxLamp', wave: 2 },
    ]);
  });
});
