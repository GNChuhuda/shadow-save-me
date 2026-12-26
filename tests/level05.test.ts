import { describe, expect, it } from 'vitest';
import { findLatestLiveTurn, isDeadEnd } from '../src/core/deadlock';
import { createInitialState, reset, rewindTo, step, undo } from '../src/core/engine';
import { getGhost, getPlayer, getStateKey, getTile, getTurn, nextBeat } from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction } from '../src/core/types';
import { level05 } from '../src/levels/level05';
import { completedRoute } from '../src/ui/routes';

const { markers } = level05.positions;
const inner = level05.verifiedRoute;
const outer: Direction[] = [
  'up', 'up', 'up', 'up', 'right', 'right', 'right', 'right',
  'right', 'right', 'right', 'down', 'right', 'right', 'right',
  'right', 'right', 'up', 'up', 'up', 'right', 'right', 'right', 'up', 'up',
  'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left',
  ...inner.slice(28), // The return paths converge above A.
];

function follow(directions: readonly Direction[]) {
  let state = createInitialState(level05);
  for (const direction of directions) {
    const result = step(state, direction, level05);
    expect(result.moved, `第 ${getTurn(state) + 1} 步 ${direction}`).toBe(true);
    state = result.state;
  }
  return state;
}

describe('第五关 潮汐回廊', () => {
  it.each([
    { line: 'first', pulse: '1', moves: outer, turns: 54, unlock: 15, back: 38, closedX: 11, closedY: 5 },
    { line: 'second', pulse: '2', moves: inner, turns: 48, unlock: 19, back: 32, closedX: 12, closedY: 6 },
  ])('$pulse 号回廊最短 $turns 步，过同一扇 G 两次，借 B 先开锁再进 I', ({
    line, pulse, moves, turns, unlock, back, closedX, closedY,
  }) => {
    const state = follow(moves);
    expect(state.won).toBe(true);
    expect(getTurn(state)).toBe(turns);
    expect(completedRoute(level05, state)?.id).toBe(line);
    expect(state.doorUnlockedAt).toBe(unlock);
    expect(getTile(level05, state.path[unlock + 1])).toBe(pulse);
    for (const [turn, target, pad] of [
      [unlock - 2, 'G', 'A'], [unlock - 1, 'H', 'C'], [unlock, 'F', 'B'],
      [back + 3, 'G', 'A'], [back + 4, 'J', 'K'], [back + 5, 'I', 'B'],
    ] as const) {
      expect(state.path[turn]).toEqual(markers[target]);
      expect(getGhost(rewindTo(state, turn), level05)).toEqual(markers[pad]);
    }
    // Sealing the other exit from F measures the optimum on this branch.
    const map = level05.map.map((row, y) =>
      y === closedY ? row.slice(0, closedX) + '#' + row.slice(closedX + 1) : row,
    );
    expect(findShortestSolution({ ...level05, map })?.turns).toBe(turns);
  });

  it('同一步到 G，角色、影子、节拍都相同，离开 A 的转向决定下一扇门', () => {
    const viaC = follow(inner.slice(0, 17));
    const viaK = follow([...inner.slice(0, 14), 'down', 'right', 'right']);
    for (const state of [viaC, viaK]) {
      expect(getPlayer(state)).toEqual(markers.G);
      expect(getGhost(state, level05)).toEqual(markers.A);
      expect(getTurn(state)).toBe(17);
    }
    expect(getStateKey(viaC, level05)).not.toBe(getStateKey(viaK, level05));
    expect(step(viaC, 'right', level05).gate?.tile).toBe('H');
    expect(step(viaC, 'down', level05).event).toBe('echo-gate-blocked');
    expect(step(viaK, 'right', level05).event).toBe('echo-gate-blocked');
    expect(step(viaK, 'down', level05).gate?.tile).toBe('J');
  });

  it('相同三格历史到达 F，晚四步开锁反而早六步通关，不能在 F 原地换拍', () => {
    const early = follow(outer.slice(0, 15));
    const late = follow(inner.slice(0, 19));
    expect(early.path.slice(-3)).toEqual(late.path.slice(-3));
    expect(getStateKey(early, level05)).not.toBe(getStateKey(late, level05));
    expect([nextBeat(early), nextBeat(late)]).toEqual([1, 2]);
    expect(step(early, 'up', level05).event).toBe('pulse-blocked');
    expect(step(late, 'right', level05).event).toBe('pulse-blocked');
    for (const state of [early, late]) {
      expect(step(state, 'left', level05).event).toBe('echo-gate-blocked');
      expect(undo(state).doorUnlockedAt).toBeNull();
    }
  });

  it('开锁时下一拍是 ③，两个出口都关，回溯到 G 可以退回方阵换拍', () => {
    const stuck = follow([...outer.slice(0, 10), 'right', 'left', ...outer.slice(10, 15)]);
    expect(stuck.doorUnlockedAt).toBe(17);
    expect(nextBeat(stuck)).toBe(3);
    expect(step(stuck, 'up', level05).event).toBe('pulse-blocked');
    expect(step(stuck, 'right', level05).event).toBe('pulse-blocked');
    expect(findLatestLiveTurn(stuck, level05)).toBe(15);
    const retry = rewindTo(stuck, 15);
    expect(retry.doorUnlockedAt).toBeNull();
    expect(isDeadEnd(step(retry, 'left', level05).state, level05)).toBe(false);
  });

  it('先走南门会被 D 截住，回溯到 G 后仍可重新安排开关顺序', () => {
    const early = follow([...inner.slice(0, 14), 'down', 'right', 'right', 'down', 'down', 'down']);
    expect(step(early, 'down', level05).event).toBe('exit-door-blocked');
    expect(findLatestLiveTurn(early, level05)).toBe(17);
    const retry = rewindTo(early, 14);
    expect(retry).toEqual(follow(inner.slice(0, 14)));
    expect(isDeadEnd(retry, level05)).toBe(false);
  });

  it('撞闸不会推进节拍，闸门换拍时不妨碍离开，撤销与重开恢复节拍', () => {
    const atF = follow(inner.slice(0, 19));
    const blocked = step(atF, 'right', level05);
    expect(blocked).toMatchObject({ moved: false, event: 'pulse-blocked', pulse: '1' });
    expect(blocked.state).toBe(atF);
    const inside = step(blocked.state, 'up', level05).state;
    expect(nextBeat(inside)).toBe(3);
    const left = step(inside, 'up', level05);
    expect(left.moved).toBe(true);
    expect(nextBeat(undo(left.state))).toBe(3);
    expect(rewindTo(left.state, 19)).toEqual(atF);
    expect(nextBeat(reset(level05))).toBe(1);
  });

  it('光闸阻止 44 步的捷径，每一对开关和回声门仍相隔三格', () => {
    const map = level05.map.map((row) => row.replace(/[12]/g, '.'));
    expect(findShortestSolution({ ...level05, map })?.turns).toBe(44);
    expect(findShortestSolution(level05, 47)).toBeNull();
    expect(findShortestSolution(level05)?.turns).toBe(48);
    for (const { tile, ghostSwitch } of level05.mechanics.instantGates) {
      const gate = markers[tile];
      const pad = markers[ghostSwitch];
      expect(Math.abs(gate.x - pad.x) + Math.abs(gate.y - pad.y)).toBe(level05.delay);
    }
  });
});
