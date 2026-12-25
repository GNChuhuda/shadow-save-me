import { getGhost, getPlayer, isExitDoorOpen, isInstantGateReady, pointsEqual } from '../core/rules';
import type { GameState } from '../core/types';
import type { LevelDefinition } from '../levels/schema';

// Reuse the switch colour on its gate, including the frame, light and pass effect.
const switchColors: Readonly<Record<string, string>> = {
  A: '#5aecd0',
  C: '#71b5ff',
  B: '#ff89be',
};
export const doorColor = '#ffd06c';
export const roleNames = { ghost: '影', player: '我' };

interface Pad {
  readonly role: keyof typeof roleNames;
  readonly color: string;
}

interface Mechanisms {
  readonly pads: ReadonlyMap<string, Pad>;
  readonly gates: ReadonlyMap<string, { color: string; ghostSwitch: string }>;
  readonly door?: NonNullable<LevelDefinition['mechanics']['persistentDoor']> & { color: string };
}

const bindings = new WeakMap<LevelDefinition, Mechanisms>();

/** Roles belong to the level, not the letter. B changes roles between levels 1 and 4. */
export function getMechanisms(level: LevelDefinition): Mechanisms {
  const existing = bindings.get(level);
  if (existing) return existing;

  const pads = new Map<string, Pad>();
  const gates = new Map<string, { color: string; ghostSwitch: string }>();
  const { instantGates, persistentDoor } = level.mechanics;
  for (const { tile, ghostSwitch } of instantGates) {
    const color = switchColors[ghostSwitch] ?? '#b9a1ff';
    pads.set(ghostSwitch, { role: 'ghost', color });
    gates.set(tile, { color, ghostSwitch });
  }
  const door = persistentDoor && { ...persistentDoor, color: doorColor };
  if (door) {
    if (!pads.has(door.ghostSwitch)) pads.set(door.ghostSwitch, { role: 'ghost', color: doorColor });
    pads.set(door.playerSwitch, { role: 'player', color: doorColor });
  }
  const result = { pads, gates, door };
  bindings.set(level, result);
  return result;
}

/** Live occupancy and next-turn predictions are deliberately separate. */
export function getMechanismState(level: LevelDefinition, state: GameState, assist: boolean) {
  const actors = { ghost: getGhost(state, level), player: getPlayer(state) };
  const { pads, gates } = getMechanisms(level);
  const pressed = new Set<string>();
  const ready = new Set<string>();
  for (const [tile, pad] of pads) {
    if (pointsEqual(actors[pad.role], level.positions.markers[tile])) pressed.add(tile);
  }
  if (assist) {
    for (const tile of gates.keys()) {
      if (isInstantGateReady(state, level, tile)) ready.add(tile);
    }
  }
  return { pressed, ready, unlocked: isExitDoorOpen(state) };
}

/** One set of labels for the screen legend, the projected scene and the flat grid. */
export function mechanismMark(level: LevelDefinition, tile: string): string {
  const { pads, gates, door } = getMechanisms(level);
  const pad = pads.get(tile);
  if (pad) {
    const shared = tile === door?.ghostSwitch && pad.color !== door.color;
    return `<span class="mark pad-mark ${pad.role}${shared ? ' shared' : ''}" data-pad="${tile}"
      style="--ink:${pad.color}"><span>${roleNames[pad.role]}</span><b>${tile}</b></span>`;
  }
  const color = gates.get(tile)?.color ?? doorColor;
  return `<b class="mark gate-mark" data-gate="${tile}" style="--ink:${color}">${tile}</b>`;
}

export function mechanismKey(level: LevelDefinition): string {
  const { gates, door } = getMechanisms(level);
  const mark = (tile: string) => mechanismMark(level, tile);
  const link = '<span class="link" aria-hidden="true">→</span>';
  const pairs = Array.from(gates, ([tile, gate]) =>
    `<span class="pair" role="group" data-pair="${tile}" style="--ink:${gate.color}"
       aria-label="进入 ${tile} 门时，影子踩 ${gate.ghostSwitch}">
      ${mark(gate.ghostSwitch)}${link}${mark(tile)}
    </span>`,
  );
  const sync = door ? `
    <span class="pair duo" role="group" aria-label="同一步，影子踩 ${door.ghostSwitch}，你踩 ${door.playerSwitch}，永久开启 ${door.tile} 门">
      <strong>同时</strong>${mark(door.ghostSwitch)}<span>+</span>${mark(door.playerSwitch)}
      ${link}${mark(door.tile)}<span class="door-state" role="status"></span>
    </span>` : '';
  const pulse = level.mechanics.pulse ? `<span class="beat-key" role="status">下一拍
    <b data-beat="1">1</b><b data-beat="2">2</b><b data-beat="3">3</b>
    <span class="beat-state"></span></span>` : '';
  return `<div class="mechanism-key" role="group" aria-label="开关与门">
    <div class="pair-list">${pairs.join('')}</div>${sync}${pulse}
  </div>`;
}
