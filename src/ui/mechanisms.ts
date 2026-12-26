import { getGhost, getPlayer, getTurn, mirrorAxis, isExitDoorOpen, isInstantGateReady, isSealLit, pointsEqual } from '../core/rules';
import type { GameState, MirrorAxis } from '../core/types';
import type { LevelDefinition } from '../levels/schema';

/** Oldest first. Empty slots precede the first appearance of the echo. */
export function mirrorQueue(state: GameState, level: LevelDefinition): (MirrorAxis | null)[] {
  const start = getTurn(state) + 1 - level.delay;
  return Array.from({ length: level.delay }, (_, i) => start + i < 0 ? null : mirrorAxis(state, start + i));
}

// Reuse the switch colour on its gate, including the frame, light and pass effect.
const switchColors: Readonly<Record<string, string>> = {
  A: '#5aecd0',
  C: '#71b5ff',
  B: '#ff89be',
  K: '#d3adff',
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
    if (door.secondPlayerSwitch) pads.set(door.secondPlayerSwitch, { role: 'player', color: doorColor });
  }
  const result = { pads, gates, door };
  bindings.set(level, result);
  return result;
}

/** Live occupancy and next-turn predictions are deliberately separate. */
export function getMechanismState(level: LevelDefinition, state: GameState, assist: boolean) {
  const actors = { ghost: getGhost(state, level), player: getPlayer(state) };
  const { pads, gates, door } = getMechanisms(level);
  const lit = new Set<string>();
  const pressed = new Set<string>();
  const ready = new Set<string>();
  for (const [tile, pad] of pads) {
    if (door?.secondPlayerSwitch && pad.role === 'player' && isSealLit(state, tile)) lit.add(tile);
    if (pointsEqual(actors[pad.role], level.positions.markers[tile])) pressed.add(tile);
  }
  if (assist) {
    for (const tile of gates.keys()) {
      if (isInstantGateReady(state, level, tile)) ready.add(tile);
    }
  }
  return { pressed, ready, lit, unlocked: isExitDoorOpen(state) };
}

/** One set of labels for the screen legend, the projected scene and the flat grid. */
export function mechanismMark(level: LevelDefinition, tile: string): string {
  const { pads, gates, door } = getMechanisms(level);
  const pad = pads.get(tile);
  if (pad) {
    const shared = tile === door?.ghostSwitch && pad.color !== door.color;
    const star = door?.secondPlayerSwitch && pad.role === 'player' ? ' star-pad' : '';
    return `<span class="mark pad-mark ${pad.role}${star}${shared ? ' shared' : ''}" data-pad="${tile}"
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
  const sync = door?.secondPlayerSwitch ? `
    <span class="pair duo stars" role="group" aria-label="影子踩 ${door.ghostSwitch} 时，分别点亮 ${door.playerSwitch} 和 ${door.secondPlayerSwitch}，顺序不限">
      ${mark(door.ghostSwitch)}<span>分别配合</span>${mark(door.playerSwitch)}${mark(door.secondPlayerSwitch)}
      ${link}${mark(door.tile)}<span class="door-state" role="status"></span>
    </span>` : door ? `
    <span class="pair duo" role="group" aria-label="同一步，影子踩 ${door.ghostSwitch}，你踩 ${door.playerSwitch}，永久开启 ${door.tile} 门">
      <strong>同时</strong>${mark(door.ghostSwitch)}<span>+</span>${mark(door.playerSwitch)}
      ${link}${mark(door.tile)}<span class="door-state" role="status"></span>
    </span>` : '';
  const pulse = level.mechanics.pulse ? `<span class="beat-key" role="status">下一拍
    <b data-beat="1">1</b><b data-beat="2">2</b><b data-beat="3">3</b>
    <span class="beat-state"></span></span>` : '';
  const mirror = level.mechanics.switchableMirror ? `
    <span class="mirror-key" role="group" title="当前镜面和影子接下来每一步使用的镜面，从左到右重演">
      <b data-mirror>◈ 左右镜</b><span>影</span>
      ${Array.from({ length: level.delay }, (_, i) => `<i data-echo-in="${i + 1}">·</i>`).join('')}
    </span>` : '';
  const dial = level.mechanics.rotate ? `
    <span class="turn-key" aria-label="你的方向顺时针转过 90 度，三步后影子重演" title="每走一步，右院的影子会在三步后按右侧方向移动">
      <b>我 <i data-heading="player">↑</i></b> ↷ 90° <b>影 <i data-heading="echo">→</i></b>
    </span>` : '';
  return `<div class="mechanism-key" role="group" aria-label="开关与门">
    <div class="pair-list">${pairs.join('')}</div>${sync}${pulse}${mirror}${dial}
  </div>`;
}
