import { describe, expect, it } from 'vitest';
import { isDeadEnd } from '../src/core/deadlock';
import { createInitialState, reset, rewindTo, step, undo } from '../src/core/engine';
import { getGhost, getPlayer, getStateKey, getTile, getTurn, nextBeat } from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction } from '../src/core/types';
import { level05 } from '../src/levels/level05';
import { completedRoute } from '../src/ui/routes';

const second = level05.verifiedRoute;
const first: Direction[] = [
  'down', 'down', 'right', 'down', 'down', 'right', 'right', 'up', 'up', 'up', 'up', 'right',
  'up', 'right', 'right', 'up', 'up', 'right', 'right', 'right', 'right',
  'down', 'down', 'down', 'down', 'down', 'left', 'down', 'down',
  'left', 'left', 'down', 'right', 'right', 'right', 'right', 'up',
  'right', 'up', 'up', 'up', 'up', 'up', 'up', 'up',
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
    { line: 'first', pulse: '1', moves: first, turns: 45, g: 15, closedX: 8, closedY: 3 },
    { line: 'second', pulse: '2', moves: second, turns: 39, g: 13, closedX: 7, closedY: 2 },
  ])('$pulse 号线可独立通关，G 门前后的光闸节拍相同', ({ line, pulse, moves, turns, g, closedX, closedY }) => {
    const state = follow(moves);
    expect(state.won).toBe(true);
    expect(getTurn(state)).toBe(turns);
    expect(completedRoute(level05, state)?.id).toBe(line);
    expect(getTile(level05, state.path[g - 2])).toBe(pulse);
    expect(getTile(level05, state.path[g])).toBe('G');
    expect(getTile(level05, state.path[g + 1])).toBe(pulse);

    // Seal the other exit from G to measure the shortest solution on this line.
    const map = level05.map.map((row, y) =>
      y === closedY ? row.slice(0, closedX) + '#' + row.slice(closedX + 1) : row,
    );
    expect(findShortestSolution({ ...level05, map })?.turns).toBe(turns);
  });

  it('相同三格历史到达 A 时，早两步或晚两步会给出不同的可行路线', () => {
    const atA = follow(second.slice(0, 10));
    const late = follow(['down', 'up', ...second.slice(0, 10)]);
    expect(atA.path.slice(-3)).toEqual(late.path.slice(-3));
    expect(getStateKey(atA, level05)).not.toBe(getStateKey(late, level05));
    expect([nextBeat(atA), nextBeat(late)]).toEqual([2, 1]);
    expect(step(atA, 'right', level05).moved).toBe(true);
    expect(step(late, 'right', level05)).toMatchObject({ event: 'pulse-blocked', pulse: '2' });
    expect(step(late, 'up', level05).moved).toBe(true);
  });

  it('撞闸不会推进节拍，闸门换拍时不妨碍离开，撤销与重开恢复节拍', () => {
    const atA = follow(second.slice(0, 10));
    const blocked = step(atA, 'up', level05);
    expect(blocked).toMatchObject({ moved: false, event: 'pulse-blocked', pulse: '1' });
    expect(blocked.state).toBe(atA);
    const inside = step(blocked.state, 'right', level05).state;
    expect(nextBeat(inside)).toBe(3);
    const left = step(inside, 'up', level05);
    expect(left.moved).toBe(true);
    expect(nextBeat(undo(left.state))).toBe(3);
    expect(rewindTo(left.state, 10)).toEqual(atA);
    expect(nextBeat(reset(level05))).toBe(1);
  });

  it('即使影子准确为 H 开门，走错光闸仍然无法接上 I', () => {
    const atH = follow([...first.slice(0, 29), 'down', 'right', 'right', 'up', 'up', 'right', 'up']);
    expect(getPlayer(atH)).toEqual(level05.positions.markers.H);
    expect(getGhost(atH, level05)).toEqual(level05.positions.markers.C);
    expect(nextBeat(atH)).toBe(1);
    expect(step(atH, 'up', level05)).toMatchObject({ moved: false, event: 'pulse-blocked', pulse: '2' });
    expect(isDeadEnd(atH, level05)).toBe(false);
    const correct = follow(second.slice(0, 34));
    expect(nextBeat(correct)).toBe(2);
    const atI = step(step(correct, 'up', level05).state, 'up', level05);
    expect(atI.gate?.tile).toBe('I');
    expect(getGhost(atI.state, level05)).toEqual(level05.positions.markers.B);
  });

  it('忽略节拍可用 35 步取巧，启用光闸后至少需要 39 步', () => {
    const map = level05.map.map((row) => row.replace(/[12]/g, '.'));
    expect(findShortestSolution({ ...level05, map })?.turns).toBe(35);
    expect(findShortestSolution(level05, 38)).toBeNull();
    expect(findShortestSolution(level05)?.turns).toBe(39);
    for (const { tile, ghostSwitch } of level05.mechanics.instantGates) {
      const gate = level05.positions.markers[tile];
      const pad = level05.positions.markers[ghostSwitch];
      expect(Math.abs(gate.x - pad.x) + Math.abs(gate.y - pad.y)).toBe(level05.delay);
    }
  });
});
