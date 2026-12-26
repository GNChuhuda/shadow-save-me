import { getGhost, getTurn, mirrorAxis, pointsEqual, recordedEcho } from '../core/rules';
import type { GameState, MirrorAxis, Point } from '../core/types';
import type { LevelDefinition } from '../levels/schema';

/** A change takes effect when this footprint is replayed, even if another flip is pending. */
export function isMirrorJump(state: GameState, index: number): boolean {
  return index > 0 && mirrorAxis(state, index) !== mirrorAxis(state, index - 1);
}

export interface EchoTrail {
  past: Point[];
  upcoming: { point: Point; steps: number[]; axis?: MirrorAxis; jump?: boolean }[];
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
    else if (level.mechanics.switchableMirror) {
      const index = current + step;
      const axis = mirrorAxis(state, index);
      const jump = isMirrorJump(state, index);
      trail.upcoming.push({ point, steps: [step], axis, jump });
    } else trail.upcoming.push({ point, steps: [step] });
  }
  return trail;
}

export interface EchoSegment {
  points: Point[];
  axis?: MirrorAxis;
  history: boolean;
}

/** A mirror change teleports the echo. Never draw a walk through the intervening cells. */
export function echoSegments(state: GameState, level: LevelDefinition, trail: EchoTrail): EchoSegment[] {
  if (!level.echoTrail) return [];
  const ghost = getGhost(state, level);
  const segments: EchoSegment[] = [];
  const append = (point: Point, index: number, history: boolean) => {
    const axis = level.mechanics.switchableMirror ? mirrorAxis(state, index) : undefined;
    const last = segments.at(-1);
    if (last && last.history === history && last.axis === axis) last.points.push(point);
    else segments.push({ points: [point], axis, history });
  };
  trail.past.forEach((point, i) => append(point, i, true));
  const current = getTurn(state) - level.delay;
  if (ghost) {
    append(ghost, current, true);
    append(ghost, current, false);
  }
  // Reconstruct time order for a return visit marked 1·3.
  const queued: Point[] = [];
  for (const { point, steps } of trail.upcoming) {
    for (const step of steps) queued[step] = point;
  }
  queued.forEach((point, step) => append(point, current + step, false));
  // A lone future landing has its own countdown, without an incoming line.
  return segments.filter(segment => segment.history || segment.points.length > 1);
}
