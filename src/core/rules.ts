import type { InstantGateConfig, LevelDefinition } from '../levels/schema';
import type { Direction, GameState, Point } from './types';

export type BlockReason = 'wall' | 'echo-gate' | 'exit-door' | 'collapsed' | null;

export const directions: readonly Direction[] = ['up', 'down', 'left', 'right'];

// Slot of each fragile tile on its level's grid; -1 for every other tile.
const fragileSlots = new WeakMap<LevelDefinition, Int16Array>();

function getFragileSlots(level: LevelDefinition): Int16Array {
  let slots = fragileSlots.get(level);
  if (slots === undefined) {
    slots = new Int16Array(level.width * level.height).fill(-1);
    level.fragile.forEach((tile, index) => {
      slots![tile.y * level.width + tile.x] = index;
    });
    fragileSlots.set(level, slots);
  }
  return slots;
}

function fragileSlotAt(level: LevelDefinition, point: Point): number {
  if (point.x < 0 || point.y < 0 || point.x >= level.width || point.y >= level.height) return -1;
  return getFragileSlots(level)[point.y * level.width + point.x];
}

export function isFragileTile(level: LevelDefinition, point: Point): boolean {
  return fragileSlotAt(level, point) >= 0;
}

/**
 * Which fragile tiles have collapsed: one bit per entry of `level.fragile`.
 * A tile collapses in the turn the echo steps on it, i.e. `delay` turns after
 * the player was last there, and stays closed for the rest of the attempt.
 */
export function getCollapsedMask(state: GameState, level: LevelDefinition): number {
  let mask = 0;
  const last = getTurn(state) - level.delay;
  for (let index = 0; index <= last; index += 1) {
    const slot = fragileSlotAt(level, state.path[index]);
    if (slot >= 0) mask |= 1 << slot;
  }
  return mask;
}

export function isCollapsed(state: GameState, level: LevelDefinition, point: Point): boolean {
  const slot = fragileSlotAt(level, point);
  return slot >= 0 && (getCollapsedMask(state, level) & (1 << slot)) !== 0;
}

/**
 * Two states with the same key behave identically from now on: the future only
 * depends on the last `delay` positions, on whether the exit door is open and
 * on which fragile tiles have collapsed.
 */
export function getStateKey(state: GameState, level: LevelDefinition): string {
  const recent = state.path
    .slice(-level.delay)
    .map(({ x, y }) => `${x},${y}`)
    .join(';');
  const door = state.doorUnlockedAt === null ? 'locked' : 'open';
  return level.fragile.length === 0
    ? `${door}|${recent}`
    : `${door}|${getCollapsedMask(state, level)}|${recent}`;
}

export function pointsEqual(
  left: Point | null | undefined,
  right: Point | null | undefined,
): boolean {
  return Boolean(left && right && left.x === right.x && left.y === right.y);
}

export function getTurn(state: GameState): number {
  return state.path.length - 1;
}

export function getPlayer(state: GameState): Point {
  return state.path[state.path.length - 1];
}

export function getGhost(state: GameState, level: LevelDefinition): Point | null {
  const historyIndex = getTurn(state) - level.delay;
  return historyIndex >= 0 ? state.path[historyIndex] : null;
}

export function getNextGhost(state: GameState, level: LevelDefinition): Point | null {
  const historyIndex = getTurn(state) + 1 - level.delay;
  return historyIndex >= 0 ? state.path[historyIndex] : null;
}

export function getTile(level: LevelDefinition, point: Point): string | undefined {
  return level.map[point.y]?.[point.x];
}

export function getInstantGate(
  level: LevelDefinition,
  tile: string,
): InstantGateConfig | undefined {
  return level.mechanics.instantGates.find((gate) => gate.tile === tile);
}

export function isInstantGateReady(
  state: GameState,
  level: LevelDefinition,
  gateTile: string,
): boolean {
  const gate = getInstantGate(level, gateTile);
  return Boolean(
    gate &&
      pointsEqual(
        getNextGhost(state, level),
        level.positions.markers[gate.ghostSwitch],
      ),
  );
}

export function isExitDoorOpen(state: GameState): boolean {
  return state.doorUnlockedAt !== null;
}

export function getBlockReason(
  state: GameState,
  level: LevelDefinition,
  destination: Point,
): BlockReason {
  const tile = getTile(level, destination);

  if (!tile || tile === '#') return 'wall';
  // A fragile tile closes in the very step the echo arrives on it.
  if (
    isCollapsed(state, level, destination) ||
    (isFragileTile(level, destination) && pointsEqual(destination, getNextGhost(state, level)))
  ) {
    return 'collapsed';
  }
  if (getInstantGate(level, tile) && !isInstantGateReady(state, level, tile)) {
    return 'echo-gate';
  }
  if (
    tile === level.mechanics.persistentDoor?.tile &&
    !isExitDoorOpen(state)
  ) {
    return 'exit-door';
  }

  return null;
}

export function shouldUnlockExitDoor(
  state: GameState,
  level: LevelDefinition,
): boolean {
  const door = level.mechanics.persistentDoor;
  if (!door) return false;

  return (
    pointsEqual(getGhost(state, level), level.positions.markers[door.ghostSwitch]) &&
    pointsEqual(getPlayer(state), level.positions.markers[door.playerSwitch])
  );
}
