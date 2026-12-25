import type { Point } from './types';

/** The two courts share a wall. Mapping a target back uses the inverse rotation. */
export function correspondingPoint(
  point: Point,
  width: number,
  mode: { readonly rotate?: boolean; readonly mirror?: boolean },
): Point {
  const { x, y } = point;
  if (mode.rotate) {
    const axis = (width - 1) / 2;
    if (x < axis) return { x: width - 1 - y, y: x };
    if (x > axis) return { x: y, y: width - 1 - x };
  }
  return mode.mirror ? { x: width - 1 - x, y } : point;
}
