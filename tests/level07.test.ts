import { describe, expect, it } from 'vitest';
import { createInitialState, reset, rewindTo, step, undo } from '../src/core/engine';
import {
  echoPosition, getGhost, getNextGhost, getStateKey, getTile, getTurn,
  mirrorAxis, nextBeat, recordedEcho,
} from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction } from '../src/core/types';
import { level07 } from '../src/levels/level07';
import { defineLevel } from '../src/levels/schema';
import { completedRoute } from '../src/ui/routes';

const inner = level07.verifiedRoute;
const outer: readonly Direction[] = [
  ...inner.slice(0, 17),
  'left', 'right', 'up', 'up', 'right', 'right', 'down', 'down',
  'down', 'right', 'down', 'up', 'down', 'down', 'down', 'down', 'down',
  'down', 'down', 'left', 'left', 'left', 'left', 'up', 'up',
  'up', 'up', 'right', 'right',
  ...inner.slice(40),
];
const { markers } = level07.positions;

function follow(moves: readonly Direction[]) {
  let state = createInitialState(level07);
  const switches: number[] = [];
  for (const move of moves) {
    const preview = getNextGhost(state, level07);
    const result = step(state, move, level07);
    expect(result.moved, `第 ${getTurn(state) + 1} 步 ${move}`).toBe(true);
    state = result.state;
    expect(getGhost(state, level07)).toEqual(preview);
    if (result.event === 'mirror-flipped') switches.push(getTurn(state));
  }
  return { state, switches };
}

function at(turn: number) {
  return follow(inner.slice(0, turn)).state;
}

function changeTile(map: readonly string[], x: number, y: number, cell: string) {
  return map.map((row, index) => index === y ? row.slice(0, x) + cell + row.slice(x + 1) : row);
}

describe('第七关 折光双镜', () => {
  it.each([
    { id: 'inner', moves: inner, turns: 53, flips: [12, 18, 39, 41], j: 43, closed: [9, 4] },
    { id: 'outer', moves: outer, turns: 59, flips: [12, 39, 45, 47], j: 49, closed: [10, 5] },
  ])('$id 线最短 $turns 步，镜面逐步预告正确，先连踩 A、C、B 再借 K 和 B 过门', ({
    id, moves, turns, flips, j, closed,
  }) => {
    const { state: won, switches } = follow(moves);
    expect(won.won).toBe(true);
    expect(getTurn(won)).toBe(turns);
    expect(completedRoute(level07, won)?.id).toBe(id);
    expect(switches).toEqual(flips);
    expect(switches.map(t => getTile(level07, won.path[t]))).toEqual(['M', 'M', 'M', 'M']);
    expect(switches.map(t => mirrorAxis(won, t))).toEqual(['ud', 'lr', 'ud', 'lr']);
    expect(won.doorUnlockedAt).toBe(16);
    expect(won.path[j + 1]).toEqual(markers.D);
    for (const [turn, gate, pad, axis] of [
      [14, 'G', 'A', 'lr'], [15, 'H', 'C', 'ud'], [16, 'F', 'B', 'ud'],
      [j, 'J', 'K', 'ud'], [j + 2, 'I', 'B', 'lr'],
    ] as const) {
      expect(won.path[turn]).toEqual(markers[gate]);
      expect(getGhost(rewindTo(won, turn), level07)).toEqual(markers[pad]);
      expect(mirrorAxis(won, turn - level07.delay)).toBe(axis);
    }

    // Disable only the other player passage. Preserve the complete echo court.
    const map = changeTile(level07.map, closed[0], closed[1], '#');
    expect(findShortestSolution({ ...level07, map })?.turns).toBe(turns);
  });

  it('踏上换镜台即用新镜面记录，排队的脚印不被改写', () => {
    const before = at(11);
    const switched = step(before, 'right', level07);
    expect(switched.event).toBe('mirror-flipped');
    expect(mirrorAxis(before)).toBe('lr');
    expect(mirrorAxis(switched.state)).toBe('ud');
    expect(switched.state.mirrorTrail?.slice(0, -1)).toEqual(before.mirrorTrail);
    expect(recordedEcho(switched.state, level07, 11)).toEqual(markers.A);
    expect(recordedEcho(switched.state, level07, 12)).toEqual(markers.C);
    // At the southern switch the same square is recorded in two different mirrors.
    const south = at(42);
    expect(south.path[39]).toEqual(south.path[41]);
    expect(recordedEcho(south, level07, 39)).not.toEqual(recordedEcho(south, level07, 41));
    expect(getNextGhost(south, level07)).toEqual(markers.K);
    expect(recordedEcho(south, level07, 42)).toEqual(markers.B);
  });

  it('相同的最近三格、节拍、门锁仍须按镜面区分求解状态', () => {
    const head = inner.slice(0, 12);
    const tail = ['down', 'left', 'left'] as const;
    const a = follow([...head, ...tail]).state;
    const b = follow([...head, 'down', 'up', 'down', 'up', 'down', 'up', ...tail]).state;
    expect([getTurn(a), getTurn(b)]).toEqual([15, 21]);
    expect(a.path.slice(-3)).toEqual(b.path.slice(-3));
    expect(nextBeat(a)).toBe(nextBeat(b));
    expect(a.doorUnlockedAt).toBe(b.doorUnlockedAt);
    expect([mirrorAxis(a), mirrorAxis(b)]).toEqual(['ud', 'lr']);
    expect(getNextGhost(a, level07)).toEqual(markers.B);
    expect(getNextGhost(b, level07)).not.toEqual(markers.B);
    expect(getStateKey(a, level07)).not.toBe(getStateKey(b, level07));
  });

  it('撞墙、撞光闸、踩错时机撞 G 不改时间线或镜面', () => {
    const onSwitch = at(12);
    const wrongGate = follow([...inner.slice(0, 13), 'up', 'down']).state;
    for (const [state, direction, event] of [
      [onSwitch, 'right', 'wall-blocked'],
      [onSwitch, 'left', 'pulse-blocked'],
      [wrongGate, 'right', 'echo-gate-blocked'],
    ] as const) {
      const blocked = step(state, direction, level07);
      expect(blocked.moved).toBe(false);
      expect(blocked.event).toBe(event);
      expect(blocked.state).toBe(state);
    }
  });

  it('撤销、回溯和重开同步恢复镜面、光闸、影子与开锁状态', () => {
    const won = at(53);
    for (const t of [12, 16, 18, 39, 41]) {
      const before = rewindTo(won, t - 1);
      const after = rewindTo(won, t);
      expect(before).toEqual(at(t - 1));
      expect(undo(after)).toEqual(before);
      expect(step(before, inner[t - 1], level07).state).toEqual(after);
    }
    expect(rewindTo(won, 0)).toEqual(reset(level07));
    expect(reset(level07).mirrorTrail).toEqual(['lr']);
  });

  it('两种镜像都能从右岸反推左岸，墙和通路逐格匹配', () => {
    for (let y = 1; y < level07.height - 1; y++) {
      for (let x = 1; x < 13; x++) {
        const left = { x, y };
        for (const [axis, right] of [
          ['lr', { x: 26 - x, y }], ['ud', { x: 13 + x, y: 14 - y }],
        ] as const) {
          expect(echoPosition(left, level07, axis)).toEqual(right);
          expect(echoPosition(right, level07, axis)).toEqual(left);
          expect(getTile(level07, left) === '#').toBe(getTile(level07, right) === '#');
        }
      }
    }
  });

  it('拒绝缺失或位于右岸的换镜台，以及只满足单镜对称的地图', () => {
    const missing = level07.map.map(row => row.replaceAll('M', '.'));
    const wrongSide = changeTile(missing, 24, 1, 'M');
    for (const map of [missing, wrongSide]) {
      expect(() => defineLevel({ ...level07, map })).toThrow(/换镜台/);
    }
    const left = changeTile(level07.map, 2, 1, '#');
    const onlyLR = changeTile(left, 24, 1, '#');
    const onlyUD = changeTile(left, 15, 13, '#');
    for (const map of [onlyLR, onlyUD]) {
      expect(() => defineLevel({ ...level07, map })).toThrow(/对称/);
    }
  });

  it('固定镜面无法通关，关掉光闸后可由 53 步缩短至 49 步', () => {
    const variant = (rules: { switchableMirror?: boolean; pulse?: boolean }) =>
      findShortestSolution({ ...level07, mechanics: { ...level07.mechanics, ...rules } });
    expect(variant({ switchableMirror: false })).toBeNull();
    expect(variant({ pulse: false })?.turns).toBe(49);
    expect(findShortestSolution(level07)?.turns).toBe(53);
  });
});
