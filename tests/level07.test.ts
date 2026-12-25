import { describe, expect, it } from 'vitest';
import { createInitialState, rewindTo, step, undo } from '../src/core/engine';
import { getGhost, getPlayer, getTile, getTurn, nextBeat } from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction } from '../src/core/types';
import { level07 } from '../src/levels/level07';
import { completedRoute } from '../src/ui/routes';

const inner = level07.verifiedRoute;
const outer: readonly Direction[] = [
  ...inner.slice(0, 26),
  'left', 'left', 'up', 'up',
  'left', 'left', 'left', 'left', 'left', 'left', 'left',
  'down', 'down', 'right', 'right', 'down', 'down',
  ...inner.slice(37),
];
const { markers } = level07.positions;

function follow(moves: readonly Direction[]) {
  let state = createInitialState(level07);
  for (const move of moves) {
    const result = step(state, move, level07);
    expect(result.moved, `第 ${getTurn(state) + 1} 步 ${move}`).toBe(true);
    state = result.state;
  }
  return state;
}

/** Block both a passage and its reflection, leaving the gate rules untouched. */
function seal(x: number, y: number) {
  const map = level07.map.map((row, index) => index !== y ? row :
    [...row].map((tile, col) => col === x || col === level07.width - 1 - x ? '#' : tile).join(''));
  return { ...level07, map };
}

describe('第七关 潮镜岔口', () => {
  it.each([
    { id: 'inner', moves: inner, turns: 53, h: 30, g: 40, pulse: '1', closed: [8, 2] as const },
    { id: 'outer', moves: outer, turns: 59, h: 28, g: 46, pulse: '2', closed: [7, 3] as const },
  ])('$id 的 H 门前后同拍，两次 G 门前后分别为①与②', ({ id, moves, turns, h, g, pulse, closed }) => {
    const won = follow(moves);
    expect(won.won).toBe(true);
    expect(getTurn(won)).toBe(turns);
    expect(completedRoute(level07, won)?.id).toBe(id);
    expect(findShortestSolution(seal(closed[0], closed[1]))?.turns).toBe(turns);
    for (const [turn, gate, pad, beat] of [
      [18, 'G', 'A', '1'], [h, 'H', 'C', pulse], [g, 'G', 'A', '2'],
    ] as const) {
      expect(won.path[turn]).toEqual(markers[gate]);
      expect(getGhost(rewindTo(won, turn), level07)).toEqual(markers[pad]);
      expect(getTile(level07, won.path[turn - 2])).toBe(beat);
      expect(getTile(level07, won.path[turn + 1])).toBe(beat);
    }
    expect(won.doorUnlockedAt).toBe(21);
    expect(won.path[21]).toEqual(markers.F);
    expect(won.path[g + 2]).toEqual(markers.D);
    expect(won.path[g + 3]).toEqual(markers.I);
    for (const turn of [21, g + 3]) {
      expect(getGhost(rewindTo(won, turn), level07)).toEqual(markers.B);
    }
  });

  it('到 G 前就要定好出口，门后无法临时改走另一扇闸', () => {
    const first = follow(inner.slice(0, 18));
    const second = follow(inner.slice(0, 40));
    expect(getPlayer(first)).toEqual(getPlayer(second));
    expect(getGhost(first, level07)).toEqual(getGhost(second, level07));
    expect([nextBeat(first), nextBeat(second)]).toEqual([1, 2]);
    expect(step(first, 'down', level07)).toMatchObject({ event: 'pulse-blocked', pulse: '2' });
    expect(step(second, 'right', level07)).toMatchObject({ event: 'pulse-blocked', pulse: '1' });
    expect(step(first, 'right', level07).moved).toBe(true);
    expect(step(second, 'down', level07).moved).toBe(true);
  });

  it('先到 C 对面再折返两步，能用①进内湾，反而少走六步', () => {
    const early = follow(outer.slice(0, 25));
    const late = follow(inner.slice(0, 27));
    expect(getPlayer(early)).toEqual(getPlayer(late));
    expect([nextBeat(early), nextBeat(late)]).toEqual([2, 1]);
    expect(step(early, 'left', level07).event).toBe('pulse-blocked');
    expect(step(late, 'left', level07).moved).toBe(true);
    expect(undo(undo(late))).toEqual(early);
    expect(outer.length - inner.length).toBe(6);
  });

  it('走起点正上方的短路无法开 D，两个 G 入口缺一不可', () => {
    for (const [x, y] of [[2, 8], [4, 5], [3, 6]]) {
      expect(findShortestSolution(seal(x, y))).toBeNull();
    }
    const opened = follow(inner.slice(0, 21));
    expect(undo(opened).doorUnlockedAt).toBeNull();
    expect(step(undo(opened), 'right', level07).state).toEqual(opened);
  });

  it('镜像不可省，去掉光闸则可走捷径缩短十四步', () => {
    expect(findShortestSolution({ ...level07, mechanics: { ...level07.mechanics, mirror: false } })).toBeNull();
    const map = level07.map.map((row) => row.replace(/[12]/g, '.'));
    expect(findShortestSolution({ ...level07, map })?.turns).toBe(39);
    expect(findShortestSolution(level07)?.turns).toBe(53);
  });
});
