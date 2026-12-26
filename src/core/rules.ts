import type { InstantGateConfig, LevelDefinition } from '../levels/schema';
import { correspondingPoint } from './space';
import type { Direction, GameState, MirrorAxis, Point } from './types';

export type BlockReason = 'wall' | 'echo-gate' | 'exit-door' | 'collapsed' | 'pulse' | 'bridge' | null;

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
 * depends on pending echoes and their mirror axes, on whether the exit door is open and
 * on the collapsed tiles and the shutter beat when there are timed gates.
 */
export function getStateKey(state: GameState, level: LevelDefinition): string {
  const recent = level.mechanics.dualEcho
    ? dualHistoryKey(state, level)
    : state.path.slice(-level.delay).map(({ x, y }) => `${x},${y}`).join(';');
  const axes = state.mirrorTrail?.slice(-level.delay).join('') ?? '';
  const phase = level.mechanics.pulse ? String(nextBeat(state)) : '';
  const door = axes + phase + (state.doorUnlockedAt === null ? state.firstSeal?.tile ?? 'locked' : 'open');
  return level.fragile.length === 0
    ? `${door}|${recent}`
    : `${door}|${getCollapsedMask(state, level)}|${recent}`;
}

// Only the player needs exact coordinates. A pending footprint matters if it can
// operate a switch, turn a bridge or collapse a specific floor. Once replayed by
// the near echo it can only affect a far switch or cancel a bridge turn.
function dualHistoryKey(state: GameState, level: LevelDefinition): string {
  const turn = getTurn(state);
  const { instantGates, persistentDoor } = level.mechanics;
  const player = getPlayer(state);
  let key = `${player.x},${player.y}:`;
  for (let i = Math.max(0, turn - 2 * level.delay + 1); i <= turn; i++) {
    const position = recordedEcho(state, level, i)!;
    const tile = getTile(level, position);
    const nearPending = i > turn - level.delay;
    if (nearPending && isFragileTile(level, position)) key += `*${fragileSlotAt(level, position)};`;
    else if (tile === 'P' || tile === persistentDoor?.farSwitch || (nearPending && tile === persistentDoor?.ghostSwitch) ||
      instantGates.some(gate => tile === gate.farSwitch || (nearPending && tile === gate.ghostSwitch))) key += tile;
    else key += '.';
  }
  return key;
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

export function getFarGhost(state: GameState, level: LevelDefinition): Point | null {
  return level.mechanics.dualEcho ? recordedEcho(state, level, getTurn(state) - 2 * level.delay) : null;
}

export function getNextFarGhost(state: GameState, level: LevelDefinition): Point | null {
  return level.mechanics.dualEcho ? recordedEcho(state, level, getTurn(state) + 1 - 2 * level.delay) : null;
}

/** Each P contributes one quarter turn until the far echo replays it.
 * Only the next `delay` turns can be predicted from existing footsteps. */
export function bridgeAxis(state: GameState, level: LevelDefinition, ahead = 0): 'horizontal' | 'vertical' {
  if (!level.mechanics.rotatingBridges) return 'vertical';
  const turn = getTurn(state) + ahead;
  let horizontal = false;
  for (let i = turn - level.delay; i > turn - 2 * level.delay; i--) {
    const foot = recordedEcho(state, level, i);
    if (foot && getTile(level, foot) === 'P') horizontal = !horizontal;
  }
  return horizontal ? 'horizontal' : 'vertical';
}

export function turnsUntilRotation(state: GameState, level: LevelDefinition): number | null {
  if (!level.mechanics.rotatingBridges) return null;
  const now = bridgeAxis(state, level);
  for (let i = 1; i <= level.delay; i++) {
    if (bridgeAxis(state, level, i) !== now) return i;
  }
  return null;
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
  return Boolean(gate && pointsEqual(getNextGhost(state, level), level.positions.markers[gate.ghostSwitch]) &&
    (!gate.farSwitch || pointsEqual(getNextFarGhost(state, level), level.positions.markers[gate.farSwitch])));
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
  if (tile === '+' && level.mechanics.rotatingBridges) {
    const movement = getPlayer(state).x === destination.x ? 'vertical' : 'horizontal';
    if (movement !== bridgeAxis(state, level, 1)) return 'bridge';
  }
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
  if (door.farSwitch && !pointsEqual(getFarGhost(state, level), level.positions.markers[door.farSwitch])) return;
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
