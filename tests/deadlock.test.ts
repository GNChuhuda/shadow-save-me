import { describe, expect, it } from 'vitest';
import { findLatestLiveTurn, isDeadEnd } from '../src/core/deadlock';
import { createInitialState, rewindTo, step, undo } from '../src/core/engine';
import { getTurn } from '../src/core/rules';
import type { Direction, GameState } from '../src/core/types';
import { level01 } from '../src/levels/level01';
import { level02 } from '../src/levels/level02';
import { level03 } from '../src/levels/level03';
import { level04 } from '../src/levels/level04';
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

  it('第二关：只对齐第一扇门，可以从 G 退回重来', () => {
    const atG = follow([...level02.verifiedRoute.slice(0, 8), 'right', 'down', 'right'], level02);
    expect(atG.path[11]).toEqual(level02.positions.markers.G);
    expect(isDeadEnd(atG, level02)).toBe(false);
    expect(findLatestLiveTurn(atG, level02)).toBeNull();
    const back = follow(['left', 'left', 'up'], level02, atG);
    expect(follow(level02.verifiedRoute.slice(8), level02, back).won).toBe(true);
  });

  it('回溯到某一步的结果与逐步撤销到那一步完全一致', () => {
    const unlocked = follow(level01.verifiedRoute.slice(0, 9), level01);
    const stepByStep = undo(undo(undo(unlocked)));

    expect(rewindTo(unlocked, 6)).toEqual(stepByStep);
    expect(rewindTo(unlocked, 0)).toEqual(createInitialState(level01));
  });

  it('第三关：提前消耗 G 前的桥或错过 B，回溯到最后一个可行分支', () => {
    const bridge = follow([...level03.verifiedRoute.slice(0, 4), 'down', 'down', 'down', 'down'], level03);
    expect(isDeadEnd(bridge, level03)).toBe(true);
    expect(findLatestLiveTurn(bridge, level03)).toBe(7);

    const trapped = follow([...level03.verifiedRoute.slice(0, 28), 'down', 'left'], level03);
    expect(getTurn(trapped)).toBe(30);
    expect(isDeadEnd(trapped, level03)).toBe(true);
    expect(findLatestLiveTurn(trapped, level03)).toBe(28);
    expect(follow(level03.verifiedRoute.slice(28), level03, rewindTo(trapped, 28)).won).toBe(true);
  });

  it('第三关：通关路线上的每一步都不是死局', () => {
    let state = createInitialState(level03);
    for (const direction of level03.verifiedRoute) {
      state = step(state, direction, level03).state;
      expect(isDeadEnd(state, level03)).toBe(false);
    }
  });

  it('第四关：还未解锁 D 就过 I，会被困在出口一侧', () => {
    const pastI = follow([...level04.verifiedRoute.slice(0, 13), 'left', 'right', 'down', 'down', 'right'], level04);
    expect(pastI.path[18]).toEqual(level04.positions.markers.I);
    expect(pastI.doorUnlockedAt).toBeNull();
    expect(isDeadEnd(pastI, level04)).toBe(true);
    expect(findLatestLiveTurn(pastI, level04)).toBe(17);
  });

  it('第四关：走上桥后提前踩掉连接板，下桥就无法接通回程', () => {
    const wasted = follow([...level04.verifiedRoute.slice(0, 3), 'down'], level04);
    expect(getTurn(wasted)).toBe(4);
    expect(isDeadEnd(wasted, level04)).toBe(true);
    expect(findLatestLiveTurn(wasted, level04)).toBe(3);
    expect(isDeadEnd(undo(wasted), level04)).toBe(false);
  });
});
