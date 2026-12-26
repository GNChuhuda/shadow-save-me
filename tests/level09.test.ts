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
import { completedRoute } from '../src/ui/routes';

const { markers } = level09.positions;
const north = level09.verifiedRoute;
const south: readonly Direction[] = [
  ...north.slice(0, 23),
  'down', 'down', 'down', 'down', 'right', 'right', 'right', 'up', 'up', 'right',
  'right', 'right', 'up', 'up', 'right', 'right', 'left', 'left', 'up', 'down',
  'down', 'down', 'up', 'up', 'up', 'left', 'up', 'up', 'left', 'left',
  'left', 'left', 'down', 'down', 'down', 'left', 'down', 'down', 'left',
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
    { id: 'north', moves: north, turns: 62, unlock: 43, returnRow: 8 },
    { id: 'south', moves: south, turns: 70, unlock: 45, returnRow: 1 },
  ])('$id 线最短 $turns 步，依次过三道双锁，三人同步开启 D', ({
    id, moves, turns, unlock, returnRow,
  }) => {
    const won = follow(moves);
    expect(won.won).toBe(true);
    expect(getTurn(won)).toBe(turns);
    expect(completedRoute(level09, won)?.id).toBe(id);
    expect(won.doorUnlockedAt).toBe(unlock);
    for (const [turn, player, near, far] of [
      [9, 'I', 'K', 'C'], [21, 'G', 'B', 'A'], [22, 'H', 'Y', 'X'], [unlock, 'F', 'N', 'L'],
    ] as const) {
      const state = rewindTo(won, turn);
      expect(getPlayer(state)).toEqual(markers[player]);
      expect(getGhost(state, level09)).toEqual(markers[near]);
      expect(getFarGhost(state, level09)).toEqual(markers[far]);
    }
    const before = undo(rewindTo(won, unlock));
    expect(before.doorUnlockedAt).toBeNull();
    expect(step(before, 'down', level09).event).toBe('door-unlocked');

    // Both bridges are mandatory. For each search keep the return bridge locked
    // until F, retaining its fragile slot so that it still collapses on return.
    const map = level09.map.map((row, y) => y === returnRow ? row.replace('*', 'D') : row);
    expect(findShortestSolution({ ...level09, map })?.turns).toBe(turns);
  });

  it('同一步进 G，离开 A 或 B 的方向错一次就会被 H 挡住', () => {
    const correct = follow(north.slice(0, 21));
    const missedX = follow([...north.slice(0, 15), 'down', 'right', 'right', ...north.slice(18, 21)]);
    const missedY = follow([...north.slice(0, 18), 'right', 'right', 'down']);
    expect(getNextGhost(missedX, level09)).toEqual(markers.Y);
    expect(getNextFarGhost(missedY, level09)).toEqual(markers.X);
    expect(missedX.path.slice(-3)).toEqual(correct.path.slice(-3));
    expect(getStateKey(missedX, level09)).not.toBe(getStateKey(correct, level09));
    for (const state of [missedX, missedY]) {
      expect(getPlayer(state)).toEqual(markers.G);
      expect(isInstantGateReady(state, level09, 'H')).toBe(false);
      const result = step(state, 'right', level09);
      expect(result.event).toBe('echo-gate-blocked');
      expect(result.state).toBe(state);
    }
    expect(isInstantGateReady(correct, level09, 'H')).toBe(true);
    expect(step(correct, 'right', level09).gate?.tile).toBe('H');
  });

  it('L 前的碎桥允许立即折返，紫影踏塌后蓝影仍会重演', () => {
    const won = follow(north);
    const bridge = won.path[36];
    expect(won.path[38]).toEqual(bridge);
    expect(isCollapsed(rewindTo(won, 38), level09, bridge)).toBe(false);
    const collapsed = rewindTo(won, 39);
    expect(isCollapsed(collapsed, level09, bridge)).toBe(true);
    expect(getGhost(collapsed, level09)).toEqual(bridge);
    expect(getFarGhost(rewindTo(won, 42), level09)).toEqual(bridge);
    const blocked = step(collapsed, 'right', level09);
    expect(blocked.event).toBe('floor-blocked');
    expect(blocked.state).toBe(collapsed);
  });

  it('去程经过 F 不算解锁，错过 N 后回溯到折返点可以挽回', () => {
    const withoutFar = follow([...north.slice(0, 34), 'down', 'down', 'down']);
    expect(getPlayer(withoutFar)).toEqual(markers.F);
    expect(getGhost(withoutFar, level09)).toEqual(markers.N);
    expect(withoutFar.doorUnlockedAt).toBeNull();
    const missedN = follow([...north.slice(0, 39), 'down', 'down', 'up', 'down']);
    expect(getPlayer(missedN)).toEqual(markers.F);
    expect(getFarGhost(missedN, level09)).toEqual(markers.L);
    expect(missedN.doorUnlockedAt).toBeNull();
    expect(findLatestLiveTurn(missedN, level09)).toBe(39);
    const corrected = north.slice(39, 43).reduce(
      (state, move) => step(state, move, level09).state, rewindTo(missedN, 39),
    );
    expect(corrected.doorUnlockedAt).toBe(43);
  });

  it('封任何一座碎桥都无法来回，去除蓝影条件会缩短八步', () => {
    for (const bridge of level09.fragile) {
      const map = level09.map.map((row, y) => y === bridge.y ? row.replace('*', '#') : row);
      expect(findShortestSolution({ ...level09, map })).toBeNull();
    }
    const rules = level09.mechanics;
    const mechanics = {
      ...rules,
      instantGates: rules.instantGates.map(gate => ({ ...gate, farSwitch: undefined })),
      persistentDoor: { ...rules.persistentDoor!, farSwitch: undefined },
    };
    expect(findShortestSolution({ ...level09, mechanics })?.turns).toBe(54);
  });
});
