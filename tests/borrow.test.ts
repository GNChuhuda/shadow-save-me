import { describe, expect, it } from 'vitest';
import { at, here, move, neighbor, spring, start, type Move, type State } from '../src/borrow/engine';
import { borrowLevels, type BorrowLevel } from '../src/borrow/levels';

const [ferry, birds] = borrowLevels;
const actions: Move[] = ['step', 'pin', 'transfer'];

function advance(level: BorrowLevel, state: State, beats: number) {
  for (let i = 0; i < beats; i++) state = move(level, state, 'step');
  return state;
}

function anchor(level: BorrowLevel, state: State, beats: number) {
  return advance(level, move(level, state, 'pin'), beats);
}

// Pin and transfer cost no beats. Exhaust those decisions before visiting the
// next beat, merging states after a full cycle of all the host paths.
function fastest(level: BorrowLevel, without?: 'pin' | 'transfer' | 'intercept') {
  const seen = new Set<string>();
  let frontier = [start];
  while (frontier.length) {
    const later: State[] = [];
    for (const s of frontier) {
      if (s.won) return s.turns;
      const phases = level.paths.map((path) => s.turns % path.length);
      const key = JSON.stringify([phases, s.host, s.pin, s.star]);
      if (seen.has(key)) continue;
      seen.add(key);
      for (const a of actions) {
        if (a === without) continue;
        const next = move(level, s, a);
        if (next === s || (without === 'intercept' && a === 'pin' && next.host !== s.host)) continue;
        (a === 'step' ? later : frontier).push(next);
      }
    }
    frontier = later;
  }
  return null;
}

describe('第三章 · 借影', () => {
  it('末班渡船在第 2 拍钉住，第 4 拍换船，第 7 拍无星靠岸', () => {
    const wait = anchor(ferry, advance(ferry, start, 2), 1);
    expect(here(ferry, wait)).toEqual(at(ferry, 0, 2));
    expect(here(ferry, wait)).not.toEqual(at(ferry, 0, 3));
    expect(move(ferry, wait, 'transfer')).toBe(wait);
    const overlap = move(ferry, wait, 'step');
    expect(neighbor(ferry, overlap)).toBe(1);
    const aboard = move(ferry, overlap, 'transfer');
    expect(aboard).toMatchObject({ turns: 4, host: 1, pin: null });
    const won = advance(ferry, aboard, 3);
    expect(won).toMatchObject({ won: true, star: false, turns: 7 });
    for (const action of actions) expect(move(ferry, won, action)).toBe(won);
  });

  it('钉住青船影时，即便船已靠岸也不会通关，只有回弹触及星星才会摘星', () => {
    const aboard = move(ferry, anchor(ferry, advance(ferry, start, 2), 2), 'transfer');
    const moored = anchor(ferry, aboard, 3);
    expect(moored).toMatchObject({ turns: 7, won: false, star: false });
    expect(spring(ferry, moored).star).toBe(true);
    expect(move(ferry, moored, 'pin')).toMatchObject({ pin: null, turns: 7, won: true, star: true });
  });

  it('候鸟第 2→5 拍回弹中途换影，第 7→10 拍直接换影，跨周期回到旅人脚下', () => {
    const pinned = anchor(birds, advance(birds, start, 2), 3);
    expect(neighbor(birds, pinned)).toBe(-1);
    const preview = spring(birds, pinned);
    expect(preview.host).toBe(1);
    expect(preview.end).not.toEqual(at(birds, 0, 5));
    const intercepted = move(birds, pinned, 'pin');
    expect(intercepted).toMatchObject({ turns: 5, host: preview.host, pin: null, star: false });
    const meeting = anchor(birds, advance(birds, intercepted, 2), 3);
    expect(neighbor(birds, meeting)).toBe(2);
    expect(spring(birds, meeting).host).toBe(1);
    const purple = move(birds, meeting, 'transfer');
    expect(purple).toMatchObject({ turns: 10, host: 2, pin: null });
    expect(advance(birds, purple, 4)).toMatchObject({ turns: 14, won: true, star: false });

    const onRoof = anchor(birds, purple, 4);
    expect(at(birds, 2, 14)).toEqual(at(birds, 2, 2));
    expect(onRoof).toMatchObject({ won: false, star: false });
    expect(spring(birds, onRoof).star).toBe(true);
    expect(move(birds, onRoof, 'pin')).toMatchObject({ turns: 14, won: true, star: true });
  });

  it('回弹在最先相交的影子处截停，无法穿过它去取后方的星星', () => {
    const level: BorrowLevel = {
      ...birds,
      paths: [
        [
          [0, 0],
          [100, 0],
        ],
        [[80, 0]],
        [[40, 0]],
      ],
      star: [60, 0],
      radius: [10, 5],
    };
    const pinned = anchor(level, start, 1);
    expect(spring(level, pinned)).toEqual({ host: 2, end: [30, 0], star: false });
    expect(move(level, pinned, 'pin')).toMatchObject({ host: 2, star: false });
  });

  it('穷举所有潮汐和飞行周期，不钉影或不换乘均无解，候鸟还必须用回弹截获', () => {
    for (const level of borrowLevels) {
      expect(fastest(level, 'pin')).toBeNull();
      expect(fastest(level, 'transfer')).toBeNull();
    }
    expect(fastest(ferry)).toBe(7);
    expect(fastest(birds)).toBe(14);
    expect(fastest(birds, 'intercept')).toBeNull();
  });
});
