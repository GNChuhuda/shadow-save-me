import { describe, expect, it } from 'vitest';
import { createInitialState, step } from '../src/core/engine';
import { getPlayer, getTurn } from '../src/core/rules';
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

describe('第四关 二次回响', () => {
  it('记录的路线 36 步通关，出口门在穿过最后一道门 I 之前打开', () => {
    const { state, results } = play(level04.verifiedRoute);
    const turnOf = (event: StepResult['event']): number =>
      results.findIndex((result) => result.event === event) + 1;
    const gatePasses = results
      .map((result, index) => (result.event === 'echo-gate-passed' ? index + 1 : 0))
      .filter(Boolean);

    expect(state.won).toBe(true);
    expect(getTurn(state)).toBe(36);
    expect(
      results
        .filter((result) => result.event === 'echo-gate-passed')
        .map((result) => result.gate?.tile),
    ).toEqual(['G', 'H', 'I']);
    expect(turnOf('door-unlocked')).toBe(24);
    expect(turnOf('door-unlocked')).toBeLessThan(gatePasses[2]);
  });

  it('最短步数与提示里写的一致', () => {
    expect(findShortestSolution(level04)?.turns).toBe(36);
    expect(level04.hints[2]).toContain('36 步');
  });

  it('影子和你在同一回合分别站上 B 与 F 时，出口门才永久打开', () => {
    const before = play(level04.verifiedRoute.slice(0, 23)).state;
    expect(before.doorUnlockedAt).toBeNull();

    const unlock = step(before, 'left', level04);
    expect(unlock.event).toBe('door-unlocked');
    expect(getPlayer(unlock.state)).toEqual(level04.positions.markers.F);
    expect(unlock.state.doorUnlockedAt).toBe(24);
  });

  it('只是站在 F 上、影子不在 B 时，出口门保持关闭', () => {
    const junction = play(level04.verifiedRoute.slice(0, 17)).state;
    const onF = step(junction, 'right', level04);

    expect(onF.moved).toBe(true);
    expect(onF.event).toBe('standing-on-b-without-ghost');
    expect(onF.state.doorUnlockedAt).toBeNull();
  });

  it('B 旁边的易碎地板只能用一次：从 F 这一侧进出之后，它就塌了', () => {
    const atB = play(level04.verifiedRoute.slice(0, 21)).state;
    const unlocked = play(level04.verifiedRoute.slice(21, 25), atB);

    expect(unlocked.results[unlocked.results.length - 1].collapsed).toEqual([{ x: 10, y: 6 }]);
    const backBeside = play(['right', 'right'], unlocked.state).state;
    expect(getPlayer(backBeside)).toEqual({ x: 10, y: 7 });
    expect(step(backBeside, 'up', level04).event).toBe('floor-blocked');
  });
});
