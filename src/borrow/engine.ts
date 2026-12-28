import type { BorrowLevel, Point } from './levels';

export type Move = 'step' | 'pin' | 'transfer';
export interface State {
  readonly turns: number;
  readonly host: number;
  readonly pin: Point | null;
  readonly star: boolean;
  readonly won: boolean;
}

export const start: State = { turns: 0, host: 0, pin: null, star: false, won: false };

export function at(level: BorrowLevel, host: number, turn: number): Point {
  const path = level.paths[host];
  return path[turn % path.length];
}

export function here(level: BorrowLevel, s: State): Point {
  return s.pin ?? at(level, s.host, s.turns);
}

export function mix(a: Point, b: Point, k: number): Point {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

// Normalize on the play plane, independent of the aspect ratio of the device.
function distance(level: BorrowLevel, a: Point, b: Point) {
  const [rx, ry] = level.radius;
  return Math.hypot((a[0] - b[0]) / rx, (a[1] - b[1]) / ry);
}

export function neighbor(level: BorrowLevel, s: State) {
  const p = here(level, s);
  return level.paths.findIndex((_, i) => i !== s.host && distance(level, p, at(level, i, s.turns)) <= 2);
}

// First intersection of the player's center with an elliptical shadow.
function hit(level: BorrowLevel, a: Point, b: Point, target: Point, radius: number) {
  const [rx, ry] = level.radius;
  const dx = (b[0] - a[0]) / rx,
    dy = (b[1] - a[1]) / ry;
  const x = (a[0] - target[0]) / rx,
    y = (a[1] - target[1]) / ry;
  const len = dx * dx + dy * dy;
  const dot = x * dx + y * dy;
  const discriminant = dot * dot - len * (x * x + y * y - radius * radius);
  if (!len || discriminant < 0) return Infinity;
  const t = (-dot - Math.sqrt(discriminant)) / len;
  return t >= 0 && t <= 1 ? t : Infinity;
}

// Both the preview and the actual release use this trace, including the star cutoff.
export function spring(level: BorrowLevel, s: State) {
  const from = here(level, s);
  const end = at(level, s.host, s.turns);
  let fraction = 1,
    host = s.host;
  for (let i = 0; i < level.paths.length; i++) {
    if (i === s.host) continue;
    const t = hit(level, from, end, at(level, i, s.turns), 1);
    if (t < fraction) {
      fraction = t;
      host = i;
    }
  }
  return { host, end: mix(from, end, fraction), star: hit(level, from, end, level.star, 0.5) <= fraction };
}

export function move(level: BorrowLevel, s: State, action: Move): State {
  if (s.won) return s;
  let { turns, host, pin, star } = s;
  if (action === 'step') {
    turns++;
  } else if (action === 'transfer') {
    host = neighbor(level, s);
    if (host === -1) return s;
    pin = null;
  } else if (pin) {
    const trace = spring(level, s);
    host = trace.host;
    star ||= trace.star;
    pin = null;
  } else {
    pin = here(level, s);
  }
  const won = !pin && distance(level, at(level, host, turns), level.goal) <= 2;
  return { turns, host, pin, star, won };
}
