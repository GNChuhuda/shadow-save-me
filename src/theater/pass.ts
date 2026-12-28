import type { Actor } from './engine';

export const WEST = 240,
  EAST = 1010,
  RADIUS = 87;
export const UPPER = 222,
  LOWER = 510;
export const UP_TICKS = 34,
  DOWN_TICKS = 38;
export const parcel = { left: 550, right: 650, top: 430 };
export const DWELL = 120;

export interface Pass {
  phase: 'practice' | 'waiting' | 'held' | 'up' | 'carried' | 'down' | 'caught' | 'lost';
  x: number;
  y: number;
  startX: number;
  elapsed: number;
  preview: number;
  toss: boolean;
  ghostToss: boolean;
  ready: boolean;
  rehearsed: boolean;
  stay: number;
  miss?: 'dark' | 'blue' | 'player';
}

export function startPass(practice: boolean): Pass {
  return {
    phase: practice ? 'practice' : 'waiting',
    x: EAST,
    y: LOWER - 34,
    startX: EAST,
    elapsed: 0,
    preview: 0,
    toss: false,
    ghostToss: false,
    ready: false,
    rehearsed: false,
    stay: 0,
  };
}

export function atWindow(a: Actor, x: number) {
  return a.grounded && Math.abs(a.x - x) <= RADIUS;
}

// Windows guide the ball's arc, but the receiver must actually be there on arrival.
export function flight(up: boolean, progress: number, startX: number) {
  const end = up ? EAST : WEST;
  const bend = 4 * progress * (1 - progress);
  return {
    x: startX + (end - startX) * progress + (up ? -72 : 72) * bend,
    y: (up ? LOWER : UPPER) - 34 + (up ? -1 : 1) * (LOWER - UPPER) * progress - (up ? 99 : 134) * bend,
  };
}

export function moveBall(
  prev: Pass,
  a: Actor,
  ghost: Actor | undefined,
  toss: boolean,
  ghostToss: boolean
): Pass {
  const p = { ...prev, toss: false, ghostToss };
  if (prev.phase === 'practice') {
    p.stay = atWindow(a, EAST) ? prev.stay + 1 : 0;
    p.ready ||= p.stay > 0;
    if (toss && atWindow(a, WEST)) {
      p.toss = true;
      p.startX = a.x;
      p.preview = DOWN_TICKS;
      p.rehearsed ||= p.ready;
    } else if (p.preview) p.preview--;
    if (p.preview) Object.assign(p, flight(false, 1 - p.preview / DOWN_TICKS, p.startX));
    return p;
  }
  if (!ghost || prev.phase === 'lost') return p;
  if (p.phase === 'waiting' && atWindow(a, EAST)) p.phase = 'held';
  if (p.phase === 'held') {
    if (a.x <= 802) {
      p.phase = 'lost';
      p.miss = 'dark';
    } else if (toss && atWindow(a, EAST)) {
      p.phase = 'up';
      p.toss = true;
      p.startX = a.x;
      p.elapsed = 0;
    }
  } else if (p.phase === 'caught' && a.x >= 408) {
    p.phase = 'lost';
    p.miss = 'dark';
  }
  if (p.phase === 'up' || p.phase === 'down') {
    const up = p.phase === 'up';
    const duration = up ? UP_TICKS : DOWN_TICKS;
    if (prev.phase === p.phase) p.elapsed++;
    Object.assign(p, flight(up, Math.min(1, p.elapsed / duration), p.startX));
    if (p.elapsed >= duration) {
      if (atWindow(up ? ghost : a, up ? EAST : WEST)) p.phase = up ? 'carried' : 'caught';
      else if (p.elapsed >= duration + 10) {
        p.phase = 'lost';
        p.miss = up ? 'blue' : 'player';
      }
    }
  }
  // Read the discrete release from the recording, never from a held final pose.
  if (p.phase === 'carried' && ghostToss && atWindow(ghost, WEST)) {
    p.phase = 'down';
    p.startX = ghost.x;
    p.elapsed = 0;
    Object.assign(p, flight(false, 0, p.startX));
  }
  const holder = p.phase === 'carried' ? ghost : p.phase === 'held' || p.phase === 'caught' ? a : null;
  if (holder) {
    const side = holder.x > 1060 ? -1 : holder === ghost && holder.x < 196 ? 1 : holder.facing;
    p.x = holder.x + side * 26;
    p.y = holder.y - 34;
  }
  return p;
}
