import type { LevelDefinition } from '../levels/schema';
import { createInitialState, rewindTo, step } from './engine';
import { directions, getStateKey, getTurn } from './rules';
import type { GameState } from './types';

// Levels larger than this are left unanalysed instead of stalling the page.
const MAX_STATES = 200_000;
const aliveKeys = new WeakMap<LevelDefinition, Set<string> | null>();

/** Explores every reachable position once and marks those that can still reach the exit. */
function analyse(level: LevelDefinition): Set<string> | null {
  const start = createInitialState(level);
  const startKey = getStateKey(start, level);
  const states = new Map<string, GameState>([[startKey, start]]);
  const edges = new Map<string, { to: string; win: boolean }[]>();
  const queue: GameState[] = [start];

  while (queue.length > 0) {
    const state = queue.shift()!;
    const outgoing: { to: string; win: boolean }[] = [];
    for (const direction of directions) {
      const result = step(state, direction, level);
      if (!result.moved) continue;

      const key = getStateKey(result.state, level);
      outgoing.push({ to: key, win: result.state.won });
      if (!result.state.won && !states.has(key)) {
        if (states.size >= MAX_STATES) return null;
        states.set(key, result.state);
        queue.push(result.state);
      }
    }
    edges.set(getStateKey(state, level), outgoing);
  }

  // Walk backwards from the winning moves: everything reached this way is still winnable.
  const alive = new Set<string>();
  const predecessors = new Map<string, string[]>();
  for (const [from, outgoing] of edges) {
    for (const edge of outgoing) {
      if (edge.win) alive.add(from);
      const list = predecessors.get(edge.to);
      if (list) list.push(from);
      else predecessors.set(edge.to, [from]);
    }
  }

  const stack = [...alive];
  while (stack.length > 0) {
    const key = stack.pop()!;
    for (const previous of predecessors.get(key) ?? []) {
      if (alive.has(previous)) continue;
      alive.add(previous);
      stack.push(previous);
    }
  }
  return alive;
}

function getAliveKeys(level: LevelDefinition): Set<string> | null {
  const cached = aliveKeys.get(level);
  if (cached !== undefined) return cached;

  const alive = analyse(level);
  aliveKeys.set(level, alive);
  return alive;
}

/** True when no sequence of moves can win from here. Never true for a level that was too large to analyse. */
export function isDeadEnd(state: GameState, level: LevelDefinition): boolean {
  if (state.won) return false;
  const alive = getAliveKeys(level);
  return alive !== null && !alive.has(getStateKey(state, level));
}

/**
 * When the current position is a dead end, the latest earlier turn of this
 * attempt that could still win; null when the position is fine or unknown.
 */
export function findLatestLiveTurn(
  state: GameState,
  level: LevelDefinition,
): number | null {
  if (!isDeadEnd(state, level)) return null;

  for (let turn = getTurn(state) - 1; turn >= 0; turn -= 1) {
    if (!isDeadEnd(rewindTo(state, turn), level)) return turn;
  }
  return null;
}
