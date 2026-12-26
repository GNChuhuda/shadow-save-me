import type { InstantGateConfig, LevelDefinition } from '../levels/schema';
import { correspondingPoint } from './space';
import type { Direction, GameState, MirrorAxis, Point } from './types';

export type BlockReason = 'wall' | 'echo-gate' | 'exit-door' | 'collapsed' | 'pulse' | null;

/** Maps a history point into echo space. Right-hand targets map back to the source tile. */
export function echoPosition(point: Point, level: LevelDefinition, axis: MirrorAxis = 'lr'): Point {
  return correspondingPoint(point, level.width, level.mechanics, level.height, axis);
}

export function mirrorAxis(state: GameState, index = getTurn(state)): MirrorAxis {
  return state.mirrorTrail?.[index] ?? 'lr';
}

/** Switching the mirror never rewrites the past or changes a queued echo. */
export function recordedEcho(state: GameState, level: LevelDefinition, index: number): Point | null {
  const point = state.path[index];
  return point ? echoPosition(point, level, mirrorAxis(state, index)) : null;
}

/** The HUD and shutters always show the beat of the move being considered. */
export function nextBeat(state: GameState): 1 | 2 | 3 {
  return (getTurn(state) % 3 + 1) as 1 | 2 | 3;
}

export function isPulseTile(tile: string | undefined): tile is '1' | '2' {
  return tile === '1' || tile === '2';
}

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
    const slot = fragileSlotAt(level, recordedEcho(state, level, index)!);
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
 * depends on the last `delay` positions and their mirror axes, on whether the exit door is open and
 * on the collapsed tiles and the shutter beat when there are timed gates.
 */
export function getStateKey(state: GameState, level: LevelDefinition): string {
  const recent = state.path
    .slice(-level.delay)
    .map(({ x, y }) => `${x},${y}`)
    .join(';');
  const axes = state.mirrorTrail?.slice(-level.delay).join('') ?? '';
  const phase = level.mechanics.pulse ? String(nextBeat(state)) : '';
  const door = axes + phase + (state.doorUnlockedAt === null ? state.firstSeal?.tile ?? 'locked' : 'open');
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
  return recordedEcho(state, level, historyIndex);
}

export function getNextGhost(state: GameState, level: LevelDefinition): Point | null {
  const historyIndex = getTurn(state) + 1 - level.delay;
  return recordedEcho(state, level, historyIndex);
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
  if (level.mechanics.pulse && isPulseTile(tile) && Number(tile) !== nextBeat(state)) return 'pulse';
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

/** The first star stays lit until the player rewinds past its activation. */
export function isSealLit(state: GameState, tile: string): boolean {
  return isExitDoorOpen(state) || state.firstSeal?.tile === tile;
}

export function syncedPlayerPad(state: GameState, level: LevelDefinition): string | undefined {
  const door = level.mechanics.persistentDoor;
  if (!door || !pointsEqual(getGhost(state, level), level.positions.markers[door.ghostSwitch])) return;
  return [door.playerSwitch, door.secondPlayerSwitch].find((tile) =>
    tile && pointsEqual(getPlayer(state), level.positions.markers[tile]),
  );
}

export function shouldUnlockExitDoor(state: GameState, level: LevelDefinition): boolean {
  const tile = syncedPlayerPad(state, level);
  if (!tile) return false;
  return !level.mechanics.persistentDoor?.secondPlayerSwitch ||
    (state.firstSeal !== undefined && state.firstSeal.tile !== tile);
}
