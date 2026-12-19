import { describe, expect, it } from 'vitest';
import { createInitialState, step, undo } from '../src/core/engine';
import { getPlayer, isCollapsed } from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction, GameState, Point, StepResult } from '../src/core/types';
import { level03 } from '../src/levels/level03';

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

// The first fragile tile on the way, crossed on the eighth step of the recorded route.
const CRACKED_TILE: Point = { x: 6, y: 2 };
// The loose slab in front of B, crossed and re-crossed on steps 18 and 20.
const DIP_TILE: Point = { x: 5, y: 7 };

describe('第三关 易碎的来路', () => {
  it('记录的路线 24 步通关，并依次穿过 G、H、I 三道回声门', () => {
    const { state, results } = play(level03.verifiedRoute);

    expect(state.won).toBe(true);
    expect(state.path.length - 1).toBe(24);
    expect(
      results
        .filter((result) => result.event === 'echo-gate-passed')
        .map((result) => result.gate?.tile),
    ).toEqual(['G', 'H', 'I']);
  });

  it('最短步数与提示里写的一致', () => {
    expect(findShortestSolution(level03)?.turns).toBe(24);
    expect(level03.hints[2]).toContain('24 步');
  });

  it('你踩上易碎地板时不会有事，影子在三步后踩上去时它才塌陷', () => {
    const crossed = play(level03.verifiedRoute.slice(0, 8)).state;
    expect(getPlayer(crossed)).toEqual(CRACKED_TILE);
    expect(isCollapsed(crossed, level03, CRACKED_TILE)).toBe(false);

    const twoStepsLater = play(level03.verifiedRoute.slice(8, 10), crossed).state;
    expect(isCollapsed(twoStepsLater, level03, CRACKED_TILE)).toBe(false);

    const collapse = step(twoStepsLater, 'down', level03);
    expect(collapse.moved).toBe(true);
    expect(collapse.collapsed).toEqual([CRACKED_TILE]);
    expect(isCollapsed(collapse.state, level03, CRACKED_TILE)).toBe(true);
  });

  it('塌陷的地板不能再走，尝试走进去不消耗回合', () => {
    const { state } = play(level03.verifiedRoute.slice(0, 11));
    const beside = play(['up', 'left'], state).state;
    expect(getPlayer(beside)).toEqual({ x: 6, y: 3 });

    const blocked = step(beside, 'up', level03);
    expect(blocked.moved).toBe(false);
    expect(blocked.event).toBe('floor-blocked');
    expect(blocked.state).toBe(beside);
  });

  it('撤销会让已经塌陷的地板恢复', () => {
    const { state } = play(level03.verifiedRoute.slice(0, 11));
    let restored = state;
    for (let turn = 0; turn < 11; turn += 1) restored = undo(restored);

    expect(restored).toEqual(createInitialState(level03));
    expect(isCollapsed(restored, level03, CRACKED_TILE)).toBe(false);
    expect(step(restored, 'down', level03).moved).toBe(true);
  });

  it('B 的入口被影子踩塌后，凹槽就再也进不去了', () => {
    const onB = play(level03.verifiedRoute.slice(0, 19)).state;
    expect(getPlayer(onB)).toEqual(level03.positions.markers.B);

    const out = play(level03.verifiedRoute.slice(19, 21), onB);
    expect(getPlayer(out.state)).toEqual({ x: 5, y: 6 });
    expect(out.results[1].collapsed).toEqual([DIP_TILE]);

    const backIn = step(out.state, 'down', level03);
    expect(backIn.moved).toBe(false);
    expect(backIn.event).toBe('floor-blocked');
  });
});
