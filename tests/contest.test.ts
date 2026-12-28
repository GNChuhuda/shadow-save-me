import { describe, expect, it } from 'vitest';
import {
  act,
  advance,
  avatar,
  createDuel,
  hint,
  targets,
  type Command,
  type Duel,
} from '../src/borrow/engine';
import { collectible, contestCollects, contestSpeed } from '../src/borrow/contest';
import { borrowLevels } from '../src/borrow/levels';

const stage = borrowLevels.find((level) => level.number === 23)!;

function start() {
  const s = createDuel(stage);
  act(s, 'pin');
  return s;
}

// A light belongs either to the arena, a carrier or one of the two scores.
function at(s: Duel, time: number, command?: Command) {
  advance(s, time - s.time);
  if (command) act(s, command);
  const r = s.contest!;
  expect(r.fires.length + r.player + r.wolf + Number(r.carrying) + Number(r.stolen)).toBe(r.next);
}

describe('第 23 关 · 夺影', () => {
  it('白燕和金乌速度与方向彼此独立，换影固定当前位置，白燕不能取火', () => {
    const s = start(),
      r = s.contest!;
    const p = avatar(s);
    const fast = contestSpeed(s, r);
    expect(contestCollects(s, r)).toBe(false);
    act(s, 'turn');
    act(s, 'special');
    expect(avatar(s)).toEqual(p);
    expect([s.dir, r.otherDir]).toEqual([1, -1]);
    expect(contestSpeed(s, r)).toBeLessThan(fast);
    expect(contestCollects(s, r)).toBe(true);
    act(s, 'special');
    expect([s.dir, r.otherDir]).toEqual([-1, 1]);
    expect(contestCollects(s, r)).toBe(false);
    at(s, 0.2, 'pin');
    at(s, 0.65);
    const aboard = avatar(s);
    expect(s.pin).toBeNull();
    act(s, 'special');
    expect(s.pin).not.toBeNull();
    expect(avatar(s)).toEqual(aboard);
    expect(r.carrying).toBe(false);
  });

  it('金乌按预览取走一盏灯火，钉在原地时经过左台的鸟不能代交', () => {
    const s = start(),
      r = s.contest!;
    at(s, 0.6, 'special');
    at(s, 1.25);
    const light = collectible(s, r);
    expect(light).toBeDefined();
    act(s, 'pin');
    expect(r.taking).toBe(light);
    at(s, 1.62);
    expect(r.fires).not.toContain(light);
    expect(r.carrying).toBe(true);
    const pinned = structuredClone(s);
    act(pinned, 'pin');
    at(pinned, 5.8);
    expect(pinned.contest!.player).toBe(0);
    at(s, 5.8);
    expect(r).toMatchObject({ player: 1, carrying: false });
  });

  it('对手抢走携带的灯火后回右台，领先时会侧移躲避回弹线', () => {
    const s = start(),
      r = s.contest!;
    at(s, 0.4, 'special');
    at(s, 1.05, 'pin');
    at(s, 1.45, 'pin');
    at(s, 2);
    expect(r).toMatchObject({ carrying: true, intent: 'steal' });
    at(s, 2.85);
    expect(r).toMatchObject({ carrying: false, stolen: true, intent: 'deliver' });
    at(s, 5.6);
    expect(r).toMatchObject({ stolen: false, wolf: 1, intent: 'dodge' });
  });

  it('双方持火时出击会同时掉火，眩晕不扣生命，掉落的灯火可再次取回', () => {
    const s = start(),
      r = s.contest!;
    at(s, 0.4, 'special');
    at(s, 1.05, 'pin');
    at(s, 1.65, 'turn');
    at(s, 2.2, 'special');
    at(s, 5.9);
    expect(r).toMatchObject({ carrying: true, stolen: true, fires: [] });
    expect(hint(s)).toContain('丢火');
    expect(targets(s)).toEqual(s.foes);
    act(s, 'pin');
    at(s, 6.4, 'special');
    expect(r.fires).toHaveLength(2);
    expect(r).toMatchObject({ carrying: false, stolen: false });
    expect(s.foes[0]).toMatchObject({ hp: 3, phase: 'stun' });
    const dropped = r.fires[0];
    at(s, 6.52, 'turn');
    at(s, 10.5);
    expect(collectible(s, r)).toBe(dropped);
    act(s, 'pin');
    at(s, 11.2);
    expect(r.carrying).toBe(true);
    expect(r.fires).not.toContain(dropped);
  });

  it('交替换影和折返可以三比零获胜，结算后不再计分', () => {
    const s = start(),
      r = s.contest!;
    at(s, 0.04, 'turn');
    at(s, 0.48, 'special');
    at(s, 1, 'pin');
    at(s, 1.42, 'special');
    at(s, 1.86, 'pin');
    at(s, 2.24, 'turn');
    at(s, 4.16, 'special');
    expect(r.player).toBe(1);
    at(s, 5.12, 'pin');
    at(s, 6.48, 'special');
    expect(r.player).toBe(2);
    at(s, 6.9, 'pin');
    at(s, 7.4, 'special');
    at(s, 7.7, 'pin');
    at(s, 8.18, 'turn');
    at(s, 10);
    expect(s.mode).toBe('win');
    expect(r).toMatchObject({ player: 3, wolf: 0 });
    at(s, 60, 'special');
    expect(s.sounds.filter((sound) => sound === 'win')).toHaveLength(1);
    expect(r.wolf).toBe(0);
  });

  it('决胜灯火可以一击同时取火和拦截，最后折返完成三比二', () => {
    const s = start(),
      r = s.contest!;
    act(s, 'special');
    at(s, 0.38, 'pin');
    at(s, 5.25, 'pin');
    at(s, 8.25, 'pin');
    at(s, 8.63, 'turn');
    at(s, 11.25, 'pin');
    at(s, 15);
    expect(r).toMatchObject({ player: 2, wolf: 2 });
    expect(r.fires).toHaveLength(1);
    expect(targets(s)).toHaveLength(1);
    expect(contestCollects(s, r)).toBe(true);
    act(s, 'pin');
    at(s, 15.37, 'turn');
    expect(s.foes[0].phase).toBe('stun');
    at(s, 20);
    expect(s.mode).toBe('win');
    expect(r).toMatchObject({ player: 3, wolf: 2 });
  });

  it('不操作会被紫狼率先送满三盏，只等青线反击也拿不到灯火', () => {
    const idle = start();
    at(idle, 60);
    expect(idle.mode).toBe('loss');
    expect(idle.contest).toMatchObject({ player: 0, wolf: 3 });
    const attack = start();
    for (let i = 0; i < 100; i++) {
      if (!attack.flight && (attack.pin === null || targets(attack).length)) act(attack, 'pin');
      advance(attack, 0.35);
    }
    expect(attack.sounds).toContain('hit');
    expect(attack.contest!.player).toBe(0);
  });
});
