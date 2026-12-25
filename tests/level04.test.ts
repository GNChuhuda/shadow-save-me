import { describe, expect, it } from 'vitest';
import { createInitialState, step } from '../src/core/engine';
import { getGhost, getPlayer, getTurn, isCollapsed } from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction, GameState, StepResult } from '../src/core/types';
import { level04 } from '../src/levels/level04';

function play(
  route: readonly Direction[],
  initial: GameState = createInitialState(level04),
): { state: GameState; results: StepResult[] } {
  return route.reduce<{ state: GameState; results: StepResult[] }>(
    ({ state, results }, direction) => {
      const result = step(state, direction, level04);
      return { state: result.state, results: [...results, result] };
    },
    { state: initial, results: [] },
  );
}

const route = level04.verifiedRoute;
const { markers } = level04.positions;

describe('第四关 二次回响', () => {
  it('从两个方向进入同一个 B 路口，先连过 H、F，再连过 G、I', () => {
    const { state, results } = play(route);
    expect(results.every((result) => result.moved)).toBe(true);
    expect(state.won).toBe(true);
    expect(getTurn(state)).toBe(45);
    expect(state.path[26]).toEqual(markers.D);
    expect(results.filter((result) => result.gate).map((result) => result.gate?.tile))
      .toEqual(['H', 'G', 'I']);

    for (const [turn, player, ghost] of [
      [12, 'H', 'C'],
      [13, 'F', 'B'],
      [38, 'G', 'A'],
      [39, 'I', 'B'],
    ] as const) {
      const atTurn = results[turn - 1].state;
      expect(getPlayer(atTurn)).toEqual(markers[player]);
      expect(getGhost(atTurn, level04)).toEqual(markers[ghost]);
    }
  });

  it('三道门都必须从三格外出发，无法在门口原地折返对齐', () => {
    for (const { tile, ghostSwitch } of level04.mechanics.instantGates) {
      const gate = markers[tile];
      const pad = markers[ghostSwitch];
      expect(Math.abs(gate.x - pad.x) + Math.abs(gate.y - pad.y)).toBe(level04.delay);
    }
  });

  it('最短步数与提示里写的一致', () => {
    expect(findShortestSolution(level04)?.turns).toBe(45);
    expect(level04.hints[2]).toContain('45 步');
  });

  it('上下两座桥的去程、回程可以互换，两条路线都达到最短步数', () => {
    const upperFirst: Direction[] = [
      'left', 'left', 'left', 'left', 'left', 'down', 'down',
      ...route.slice(7, 17),
      'left', 'left', 'left', 'left', 'up', 'up',
      ...route.slice(23),
    ];
    const upper = { x: 9, y: 1 };
    const lower = { x: 9, y: 3 };
    for (const [moves, first, second] of [
      [route, lower, upper],
      [upperFirst, upper, lower],
    ] as const) {
      const { state, results } = play(moves);
      const unlocked = results[12].state;
      expect(isCollapsed(unlocked, level04, first)).toBe(true);
      expect(isCollapsed(unlocked, level04, second)).toBe(false);
      expect(isCollapsed(state, level04, second)).toBe(true);
      expect(state.won).toBe(true);
      expect(getTurn(state)).toBe(45);
    }
  });

  it('影子和你在同一回合分别站上 B 与 F 时，出口门才永久打开', () => {
    const before = play(route.slice(0, 12)).state;
    expect(before.doorUnlockedAt).toBeNull();
    const unlock = step(before, 'up', level04);
    expect(unlock.event).toBe('door-unlocked');
    expect(unlock.state.doorUnlockedAt).toBe(13);
    expect(play(route.slice(13), unlock.state).state.doorUnlockedAt).toBe(13);
  });

  it('从起点直接去 F，影子不在 B 时，出口门保持关闭', () => {
    const nearF = play(['left', 'down', 'down', 'down', 'down', 'left']).state;
    const onF = step(nearF, 'left', level04);
    expect(getPlayer(onF.state)).toEqual(markers.F);
    expect(onF.event).toBe('standing-on-b-without-ghost');
    expect(onF.state.doorUnlockedAt).toBeNull();
  });

  it('两次进 B 前记下的开关不同，互换出路时第一扇门就会挡住玩家', () => {
    const fromC = play(route.slice(0, 10)).state;
    const fromA = play(route.slice(0, 36)).state;
    expect(getPlayer(fromC)).toEqual(markers.B);
    expect(getPlayer(fromA)).toEqual(markers.B);
    expect(play(['down', 'down'], fromC).results[1]).toMatchObject({
      event: 'echo-gate-blocked', gate: { tile: 'G' },
    });
    expect(play(['right', 'right'], fromA).results[1]).toMatchObject({
      event: 'echo-gate-blocked', gate: { tile: 'H' },
    });
  });

  it('开 D 后不能从已经塌陷的原桥返回', () => {
    const atFork = play(route.slice(0, 17)).state;
    const besideBridge = step(atFork, 'left', level04);
    expect(getPlayer(besideBridge.state)).toEqual({ x: 10, y: 3 });
    expect(step(besideBridge.state, 'left', level04).event).toBe('floor-blocked');
  });
});
