import type { LevelDefinition } from '../levels/schema';
import {
  echoPosition,
  getBlockReason,
  getGhost,
  getInstantGate,
  getPlayer,
  getTile,
  getTurn,
  isCollapsed,
  isFragileTile,
  isPulseTile,
  mirrorAxis,
  shouldUnlockExitDoor,
  syncedPlayerPad,
} from './rules';
import type { Direction, GameState, MoveEvent, Point, StepResult } from './types';

const directionVectors: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function createInitialState(level: LevelDefinition): GameState {
  return {
    levelId: level.id,
    ...(level.mechanics.switchableMirror ? { mirrorTrail: ['lr'] as const } : {}),
    path: [{ ...level.positions.start }],
    doorUnlockedAt: null,
    won: false,
  };
}

export function step(
  state: GameState,
  direction: Direction,
  level: LevelDefinition,
): StepResult {
  if (state.won) {
    return { state, moved: false, event: 'already-won' };
  }

  const player = getPlayer(state);
  const vector = directionVectors[direction];
  const destination = {
    x: player.x + vector.x,
    y: player.y + vector.y,
  };
  const blockReason = getBlockReason(state, level, destination);

  if (blockReason === 'wall') {
    return { state, moved: false, event: 'wall-blocked' };
  }
  if (blockReason === 'bridge') {
    return { state, moved: false, event: 'bridge-blocked' };
  }
  if (blockReason === 'pulse') {
    const pulse = getTile(level, destination);
    return { state, moved: false, event: 'pulse-blocked', pulse: isPulseTile(pulse) ? pulse : undefined };
  }
  if (blockReason === 'collapsed') {
    return { state, moved: false, event: 'floor-blocked' };
  }
  if (blockReason === 'echo-gate') {
    const gate = getInstantGate(level, getTile(level, destination) ?? '');
    return {
      state,
      moved: false,
      event: 'echo-gate-blocked',
      ...(gate
        ? { gate: { tile: gate.tile, ghostSwitch: gate.ghostSwitch } }
        : {}),
    };
  }
  if (blockReason === 'exit-door') {
    return { state, moved: false, event: 'exit-door-blocked' };
  }

  const tile = getTile(level, destination);
  const instantGate = tile ? getInstantGate(level, tile) : undefined;
  let nextState: GameState = {
    ...state,
    path: [...state.path, destination],
  };
  if (state.mirrorTrail) {
    const axis = mirrorAxis(state);
    const next = tile === 'M' ? (axis === 'lr' ? 'ud' : 'lr') : axis;
    nextState = { ...nextState, mirrorTrail: [...state.mirrorTrail, next] };
  }
  // The echo has just moved onto the tile the player left `delay` turns ago.
  const echoTile = getGhost(nextState, level);
  const collapsed =
    echoTile && isFragileTile(level, echoTile) && !isCollapsed(state, level, echoTile)
      ? [echoTile]
      : undefined;
  const finish = (event: MoveEvent, extra: Partial<StepResult> = {}): StepResult => ({
    state: nextState,
    moved: true,
    event,
    ...(collapsed ? { collapsed } : {}),
    ...extra,
  });

  const door = level.mechanics.persistentDoor;
  if (door?.secondPlayerSwitch && !state.firstSeal) {
    const tile = syncedPlayerPad(nextState, level);
    if (tile) {
      nextState = { ...nextState, firstSeal: { tile, turn: getTurn(nextState) } };
      return finish('seal-lit');
    }
  }
  if (nextState.doorUnlockedAt === null && shouldUnlockExitDoor(nextState, level)) {
    nextState = {
      ...nextState,
      doorUnlockedAt: getTurn(nextState),
    };
  }

  if (
    tile === level.mechanics.exit.tile &&
    (!level.mechanics.persistentDoor || nextState.doorUnlockedAt !== null)
  ) {
    nextState = { ...nextState, won: true };
    return finish('won');
  }

  if (nextState.doorUnlockedAt === getTurn(nextState)) {
    return finish('door-unlocked');
  }
  if (instantGate) {
    return finish('echo-gate-passed', {
      gate: { tile: instantGate.tile, ghostSwitch: instantGate.ghostSwitch },
    });
  }
  if (tile === 'M' && state.mirrorTrail) return finish('mirror-flipped');
  if (getTurn(nextState) === level.delay) {
    return finish('ghost-appeared');
  }
  if (level.mechanics.dualEcho && getTurn(nextState) === 2 * level.delay) {
    return finish('far-ghost-appeared');
  }
  const echoTarget = echoPosition(destination, level, mirrorAxis(nextState));
  const switchTile = getTile(level, echoTarget);
  if (switchTile && level.mechanics.instantGates.some(gate =>
    gate.ghostSwitch === switchTile || gate.farSwitch === switchTile)) {
    return finish('standing-on-a', { switchTile });
  }
  if (
    door &&
    (tile === door.playerSwitch || tile === door.secondPlayerSwitch) &&
    !syncedPlayerPad(nextState, level)
  ) {
    return finish('standing-on-b-without-ghost');
  }

  return finish('moved');
}

/** The state as it was after `turn` valid moves, with the win cleared. */
export function rewindTo(state: GameState, turn: number): GameState {
  const path = state.path.slice(0, turn + 1);

  return {
    ...state,
    path,
    ...(state.mirrorTrail ? { mirrorTrail: state.mirrorTrail.slice(0, turn + 1) } : {}),
    ...(state.firstSeal && turn < state.firstSeal.turn ? { firstSeal: undefined } : {}),
    doorUnlockedAt:
      state.doorUnlockedAt !== null && turn < state.doorUnlockedAt
        ? null
        : state.doorUnlockedAt,
    won: false,
  };
}

export function undo(state: GameState): GameState {
  const turn = getTurn(state);
  return turn === 0 ? state : rewindTo(state, turn - 1);
}

export function reset(level: LevelDefinition): GameState {
  return createInitialState(level);
}
