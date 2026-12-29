import type { Duel } from './engine';
import type { Point } from './levels';

export type LossKind =
  | 'fox'
  | 'wolf'
  | 'whiteFox'
  | 'underLamp'
  | 'score'
  | 'stolen'
  | 'dropped'
  | 'fall'
  | 'block'
  | 'escape'
  | 'wolfLamp'
  | 'foxLamp';

export interface FieldLoss {
  kind: LossKind;
  at: number;
  p: Point;
  wave?: number;
  score?: string;
  detail?: string;
}

export interface FieldWarning {
  label: string;
  tone: 'danger' | 'wait' | 'safe' | 'clock';
  left?: number;
  mark?: Point;
  hint?: string;
  riskyRelease?: boolean;
}

// Record at the point of adjudication. A dropped flame may be recovered
// before the wolf can score, so a turnover and a point are distinct events.
export function recordLoss(s: Duel, kind: LossKind, p: Point, detail?: string) {
  const race = s.contest ?? s.relay;
  s.losses.push({
    kind,
    at: s.time,
    p: [p[0], p[1]],
    detail,
    wave: s.weave?.wave,
    score: race ? race.player + '∶' + race.wolf : undefined,
  });
}
