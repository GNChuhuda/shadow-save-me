import { describe, expect, it } from 'vitest';
import { isDeadEnd } from '../src/core/deadlock';
import { createInitialState, step, undo } from '../src/core/engine';
import { directions, getGhost, getPlayer, isCollapsed } from '../src/core/rules';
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

const G_BRIDGE: Point = { x: 5, y: 7 };
const C_BRIDGE: Point = { x: 12, y: 8 };

describe('第三关 易碎的来路', () => {
  it('三组开关与门均相隔 3 格，必须把每一步都用来靠近对应的门', () => {
    for (const { tile, ghostSwitch } of level03.mechanics.instantGates) {
      const gate = level03.positions.markers[tile];
      const pad = level03.positions.markers[ghostSwitch];
      expect(Math.abs(gate.x - pad.x) + Math.abs(gate.y - pad.y)).toBe(level03.delay);
    }
  });

  it.each([
    { side: '下', moves: ['down', 'down', 'left', 'left'] as const, bridge: { x: 7, y: 2 } },
    { side: '左', moves: ['left', 'left', 'down', 'down'] as const, bridge: { x: 6, y: 1 } },
  ])('开局向$side走，第 4 步看到影子踩塌入口桥，两条路都能接着通关', ({ moves, bridge }) => {
    const { results, state } = play(moves);
    for (const result of results) {
      expect(result.moved).toBe(true);
      expect(isDeadEnd(result.state, level03)).toBe(false);
      expect(isCollapsed(result.state, level03, G_BRIDGE)).toBe(false);
    }
    expect(getPlayer(results[0].state)).toEqual(bridge);
    expect(results.slice(0, 3).every((result) => !result.collapsed)).toBe(true);
    expect(getGhost(state, level03)).toEqual(bridge);
    expect(results[3].collapsed).toEqual([bridge]);
    expect(play(level03.verifiedRoute.slice(4), state).state.won).toBe(true);
    expect(undo(state)).toEqual(results[2].state);
  });

  it('即使来回试走，首次塌陷前后都还有路可走', () => {
    let states = [createInitialState(level03)];
    for (let turn = 1; turn <= level03.delay + 1; turn++) {
      const moves = states.flatMap((state) => directions.map((dir) => step(state, dir, level03)));
      const legal = moves.filter((move) => move.moved);
      expect(legal.length).toBeGreaterThan(0);
      if (turn === level03.delay + 1) {
        for (const move of legal) expect(move.collapsed).toHaveLength(1);
      }
      states = legal.map((move) => move.state);
      for (const state of states) expect(isDeadEnd(state, level03)).toBe(false);
    }
  });

  it('记录的路线 35 步通关，在第 17、30、32 步依次穿过 G、H、I', () => {
    const { state, results } = play(level03.verifiedRoute);
    expect(state.won).toBe(true);
    expect(results.every((result) => result.moved)).toBe(true);
    expect(results.flatMap((result, i) => result.gate ? [[i + 1, result.gate.tile]] : []))
      .toEqual([[17, 'G'], [30, 'H'], [32, 'I']]);
    expect(findShortestSolution(level03)?.turns).toBe(35);
    expect(level03.verifiedRoute).toHaveLength(35);
    expect(level03.hints[2]).toContain('35 步');
  });

  it('去 A 时须保留 G 前的桥，用普通地面替换裂纹才可走 31 步捷径', () => {
    const shortcut = play([
      ...level03.verifiedRoute.slice(0, 4), 'down', 'down', 'down', 'down', 'left', 'left', 'right',
    ]).state;
    expect(isDeadEnd(shortcut, level03)).toBe(true);
    const blocked = step(shortcut, 'right', level03);
    expect(blocked.moved).toBe(false);
    expect(blocked.event).toBe('floor-blocked');
    expect(blocked.state).toBe(shortcut);

    const solid = defineLevel({
      ...level03,
      map: level03.map.map((row, y) => y === G_BRIDGE.y ? row.replace('*', '.') : row),
    });
    expect(findShortestSolution(solid)?.turns).toBe(31);
  });

  it('踩上 G 前的桥后第三步才塌陷，撤销这一步会恢复地板', () => {
    const { results } = play(level03.verifiedRoute.slice(0, 19));
    expect(getPlayer(results[15].state)).toEqual(G_BRIDGE);
    expect(isCollapsed(results[15].state, level03, G_BRIDGE)).toBe(false);
    expect(isCollapsed(results[17].state, level03, G_BRIDGE)).toBe(false);
    expect(results[18].collapsed).toEqual([G_BRIDGE]);
    expect(isCollapsed(results[18].state, level03, G_BRIDGE)).toBe(true);
    const restored = undo(results[18].state);
    expect(restored).toEqual(results[17].state);
    expect(isCollapsed(restored, level03, G_BRIDGE)).toBe(false);
  });

  it('下路能在两步内折返 C 旁的桥，影子踩塌桥时你正好回到 B', () => {
    const { state, results } = play(level03.verifiedRoute.slice(0, 29));
    expect(state.path.slice(25)).toEqual([
      level03.positions.markers.B,
      C_BRIDGE,
      level03.positions.markers.C,
      C_BRIDGE,
      level03.positions.markers.B,
    ]);
    expect(results[28].collapsed).toEqual([C_BRIDGE]);
    expect(step(state, 'right', level03).event).toBe('floor-blocked');
  });

  it('上路只需过一次 C 旁的桥，先到 C 再到 B，最短 37 步', () => {
    const { state, results } = play([
      ...level03.verifiedRoute.slice(0, 18),
      'up', 'up', 'right', 'right', 'up', 'right', 'right', 'right',
      'down', 'down', 'down', 'down', 'left', 'down', 'down', 'down',
      'left', 'left', 'left',
    ]);
    expect(results.every((result) => result.moved)).toBe(true);
    expect(state.won).toBe(true);
    expect(state.path).toHaveLength(38);
    expect(state.path.filter(({ x, y }) => x === C_BRIDGE.x && y === C_BRIDGE.y)).toHaveLength(1);
    expect(getGhost(results[31].state, level03)).toEqual(level03.positions.markers.C);
    expect(getGhost(results[33].state, level03)).toEqual(level03.positions.markers.B);

    // Close the west entrance to B so C can only be reached via the upper road.
    const { x, y } = level03.positions.markers.B;
    const map = level03.map.map((row, i) => i === y ? row.slice(0, x - 1) + '#' + row.slice(x) : row);
    expect(findShortestSolution(defineLevel({ ...level03, map }))?.turns).toBe(37);
  });

  it('从 C 绕过 B 也可进入 H，但再走两步无法开 I', () => {
    const fork = play(level03.verifiedRoute.slice(0, 28)).state;
    const { state, results } = play(['down', 'left', 'down', 'down'], fork);
    expect(results[1].event).toBe('echo-gate-passed');
    expect(results[1].gate?.tile).toBe('H');
    expect(results[3].event).toBe('echo-gate-blocked');
    expect(results[3].gate?.tile).toBe('I');
    expect(isDeadEnd(state, level03)).toBe(true);
  });
});
