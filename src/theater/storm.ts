import type { Actor } from './engine';
import type { Platform } from './levels';

export const glass = { left: 300, right: 600, top: 335 };
export const ROPE = 890;
export const DELAY = 48;
export const DROP = 32;
export const STAR_WINDOW = 96;
export const STREET = 532;
export const high = { left: 1010, right: 1200, top: 148 };
interface Strike {
  x: number;
  target: 'bridge' | 'rope' | 'ground';
}
type Warning = Strike & { left: number };
export interface Storm {
  practice: boolean;
  warning?: Warning;
  queued?: Warning;
  strike?: Strike;
  boxAge: number;
  glassAge: number;
  core: boolean;
  hit: boolean;
  aimedRope: boolean;
  aimedGlass: boolean;
}

export function startStorm(practice: boolean): Storm {
  return { practice, boxAge: -1, glassAge: -1, core: false, hit: false, aimedRope: false, aimedGlass: false };
}

export function boxTop(age: number) {
  return age < 0 ? 80 : 80 + 161 * (age / DROP) ** 2;
}

export function starActive(storm: Storm) {
  return storm.core && storm.glassAge >= 0 && storm.glassAge < STAR_WINDOW;
}

export function lightningAt(x: number): Strike {
  if (Math.abs(x - ROPE) <= 72) return { x: ROPE, target: 'rope' };
  return { x, target: x >= glass.left && x <= glass.right ? 'bridge' : 'ground' };
}

// Each landing is an edge in the original tape. A second jump may land one
// frame before the first discharge, so keep both timers in the snapshot.
export function charge(prev: Storm): Storm {
  const storm: Storm = { ...prev, strike: undefined };
  if (storm.boxAge >= 0 && storm.boxAge < DROP) storm.boxAge++;
  if (storm.glassAge >= 0 && storm.glassAge < STAR_WINDOW) storm.glassAge++;
  if (storm.queued) storm.queued = { ...storm.queued, left: storm.queued.left - 1 };
  if (prev.warning) {
    const { x, left, target } = prev.warning;
    if (left > 1) storm.warning = { x, target, left: left - 1 };
    else {
      storm.strike = { x, target };
      storm.warning = storm.queued;
      storm.queued = undefined;
      if (!storm.practice) {
        if (target === 'rope' && storm.boxAge < 0) storm.boxAge = 0;
        if (target === 'bridge' && storm.glassAge < 0) storm.glassAge = 0;
      }
    }
  }
  return storm;
}

export function landStorm(storm: Storm, actor: Actor, landingX?: number) {
  if (landingX !== undefined) {
    const strike = lightningAt(landingX);
    const warning = { ...strike, left: DELAY };
    if (storm.warning) storm.queued = warning;
    else storm.warning = warning;
    storm.aimedRope ||= strike.target === 'rope';
    storm.aimedGlass ||= strike.target === 'bridge' && storm.aimedRope;
  }
  if (storm.practice) return;
  if (storm.strike && actor.y <= glass.top + 55 && Math.abs(storm.strike.x - actor.x) <= 48) storm.hit = true;
  if (!storm.hit && actor.grounded && actor.y === high.top && Math.abs(actor.x - 1110) <= 42)
    storm.core = true;
  if (
    storm.boxAge > 0 &&
    storm.boxAge <= DROP &&
    actor.y <= glass.top &&
    actor.y > boxTop(storm.boxAge) &&
    actor.y - 55 < boxTop(storm.boxAge) + 94 &&
    Math.abs(actor.x - ROPE) < 79
  )
    storm.hit = true;
}

export function stormDecks(storm: Storm, platforms: Platform[]): Platform[] {
  const decks = platforms.slice();
  if (storm.glassAge < 0) decks.push(glass);
  if (storm.boxAge === DROP) decks.push({ left: 826, right: 954, top: boxTop(DROP) });
  return decks;
}
