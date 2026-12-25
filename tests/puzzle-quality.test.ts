// Quality gate for every shipped level. Fails when a level becomes trivial,
// unwinnable, or when the dead-end detector disagrees with a brute-force check.
import { describe, expect, it } from 'vitest';
import { isDeadEnd } from '../src/core/deadlock';
import { createInitialState, step } from '../src/core/engine';
import { directions, getPlayer, getStateKey, getTile } from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { GameState } from '../src/core/types';
import { levels } from '../src/levels';
import type { LevelDefinition } from '../src/levels/schema';

const MAX_MASH_MOVES = 120;
const MASH_RUNS = 2000;
const ARROWS = { up: '↑', down: '↓', left: '←', right: '→' };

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

/**
 * Independent of the detector: the legal moves between the reachable states, turned into a lookup
 * table so a plain breadth-first search can start from every state without calling the engine again.
 */
class MoveGraph {
  private readonly index = new Map<string, number>();
  private readonly tiles: string[];
  /** For each state, the states one legal move leads to. Moves that win at once are not included. */
  private readonly successors: number[][] = [];
  /** For each state, whether some legal move wins on the spot. */
  private readonly wins: boolean[] = [];

  constructor(level: LevelDefinition, states: readonly GameState[]) {
    this.tiles = states.map((state) => getTile(level, getPlayer(state))!);
    states.forEach((state, position) => this.index.set(getStateKey(state, level), position));
    for (const state of states) {
      const next: number[] = [];
      let wins = false;
      for (const direction of directions) {
        const result = step(state, direction, level);
        if (!result.moved) continue;
        if (result.state.won) {
          wins = true;
          continue;
        }
        const target = this.index.get(getStateKey(result.state, level));
        // Every successor of a reachable state is reachable too, so the index always has it.
        if (target !== undefined) next.push(target);
      }
      this.successors.push(next);
      this.wins.push(wins);
    }
  }

  /** Explore until no new states remain. A detour can be longer than the optimal route. */
  canWin(start: number, blockedTiles: readonly string[] = []): boolean {
    const seen = new Uint8Array(this.wins.length);
    const queue = [start];
    seen[start] = 1;
    for (let cursor = 0; cursor < queue.length; cursor += 1) {
      const current = queue[cursor];
      if (this.wins[current]) return true;
      for (const target of this.successors[current]) {
        // Exclude landing on a gate, keeping all original switch and unlock rules intact.
        if (seen[target] || blockedTiles.includes(this.tiles[target])) continue;
        seen[target] = 1;
        queue.push(target);
      }
    }
    return false;
  }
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
      const graph = new MoveGraph(level, states);
      const deadEnds = states.filter((state) => isDeadEnd(state, level));
      const mashRate = mashSolveRate(level);

      it('可解，且最短解不低于 8 步', () => {
        expect(solution).not.toBeNull();
        expect(solution!.turns).toBeGreaterThanOrEqual(8);
      });

      it('完整提示中的路线逐步合法，且恰好按最短路线通关', () => {
        const route = level.verifiedRoute;
        // Level 1 also quotes a two-step excerpt after the full solution.
        const sequences = level.hints[2].replace(/\s/g, '').match(/[↑↓←→]+/g) ?? [];
        const longest = sequences.sort((a, b) => b.length - a.length)[0];
        expect(longest).toBe(route.map((direction) => ARROWS[direction]).join(''));
        expect(route.length).toBe(solution?.turns);
        let state = createInitialState(level);
        for (const [index, direction] of route.entries()) {
          const result = step(state, direction, level);
          expect(result.moved, `第 ${index + 1} 步被阻挡`).toBe(true);
          state = result.state;
        }
        expect(state.won).toBe(true);
      });

      it('不存在绕过必经门的通关路线，分支门允许择一通过', () => {
        const { instantGates, persistentDoor } = level.mechanics;
        const groups = level.number === 2
          ? [['G'], ['H', 'I']]
          : instantGates.map(({ tile }) => [tile]);
        if (persistentDoor) groups.push([persistentDoor.tile]);
        for (const group of groups) {
          expect(graph.canWin(0, group), `可跳过 ${group.join('、')}`).toBe(false);
          if (group.length > 1) {
            for (const tile of group) {
              expect(graph.canWin(0, [tile]), `封住 ${tile} 时另一条路不可通行`).toBe(true);
            }
          }
        }
      });

      it('死局检测与暴力搜索在每个可达局面上一致', () => {
        states.forEach((state, position) => {
          expect(isDeadEnd(state, level)).toBe(!graph.canWin(position));
        });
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
