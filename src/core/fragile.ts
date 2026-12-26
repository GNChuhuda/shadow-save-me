import type { LevelDefinition } from '../levels/schema';
import { recordedEcho, getTurn, isCollapsed, isFragileTile, pointsEqual } from './rules';
import type { GameState, Point } from './types';

/** Valid moves until the echo breaks this slab. Null means untouched, zero means gone. */
export function fragileCountdown(
  state: GameState,
  level: LevelDefinition,
  point: Point,
): number | null {
  if (!isFragileTile(level, point)) return null;
  if (isCollapsed(state, level, point)) return 0;
  const turn = getTurn(state);
  // The earliest pending visit wins, even when the player doubles back over the same slab.
  for (let i = Math.max(0, turn - level.delay + 1); i <= turn; i++) {
    if (pointsEqual(recordedEcho(state, level, i), point)) return i + level.delay - turn;
  }
  return null;
}
