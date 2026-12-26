import { describe, expect, it } from 'vitest';
import { findLatestLiveTurn } from '../src/core/deadlock';
import { createInitialState, rewindTo, step, undo } from '../src/core/engine';
import {
  getFarGhost, getGhost, getNextFarGhost, getNextGhost, getPlayer, getStateKey, getTurn,
  isCollapsed, isInstantGateReady,
} from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction } from '../src/core/types';
import { level09 } from '../src/levels/level09';
import { feedbackForEvent } from '../src/ui/feedback';
import { mechanismKey, padCountdowns } from '../src/ui/mechanisms';
import { completedRoute } from '../src/ui/routes';

const { markers } = level09.positions;
const north = level09.verifiedRoute;
const viaH = north.slice(6, 15); // K → X → 北桥 → G → B → 南桥 → L → H → N
const viaI = north.slice(42, 51);
const east: readonly Direction[] = [
  ...north.slice(0, 15),
  'right', 'right', 'right', 'down', 'down', 'left', 'left', 'down', 'down', 'left',
  'down', 'down', 'left', 'left', 'left', 'down', 'left', 'left', 'left', 'up',
  'up', 'up', 'left', 'left', 'right', 'right', 'up',
  ...viaI,
  'up', 'up', 'down', 'down', 'right', 'right', 'right',
  ...north.slice(54),
];

function follow(moves: readonly Direction[]) {
  let state = createInitialState(level09);
  for (const move of moves) {
    const result = step(state, move, level09);
    expect(result.moved, `第 ${getTurn(state) + 1} 步 ${move}`).toBe(true);
    expect(getGhost(result.state, level09)).toEqual(getNextGhost(state, level09));
    expect(getFarGhost(result.state, level09)).toEqual(getNextFarGhost(state, level09));
    state = result.state;
  }
  return state;
}

describe('第九关 六步之前', () => {
  it.each([
    { id: 'north', moves: north, turns: 64, first: 'F', second: 'W' },
    { id: 'east', moves: east, turns: 68, first: 'W', second: 'F' },
  ])('$id 线 $turns 步，两种过门顺序都能分两趟点亮双星', ({ id, moves, turns, first, second }) => {
    for (const swap of [false, true]) {
      const won = follow(swap ? [
        ...moves.slice(0, 6), ...viaI, ...moves.slice(15, 42), ...viaH, ...moves.slice(51),
      ] : moves);
      expect(won.won).toBe(true);
      expect(getTurn(won)).toBe(turns);
      expect(completedRoute(level09, won)?.id).toBe(id);
      expect(won.firstSeal).toEqual({ tile: first, turn: 18 });
      expect(won.doorUnlockedAt).toBe(54);
      const h = ['H', 'B', 'X'], i = ['I', 'C', 'Y'];
      for (const [turn, player, near, far] of [
        [9, 'G', 'K', 'A'], [13, ...(swap ? i : h)], [18, first, 'N', 'L'],
        [45, 'G', 'K', 'A'], [49, ...(swap ? h : i)], [54, second, 'N', 'L'],
      ] as const) {
        const state = rewindTo(won, turn);
        expect(getPlayer(state)).toEqual(markers[player]);
        expect(getGhost(state, level09)).toEqual(markers[near]);
        expect(getFarGhost(state, level09)).toEqual(markers[far]);
      }
      expect(undo(rewindTo(won, 18)).firstSeal).toBeUndefined();
      const before = undo(rewindTo(won, 54));
      expect(before.firstSeal?.tile).toBe(first);
      expect(before.doorUnlockedAt).toBeNull();
      expect(step(before, moves[53], level09).event).toBe('door-unlocked');
    }
  });

  it('进 G 时能看到四步后的蓝影选择，倒数跟随行动、折返和回溯', () => {
    const won = follow(north);
    const countdown = (turn: number) => Object.fromEntries(padCountdowns(rewindTo(won, turn), level09));
    expect(countdown(9)).toEqual({ X: 4 });
    expect(countdown(10)).toEqual({ X: 3, B: 3 });
    expect(countdown(12)).toEqual({ X: 1, B: 1, L: 6 });
    expect(countdown(15)).toEqual({ L: 3, N: 3 });
    expect(countdown(45)).toEqual({ Y: 4 });
    const twice = follow([...north.slice(0, 3), 'right', 'left']);
    expect(padCountdowns(twice, level09).get('A')).toBe(4);
    expect(padCountdowns(undo(twice), level09).get('A')).toBe(5);
  });

  it('最后五格相同，只有蓝影的岔路不同，H 的判定随之改变', () => {
    const correct = follow(north.slice(0, 12));
    // From Y the same bridge is accessible from below. Both paths merge on turn 8.
    const wrong = follow([...north.slice(0, 6), 'right', 'up', ...north.slice(8, 12)]);
    expect(wrong.path.slice(-5)).toEqual(correct.path.slice(-5));
    expect(getStateKey(wrong, level09)).not.toBe(getStateKey(correct, level09));
    expect(getNextGhost(wrong, level09)).toEqual(markers.B);
    expect(getNextFarGhost(wrong, level09)).toEqual(markers.Y);
    expect(isInstantGateReady(correct, level09, 'H')).toBe(true);
    expect(isInstantGateReady(wrong, level09, 'H')).toBe(false);
    for (const dir of ['up', 'right'] as const) {
      const result = step(wrong, dir, level09);
      expect(result.event).toBe('echo-gate-blocked');
      expect(result.state).toBe(wrong);
    }
  });

  it('蓝影走对了，出 G 时走错紫影的岔路仍会被挡，回溯到 G 可以改道', () => {
    const wrong = follow([...north.slice(0, 9), ...viaI.slice(3, 6)]);
    expect(getNextFarGhost(wrong, level09)).toEqual(markers.X);
    expect(getNextGhost(wrong, level09)).toEqual(markers.C);
    expect(step(wrong, 'up', level09).event).toBe('echo-gate-blocked');
    expect(findLatestLiveTurn(wrong, level09)).toBe(9);
    const fixed = viaH.slice(3).reduce((state, dir) => step(state, dir, level09).state, rewindTo(wrong, 9));
    expect(fixed).toEqual(follow(north.slice(0, 15)));
  });

  it('两趟必须用完四块碎桥，紫影踩塌后蓝影仍能踏空重演', () => {
    const won = follow(north);
    for (const turn of [8, 11, 44, 47]) {
      const bridge = won.path[turn];
      expect(isCollapsed(rewindTo(won, turn + 2), level09, bridge)).toBe(false);
      const collapsed = rewindTo(won, turn + 3);
      expect(isCollapsed(collapsed, level09, bridge)).toBe(true);
      expect(getGhost(collapsed, level09)).toEqual(bridge);
      expect(getFarGhost(rewindTo(won, turn + 6), level09)).toEqual(bridge);
      const map = level09.map.map((row, y) => y === bridge.y
        ? row.slice(0, bridge.x) + '#' + row.slice(bridge.x + 1)
        : row);
      expect(findShortestSolution({ ...level09, map })).toBeNull();
    }
  });

  it('路过北星不会提前点亮，从北星直走东星也不能连亮，反馈指出哪只影子错位', () => {
    const early = follow(north.slice(0, 16));
    expect(early.firstSeal).toBeUndefined();
    const lit = step(follow(north.slice(0, 17)), 'down', level09);
    expect(lit.event).toBe('seal-lit');
    expect(feedbackForEvent(lit, lit.state, level09).message).toContain('蓝影踩 L、紫影踩 N');
    expect(mechanismKey(level09)).toContain('蓝影踩 L，紫影踩 N 时，分别点亮 F 和 W');
    const shortcut = follow([...north.slice(0, 18), 'down', 'right', 'right']);
    const missed = step(shortcut, 'right', level09);
    expect(missed.event).toBe('standing-on-b-without-ghost');
    expect(missed.state.doorUnlockedAt).toBeNull();
    expect(feedbackForEvent(missed, missed.state, level09).message).toContain('蓝影没踩 L，紫影已踩 N');
  });

  it('只去掉 X、Y 的蓝影检查就能从外圈抄近路，去掉全部蓝影条件只需一趟', () => {
    const rules = level09.mechanics;
    const noFork = rules.instantGates.map(gate => gate.tile === 'G' ? gate : { ...gate, farSwitch: undefined });
    expect(findShortestSolution({ ...level09, mechanics: { ...rules, instantGates: noFork } })?.turns).toBe(44);
    const mechanics = {
      ...rules,
      instantGates: rules.instantGates.map(gate => ({ ...gate, farSwitch: undefined })),
      persistentDoor: { ...rules.persistentDoor!, farSwitch: undefined },
    };
    expect(findShortestSolution({ ...level09, mechanics })?.turns).toBe(32);
  });
});
