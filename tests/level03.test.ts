import { describe, expect, it } from 'vitest';
import { isDeadEnd } from '../src/core/deadlock';
import { createInitialState, step, undo } from '../src/core/engine';
import { getGhost, getPlayer, isCollapsed } from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction, GameState, Point, StepResult } from '../src/core/types';
import { level03 } from '../src/levels/level03';
import { defineLevel } from '../src/levels/schema';

function play(
  route: readonly Direction[],
  initial: GameState = createInitialState(level03),
): { state: GameState; results: StepResult[] } {
  return route.reduce<{ state: GameState; results: StepResult[] }>(
    ({ state, results }, direction) => {
      const result = step(state, direction, level03);
      return { state: result.state, results: [...results, result] };
    },
    { state: initial, results: [] },
  );
}

const FIRST_BRIDGE: Point = { x: 5, y: 4 };
const SECOND_BRIDGE: Point = { x: 12, y: 5 };

describe('第三关 易碎的来路', () => {
  it('三组开关与门均相隔 3 格，必须把每一步都用来靠近对应的门', () => {
    for (const { tile, ghostSwitch } of level03.mechanics.instantGates) {
      const gate = level03.positions.markers[tile];
      const pad = level03.positions.markers[ghostSwitch];
      expect(Math.abs(gate.x - pad.x) + Math.abs(gate.y - pad.y)).toBe(level03.delay);
    }
  });

  it('记录的路线 29 步通关，在第 11、24、26 步依次穿过 G、H、I', () => {
    const { state, results } = play(level03.verifiedRoute);
    expect(state.won).toBe(true);
    expect(results.every((result) => result.moved)).toBe(true);
    expect(results.flatMap((result, i) => result.gate ? [[i + 1, result.gate.tile]] : []))
      .toEqual([[11, 'G'], [24, 'H'], [26, 'I']]);
    expect(findShortestSolution(level03)?.turns).toBe(29);
    expect(level03.verifiedRoute).toHaveLength(29);
    expect(level03.hints[2]).toContain('29 步');
  });

  it('过 G 前须保留第一座桥，用普通地面替换裂纹才可走 25 步捷径', () => {
    const shortcut = play(['down', 'down', 'left', 'left', 'right']).state;
    expect(isDeadEnd(shortcut, level03)).toBe(true);
    const blocked = step(shortcut, 'right', level03);
    expect(blocked.moved).toBe(false);
    expect(blocked.event).toBe('floor-blocked');
    expect(blocked.state).toBe(shortcut);

    const solid = defineLevel({
      ...level03,
      map: level03.map.map((row, y) => y === FIRST_BRIDGE.y ? row.replace('*', '.') : row),
    });
    expect(findShortestSolution(solid)?.turns).toBe(25);
  });

  it('踩上第一座桥后第三步才塌陷，撤销这一步会恢复地板', () => {
    const { results } = play(level03.verifiedRoute.slice(0, 13));
    expect(getPlayer(results[9].state)).toEqual(FIRST_BRIDGE);
    expect(isCollapsed(results[9].state, level03, FIRST_BRIDGE)).toBe(false);
    expect(isCollapsed(results[11].state, level03, FIRST_BRIDGE)).toBe(false);
    expect(results[12].collapsed).toEqual([FIRST_BRIDGE]);
    expect(isCollapsed(results[12].state, level03, FIRST_BRIDGE)).toBe(true);
    const restored = undo(results[12].state);
    expect(restored).toEqual(results[11].state);
    expect(isCollapsed(restored, level03, FIRST_BRIDGE)).toBe(false);
  });

  it('下路能在两步内折返第二座桥，影子踩塌桥时你正好回到 B', () => {
    const { state, results } = play(level03.verifiedRoute.slice(0, 23));
    expect(state.path.slice(19)).toEqual([
      level03.positions.markers.B,
      SECOND_BRIDGE,
      level03.positions.markers.C,
      SECOND_BRIDGE,
      level03.positions.markers.B,
    ]);
    expect(results[22].collapsed).toEqual([SECOND_BRIDGE]);
    expect(step(state, 'right', level03).event).toBe('floor-blocked');
  });

  it('上路只需过一次第二座桥，先到 C 再到 B，31 步也能通关', () => {
    const { state, results } = play([
      ...level03.verifiedRoute.slice(0, 12),
      'up', 'up', 'right', 'right', 'up', 'right', 'right', 'right',
      'down', 'down', 'down', 'down', 'left', 'down', 'down', 'down',
      'left', 'left', 'left',
    ]);
    expect(results.every((result) => result.moved)).toBe(true);
    expect(state.won).toBe(true);
    expect(state.path).toHaveLength(32);
    expect(state.path.filter(({ x, y }) => x === SECOND_BRIDGE.x && y === SECOND_BRIDGE.y)).toHaveLength(1);
    expect(getGhost(results[25].state, level03)).toEqual(level03.positions.markers.C);
    expect(getGhost(results[27].state, level03)).toEqual(level03.positions.markers.B);
  });

  it('从 C 绕过 B 也可进入 H，但再走两步无法开 I', () => {
    const fork = play(level03.verifiedRoute.slice(0, 22)).state;
    const { state, results } = play(['down', 'left', 'down', 'down'], fork);
    expect(results[1].event).toBe('echo-gate-passed');
    expect(results[1].gate?.tile).toBe('H');
    expect(results[3].event).toBe('echo-gate-blocked');
    expect(results[3].gate?.tile).toBe('I');
    expect(isDeadEnd(state, level03)).toBe(true);
  });
});
