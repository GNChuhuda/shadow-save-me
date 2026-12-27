export type Move = -2 | -1 | 1 | 2;

export interface OrbitLevel {
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly start: number;
  readonly targets: readonly { readonly ray: number; readonly goal: number }[];
  readonly par: number;
}

export interface OrbitState {
  /** Clock positions starting at turn zero. A two-hour move is still one turn. */
  readonly path: readonly number[];
  readonly streak: number;
  readonly won: boolean;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Beam {
  readonly bounce: Point | null;
  readonly end: Point;
  readonly hit: boolean;
}

// Prefer the smaller adjustment when two continuations are equally short.
const MOVES: readonly Move[] = [1, -1, 2, -2];
const DELAY = 3;
const RADIAN_PER_HOUR = Math.PI / 6;
const EPSILON = 1e-9;
/** Half width of the receiving arc, in clock hours. */
export const GOAL_RADIUS = 0.32;

function onRim(hour: number): Point {
  const angle = hour * RADIAN_PER_HOUR;
  return { x: Math.sin(angle), y: -Math.cos(angle) };
}

function dot(a: Point, b: Point): number {
  return a.x * b.x + a.y * b.y;
}

/** Unit disk, positive y downwards. Only the open segment between the two actors reflects. */
export function trace(ray: number, goal: number, player: number, shadow: number | null): Beam {
  const incoming = onRim(ray);
  const direct = { bounce: null, end: incoming, hit: false };
  if (shadow === null) return direct;

  // The radius to the chord midpoint is perpendicular to the mirror.
  const a = onRim(player);
  const b = onRim(shadow);
  const midpoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const distance = Math.hypot(midpoint.x, midpoint.y);
  if (distance < EPSILON || distance >= 1 - EPSILON) return direct;
  const normal = { x: midpoint.x / distance, y: midpoint.y / distance };
  const cosine = dot(incoming, normal);
  // An intersection at or beyond the unit rim misses the face of the mirror.
  if (cosine <= distance + EPSILON) return direct;

  const t = distance / cosine;
  const bounce = { x: t * incoming.x, y: t * incoming.y };
  const reflected = {
    x: incoming.x - 2 * cosine * normal.x,
    y: incoming.y - 2 * cosine * normal.y,
  };
  // Positive root of |bounce + travel * reflected|² = 1.
  const along = dot(bounce, reflected);
  const travel = Math.sqrt(along * along + 1 - t * t) - along;
  const end = { x: bounce.x + travel * reflected.x, y: bounce.y + travel * reflected.y };
  const hit = dot(end, onRim(goal)) >= Math.cos(GOAL_RADIUS * RADIAN_PER_HOUR) - EPSILON;
  return { bounce, end, hit };
}

export function initial(level: OrbitLevel): OrbitState {
  return { path: [level.start], streak: 0, won: false };
}

function nextStreak(level: OrbitLevel, streak: number, path: readonly number[], turn: number): number {
  if (turn < DELAY) return 0;
  const { ray, goal } = level.targets[streak];
  return trace(ray, goal, path[turn], path[turn - DELAY]).hit ? streak + 1 : 0;
}

export function advance(level: OrbitLevel, state: OrbitState, move: Move): OrbitState {
  if (state.won) return state;
  const player = (state.path[state.path.length - 1] + move + 12) % 12;
  const path = [...state.path, player];
  const streak = nextStreak(level, state.streak, path, path.length - 1);
  return { path, streak, won: streak === level.targets.length };
}

export function undo(level: OrbitLevel, state: OrbitState): OrbitState {
  if (state.path.length === 1) return state;
  const path = state.path.slice(0, -1);
  let streak = 0;
  for (let turn = DELAY; turn < path.length; turn++) {
    streak = nextStreak(level, streak, path, turn);
  }
  return { path, streak, won: false };
}

/** The next beam only depends on the three most recent stops and the active target. */
export function solve(level: OrbitLevel, state: OrbitState): Move[] {
  if (state.won) return [];
  const queue = [{ state: { ...state, path: state.path.slice(-DELAY) }, moves: [] as Move[] }];
  const seen = new Set<string>();
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    const key = node.state.streak + ':' + node.state.path.join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    for (const move of MOVES) {
      const next = advance(level, node.state, move);
      const moves = [...node.moves, move];
      if (next.won) return moves;
      queue.push({ state: { ...next, path: next.path.slice(-DELAY) }, moves });
    }
  }
  return [];
}
