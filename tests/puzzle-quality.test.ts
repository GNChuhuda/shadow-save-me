// Quality gate for every shipped level. Fails when a level becomes trivial,
// unwinnable, or when the dead-end detector disagrees with a brute-force check.
import { describe, expect, it } from 'vitest';
import { isDeadEnd } from '../src/core/deadlock';
import { createInitialState, step } from '../src/core/engine';
import { directions, getStateKey } from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { GameState } from '../src/core/types';
import { levels } from '../src/levels';
import type { LevelDefinition } from '../src/levels/schema';

const MAX_MASH_MOVES = 120;
const MASH_RUNS = 2000;

function mulberry32(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function reachableStates(level: LevelDefinition): GameState[] {
  const seen = new Set<string>();
  const states: GameState[] = [];
  const queue: GameState[] = [createInitialState(level)];
  seen.add(getStateKey(queue[0], level));

  while (queue.length > 0) {
    const state = queue.shift()!;
    states.push(state);
    for (const direction of directions) {
      const result = step(state, direction, level);
      if (!result.moved || result.state.won) continue;
      const key = getStateKey(result.state, level);
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push(result.state);
    }
  }
  return states;
}

/** Independent of the detector: search for any winning sequence within `limit` moves. */
function canWin(state: GameState, level: LevelDefinition, limit: number): boolean {
  const seen = new Set<string>();
  let frontier: GameState[] = [state];
  for (let depth = 0; depth < limit; depth += 1) {
    const next: GameState[] = [];
    for (const current of frontier) {
      for (const direction of directions) {
        const result = step(current, direction, level);
        if (!result.moved) continue;
        if (result.state.won) return true;
        const key = getStateKey(result.state, level);
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(result.state);
      }
    }
    frontier = next;
  }
  return false;
}

/** Share of random button-mashing runs that stumble into a win. */
function mashSolveRate(level: LevelDefinition): number {
  const random = mulberry32(20261218);
  let solved = 0;
  for (let run = 0; run < MASH_RUNS; run += 1) {
    let state = createInitialState(level);
    for (let move = 0; move < MAX_MASH_MOVES && !state.won; move += 1) {
      state = step(state, directions[Math.floor(random() * directions.length)], level).state;
    }
    if (state.won) solved += 1;
  }
  return solved / MASH_RUNS;
}

describe('关卡质量门槛', () => {
  for (const level of levels) {
    describe(`${level.id} ${level.title}`, () => {
      const solution = findShortestSolution(level);
      const states = reachableStates(level);
      const deadEnds = states.filter((state) => isDeadEnd(state, level));
      const mashRate = mashSolveRate(level);

      it('可解，且最短解不低于 8 步', () => {
        expect(solution).not.toBeNull();
        expect(solution!.turns).toBeGreaterThanOrEqual(8);
      });

      it('死局检测与暴力搜索在每个可达局面上一致', () => {
        const limit = solution!.turns + 20;
        for (const state of states) {
          expect(isDeadEnd(state, level)).toBe(!canWin(state, level, limit));
        }
      });

      it('不看画面乱按很难通关', () => {
        expect(mashRate).toBeLessThan(0.2);
      });

      it('输出关卡体检数据', () => {
        console.log(
          `[puzzle report] ${level.id}: 最短 ${solution!.turns} 步 · 可达局面 ${states.length} 个 · ` +
            `死局 ${deadEnds.length} 个（${((deadEnds.length / states.length) * 100).toFixed(1)}%）· ` +
            `乱按通关率 ${(mashRate * 100).toFixed(1)}%`,
        );
        expect(states.length).toBeGreaterThan(0);
      });
    });
  }
});
