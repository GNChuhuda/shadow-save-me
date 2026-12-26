import { describe, expect, it } from 'vitest';
import { findLatestLiveTurn } from '../src/core/deadlock';
import { createInitialState, step } from '../src/core/engine';
import { getGhost, getPlayer, getTurn, isCollapsed } from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction, GameState, StepResult } from '../src/core/types';
import { level04 } from '../src/levels/level04';
import { completedRoute } from '../src/ui/routes';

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

const upper = level04.verifiedRoute;
const lower: readonly Direction[] = [
  'right', 'down', 'down', 'left', 'left', 'left', 'left', 'left',
  ...upper.slice(8, 21), // From K to the fork on the way back.
  'right', 'right', 'up', 'up', 'left', 'left', 'left', 'left',
  ...upper.slice(25),
];
const { markers } = level04.positions;
const upperBridge = { x: 8, y: 1 };
const lowerBridge = { x: 8, y: 3 };
const slab = { x: 5, y: 3 };
const connector = { x: 7, y: 2 };

describe('第四关 二次回响', () => {
  it.each([
    { id: 'upper', route: upper, turns: 46, first: upperBridge, second: lowerBridge, back: 22, door: 28 },
    { id: 'lower', route: lower, turns: 50, first: lowerBridge, second: upperBridge, back: 28, door: 32 },
  ])('$id 线 $turns 步，先借 B 开 D，过另一座桥回到 B 再开 I', ({
    id, route, turns, first, second, back, door,
  }) => {
    const { state, results } = play(route);
    expect(results.every((result) => result.moved)).toBe(true);
    expect(state.won).toBe(true);
    expect(getTurn(state)).toBe(turns);
    expect(completedRoute(level04, state)?.id).toBe(id);
    expect(state.path[back]).toEqual(second);
    expect(state.path[door]).toEqual(markers.D);
    expect(results.filter((result) => result.gate).map((result) => result.gate?.tile))
      .toEqual(['J', 'H', 'G', 'I']);
    for (const [turn, player, ghost] of [
      [11, 'J', 'K'], [15, 'H', 'C'], [16, 'F', 'B'],
      [turns - 7, 'G', 'A'], [turns - 6, 'I', 'B'],
    ] as const) {
      expect(state.path[turn]).toEqual(markers[player]);
      expect(getGhost(results[turn - 1].state, level04)).toEqual(markers[ghost]);
    }
    const unlocked = results[15].state;
    expect(isCollapsed(unlocked, level04, first)).toBe(true);
    expect(isCollapsed(unlocked, level04, second)).toBe(false);
    expect(isCollapsed(state, level04, second)).toBe(true);
  });

  it('四道门都必须从三格外出发，无法在门口原地折返对齐', () => {
    for (const { tile, ghostSwitch } of level04.mechanics.instantGates) {
      const gate = markers[tile];
      const pad = markers[ghostSwitch];
      expect(Math.abs(gate.x - pad.x) + Math.abs(gate.y - pad.y)).toBe(level04.delay);
    }
  });

  it('两座桥都不可绕过，关闭下桥回程用的连接板后只能先走下桥', () => {
    const seal = ({ x, y }: { x: number; y: number }) => ({
      ...level04,
      map: level04.map.map((row, i) => i === y ? row.slice(0, x) + '#' + row.slice(x + 1) : row),
    });
    expect(findShortestSolution(level04)?.turns).toBe(46);
    expect(findShortestSolution(seal(upperBridge))).toBeNull();
    expect(findShortestSolution(seal(lowerBridge))).toBeNull();
    expect(findShortestSolution(seal(connector))?.turns).toBe(50);
  });

  it('上桥必须在两步内折返断板，晚一步就错过进 J 的机会', () => {
    const { state, results } = play(upper.slice(0, 11));
    expect(state.path[7]).toEqual(slab);
    expect(state.path[8]).toEqual(markers.K);
    expect(state.path[9]).toEqual(slab);
    expect(results[9].collapsed).toEqual([slab]);
    expect(results[10].gate?.tile).toBe('J');
    const late = play(['right', 'left'], results[7].state).state;
    expect(findLatestLiveTurn(late, level04)).toBe(8);
    expect(step(late, 'left', level04).event).toBe('floor-blocked');
  });

  it('下桥可以在 K 前后多走两步，断板只经过一次也能通关', () => {
    const { state, results } = play([...lower.slice(0, 8), 'right', 'left', ...lower.slice(8)]);
    expect(results.every((result) => result.moved)).toBe(true);
    expect(state.won).toBe(true);
    expect(getTurn(state)).toBe(52);
    expect(state.path.filter(({ x, y }) => x === slab.x && y === slab.y)).toHaveLength(1);
  });

  it('影子和你在同一回合分别站上 B 与 F 时，出口门才永久打开', () => {
    const before = play(upper.slice(0, 15)).state;
    expect(before.doorUnlockedAt).toBeNull();
    const unlock = step(before, 'up', level04);
    expect(unlock.event).toBe('door-unlocked');
    expect(play(upper.slice(16), unlock.state).state.doorUnlockedAt).toBe(16);
  });

  it('从起点直接去 F，影子不在 B 时，出口门保持关闭', () => {
    const nearF = play(['right', 'down', 'down', 'down', 'down', 'down', 'left', 'left', 'left']).state;
    const onF = step(nearF, 'left', level04);
    expect(getPlayer(onF.state)).toEqual(markers.F);
    expect(onF.event).toBe('standing-on-b-without-ghost');
    expect(onF.state.doorUnlockedAt).toBeNull();
  });

  it('两次进 B 前记下的开关不同，互换出路时第一扇门就会挡住玩家', () => {
    const fromC = play(upper.slice(0, 13)).state;
    const fromA = play(upper.slice(0, 37)).state;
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
    const atFork = play(lower.slice(0, 21)).state;
    expect(step(atFork, 'left', level04).event).toBe('floor-blocked');
  });
});
