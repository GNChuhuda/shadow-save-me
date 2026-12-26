import { getTurn, pointsEqual, recordedEcho } from '../core/rules';
import type { GameState, Point } from '../core/types';
import type { LevelDefinition } from '../levels/schema';

export interface EchoTrail {
  past: Point[];
  upcoming: { point: Point; steps: number[] }[];
}

/** Reconstruct the trail from valid moves so undo and rewind need no UI history. */
export function echoTrail(state: GameState, level: LevelDefinition): EchoTrail {
  const trail: EchoTrail = { past: [], upcoming: [] };
  if (!level.echoTrail) return trail;

  const current = getTurn(state) - level.delay;
  for (let i = 0; i < current; i++) {
    trail.past.push(recordedEcho(state, level, i)!);
  }
  if (state.won) return trail;

  // Missing entries before the echo appears still count towards the delay.
  for (let step = 1; step <= level.delay; step++) {
    const point = recordedEcho(state, level, current + step);
    if (!point) continue;
    const visit = trail.upcoming.find(item => pointsEqual(item.point, point));
    if (visit) visit.steps.push(step);
    else trail.upcoming.push({ point, steps: [step] });
  }
  return trail;
}
