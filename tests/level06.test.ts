import { describe, expect, it } from 'vitest';
import { createInitialState, rewindTo, step, undo } from '../src/core/engine';
import { echoPosition, getGhost, getNextGhost, getPlayer, getTurn, isInstantGateReady } from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction } from '../src/core/types';
import { level06 } from '../src/levels/level06';
import { defineLevel } from '../src/levels/schema';
import { completedRoute } from '../src/ui/routes';

const { markers } = level06.positions;
const route = level06.verifiedRoute;
const outer: readonly Direction[] = [
  ...route.slice(0, 19),
  'right', 'up', 'up', 'up', 'left', 'left', 'left', 'down', 'down', 'left', 'left',
  ...route.slice(24),
];

function follow(moves: readonly Direction[]) {
  return moves.reduce((state, direction) => {
    const result = step(state, direction, level06);
    expect(result.moved).toBe(true);
    return result.state;
  }, createInitialState(level06));
}

describe('第六关 镜中回廊', () => {
  it('镜面两侧的墙与通路逐格对应，中央墙不能穿越', () => {
    const axis = (level06.width - 1) / 2;
    for (const row of level06.map) {
      expect(row[axis]).toBe('#');
      for (let x = 0; x < axis; x++) {
        expect(row[x] === '#').toBe(row[2 * axis - x] === '#');
      }
    }
    const map = [...level06.map];
    // The wall replacing the path above the start breaks left-right symmetry.
    map[2] = '##' + map[2].slice(2);
    expect(() => defineLevel({ ...level06, map })).toThrow(/对称/);
    const atF = follow(route.slice(0, 15));
    expect(step(atF, 'right', level06)).toMatchObject({ event: 'wall-blocked', moved: false });
  });

  it('位置预告与实际落点都按三步前的位置左右翻转，上下不变', () => {
    let state = createInitialState(level06);
    for (const direction of route) {
      const next = getNextGhost(state, level06);
      state = step(state, direction, level06).state;
      const ghost = getGhost(state, level06);
      expect(ghost).toEqual(next);
      const past = state.path[getTurn(state) - 3];
      expect(ghost).toEqual(past ? { x: 18 - past.x, y: past.y } : null);
      expect(getPlayer(state).x).toBeLessThan(9);
      if (ghost) expect(ghost.x).toBeGreaterThan(9);
    }
  });

  it('C 对面的落脚点是 G，B 对面是 H，三组落脚点到门均为三格', () => {
    expect(echoPosition(markers.C, level06)).toEqual(markers.G);
    expect(echoPosition(markers.B, level06)).toEqual(markers.H);
    for (const { tile, ghostSwitch } of level06.mechanics.instantGates) {
      const from = echoPosition(markers[ghostSwitch], level06);
      const gate = markers[tile];
      expect(Math.abs(gate.x - from.x) + Math.abs(gate.y - from.y)).toBe(3);
    }
    expect(findShortestSolution({
      ...level06, mechanics: { ...level06.mechanics, mirror: false },
    })).toBeNull();
  });

  it('第一次进 H 只能先去 F，第二次才可穿 D 去 I', () => {
    const beforeG = follow(route.slice(0, 8));
    expect(isInstantGateReady(beforeG, level06, 'G')).toBe(true);
    const firstH = follow(route.slice(0, 12));
    expect(step(firstH, 'down', level06)).toMatchObject({ moved: false, event: 'exit-door-blocked' });
    const won = follow(route);
    expect(won.won).toBe(true);
    expect(won.doorUnlockedAt).toBe(15);
    for (const [turn, player, ghost] of [
      [9, 'G', 'A'], [12, 'H', 'C'], [15, 'F', 'B'],
      [27, 'G', 'A'], [30, 'H', 'C'], [33, 'I', 'B'],
    ] as const) {
      const atTurn = rewindTo(won, turn);
      expect(getPlayer(atTurn)).toEqual(markers[player]);
      expect(getGhost(atTurn, level06)).toEqual(markers[ghost]);
    }
    expect(won.path[31]).toEqual(markers.D);
    expect(completedRoute(level06, won)?.id).toBe('inner');
    expect(findShortestSolution(level06)?.turns).toBe(38);
  });

  it('从起点抄近路不经过 A 的对面，影子不能开 G，撞门不改时间线', () => {
    const before = follow(['down', 'down', 'right', 'right']);
    const blocked = step(before, 'right', level06);
    expect(blocked.event).toBe('echo-gate-blocked');
    expect(blocked.state).toBe(before);
    expect(getNextGhost(before, level06)).not.toEqual(markers.A);
  });

  it('撤销与回溯都会恢复镜像站位、下一步预告和门锁', () => {
    const opened = follow(route.slice(0, 15));
    const before = undo(opened);
    expect(before.doorUnlockedAt).toBeNull();
    expect(getNextGhost(before, level06)).toEqual(markers.B);
    expect(rewindTo(follow(route), 14)).toEqual(before);
    expect(step(before, 'right', level06).state).toEqual(opened);
  });

  it('外廊可以独立走通，开门前经过内廊不影响回程成绩', () => {
    const won = follow(outer);
    expect(won.won).toBe(true);
    expect(getTurn(won)).toBe(44);
    expect(completedRoute(level06, won)?.id).toBe('outer');
    const detour = follow([
      ...outer.slice(0, 6), 'right', 'right', 'right', 'left', 'left', 'left', ...outer.slice(6),
    ]);
    expect(detour.won).toBe(true);
    expect(completedRoute(level06, detour)?.id).toBe('outer');
  });
});
