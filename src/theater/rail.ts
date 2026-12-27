import type { Platform } from './levels';

export interface CableCar extends Platform {
  car: 0 | 1;
  x: number;
}

export const LEFT_MARK = 234;
export const RIGHT_MARK = 836;
export const CAR_HALF = 70;

/** The recorded runner pulls the lower car outward as a counterweight
 * brings the upper one back. No free-running timer. */
export function cars(x = LEFT_MARK): CableCar[] {
  const p = Math.max(0, Math.min(1, (x - LEFT_MARK) / (RIGHT_MARK - LEFT_MARK)));
  const deck = (car: 0 | 1, center: number, top: number): CableCar => ({
    car,
    x: center,
    left: center - CAR_HALF,
    right: center + CAR_HALF,
    top,
  });
  return [deck(0, 240 + 264 * p, 343), deck(1, 928 - 246 * p, 260)];
}
