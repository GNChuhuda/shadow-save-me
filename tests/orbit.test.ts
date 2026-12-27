import { describe, expect, it } from 'vitest';
import { advance, GOAL_RADIUS, initial, solve, trace, undo } from '../src/orbit/engine';
import type { Move, OrbitLevel, OrbitState } from '../src/orbit/engine';
import { orbitLevels } from '../src/orbit/levels';

const [first, second] = orbitLevels;
const moves: readonly Move[] = [1, 2, -1, -2];

function play(level: OrbitLevel, route: readonly Move[], state = initial(level)): OrbitState {
  return route.reduce((before, move) => advance(level, before, move), state);
}

/** Enumerate the distinct playable situations, including incomplete three-step histories. */
function reachable(level: OrbitLevel, allowed: readonly Move[]): OrbitState[] {
  const states = [initial(level)];
  const visited = new Set<string>();
  for (const state of states) {
    if (state.won) continue;
    for (const move of allowed) {
      const next = advance(level, state, move);
      const key = next.path.slice(-3).join(',') + ':' + next.streak;
      if (visited.has(key)) continue;
      visited.add(key);
      states.push(next);
    }
  }
  return states;
}

describe('星盘光路', () => {
  it('2 点方向的光在 1–5 点弦上转向，反射到 11 点', () => {
    const beam = trace(2, 11, 5, 1);
    expect(beam.bounce?.x).toBeCloseTo(0.5);
    expect(beam.bounce?.y).toBeCloseTo(-Math.sqrt(3) / 6);
    expect(beam.end.x).toBeCloseTo(-0.5);
    expect(beam.end.y).toBeCloseTo(-Math.sqrt(3) / 2);
    expect(beam.hit).toBe(true);
    expect(trace(2, 11, 1, 5)).toEqual(beam);
    expect(trace(2, 10, 1, 5).hit).toBe(false);
  });

  it('目标弧的两端均可接收光线，跨过 12 点时仍然成立', () => {
    for (const sign of [-1, 1]) {
      expect(trace(3, sign * GOAL_RADIUS, 2, 6).hit).toBe(true);
      expect(trace(3, sign * (GOAL_RADIUS + 0.001), 2, 6).hit).toBe(false);
    }
  });

  it('无影子、重合、直径、端点和仅与延长线相交时，直射不计命中', () => {
    const direct = trace(2, 2, 4, null);
    expect(direct.bounce).toBeNull();
    expect(direct.hit).toBe(false);
    expect(direct.end.x).toBeCloseTo(Math.sqrt(3) / 2);
    expect(direct.end.y).toBeCloseTo(-0.5);
    for (const [player, shadow] of [[4, 4], [1, 7], [2, 5], [5, 2], [3, 4], [7, 9]]) {
      expect(trace(2, 2, player, shadow)).toEqual(direct);
    }
  });
});

describe('三拍影弦', () => {
  it('跨两格也只算一拍，跨 12 点按表盘循环', () => {
    expect(play(first, [-2, -1, 2, 2]).path).toEqual([0, 10, 9, 11, 1]);
    const before = play(first, [1, 1, 1]);
    expect(before.won).toBe(false);
    const win = advance(first, before, 2);
    expect(win.won).toBe(true);
    expect(win.path).toEqual([0, 1, 2, 3, 5]);
    expect(advance(first, win, -1)).toBe(win);
    expect(solve(first, win)).toEqual([]);
    expect(undo(first, win)).toEqual(before);
  });

  it('相同的第一道反射，三拍前的行动不同，下一拍只有一条路线能连中', () => {
    const ready = play(second, [2, 2, 2, 2, 2, -1]);
    const late = play(second, [2, 2, 2, 1, 1, 1]);
    for (const state of [ready, late]) {
      expect([state.path[3], state.path[6], state.streak]).toEqual([6, 9, 1]);
    }
    expect(solve(second, ready)).toEqual([2]);
    const won = advance(second, ready, 2);
    expect(won.won).toBe(true);
    expect(undo(second, won)).toEqual(ready);
    for (const move of moves) {
      const miss = advance(second, late, move);
      expect(miss.streak).toBe(0);
      expect(miss.won).toBe(false);
      expect(undo(second, miss)).toEqual(late);
    }
    const start = initial(second);
    expect(start).toEqual({ path: [0], streak: 0, won: false });
    expect(undo(second, start)).toBe(start);
  });

  it('第十二关即使任意切换步幅，始终单向绕圈也无法连中', () => {
    expect(reachable(second, [1, 2]).some(state => state.won)).toBe(false);
    expect(reachable(second, [-1, -2]).some(state => state.won)).toBe(false);
  });

  for (const level of orbitLevels) {
    it(`${level.title}最短 ${level.par} 拍，任意可达局面都有可执行的后续解`, () => {
      const states = reachable(level, moves);
      expect(states.find(state => state.won)!.path.length - 1).toBe(level.par);
      expect(solve(level, initial(level))).toHaveLength(level.par);
      for (const state of states) {
        const hint = solve(level, state);
        expect(play(level, hint, state).won).toBe(true);
      }
    });
  }
});
