import { describe, expect, it } from 'vitest';
import { findLatestLiveTurn, isDeadEnd } from '../src/core/deadlock';
import { createInitialState, rewindTo, step, undo } from '../src/core/engine';
import { getTurn } from '../src/core/rules';
import type { Direction, GameState } from '../src/core/types';
import { level01 } from '../src/levels/level01';
import { level02 } from '../src/levels/level02';
import type { LevelDefinition } from '../src/levels/schema';

function follow(
  route: readonly Direction[],
  level: LevelDefinition,
  initial = createInitialState(level),
): GameState {
  return route.reduce(
    (state, direction) => step(state, direction, level).state,
    initial,
  );
}

describe('死局检测', () => {
  it('第一关：过门后偏离路线会进入死局，并指向最后还能通关的那一步', () => {
    const dead = follow(
      ['down', 'down', 'right', 'up', 'down', 'right', 'right', 'up'],
      level01,
    );

    expect(getTurn(dead)).toBe(8);
    expect(isDeadEnd(dead, level01)).toBe(true);
    expect(findLatestLiveTurn(dead, level01)).toBe(7);

    const revived = rewindTo(dead, 7);
    expect(isDeadEnd(revived, level01)).toBe(false);
    expect(findLatestLiveTurn(revived, level01)).toBeNull();
    // 从第 7 步继续按正确方式走，仍然可以通关。
    const completed = follow(['right', 'right', 'right', 'right'], level01, revived);
    expect(completed.won).toBe(true);
  });

  it('第一关：初始局面和通关路线上的每个局面都不会被误判', () => {
    let state = createInitialState(level01);
    expect(isDeadEnd(state, level01)).toBe(false);

    for (const direction of level01.verifiedRoute) {
      state = step(state, direction, level01).state;
      expect(isDeadEnd(state, level01)).toBe(false);
    }
    expect(state.won).toBe(true);
  });

  it('第二关：走错岔路后停在 G 也不是死局，可以自己退回重来', () => {
    const wrongLowerRoute: readonly Direction[] = [
      'down',
      'down',
      'right',
      'right',
      'down',
      'right',
      'up',
    ];
    const atG = follow(wrongLowerRoute, level02);

    expect(isDeadEnd(atG, level02)).toBe(false);
    expect(findLatestLiveTurn(atG, level02)).toBeNull();
  });

  it('回溯到某一步的结果与逐步撤销到那一步完全一致', () => {
    const unlocked = follow(level01.verifiedRoute.slice(0, 9), level01);
    const stepByStep = undo(undo(undo(unlocked)));

    expect(rewindTo(unlocked, 6)).toEqual(stepByStep);
    expect(rewindTo(unlocked, 0)).toEqual(createInitialState(level01));
  });
});
