import { getFarGhost, getGhost, getPlayer, getTile, getTurn, mirrorAxis, isExitDoorOpen, isInstantGateReady, isSealLit, pointsEqual, recordedEcho } from '../core/rules';
import type { GameState, MirrorAxis, Point } from '../core/types';
import type { LevelDefinition } from '../levels/schema';

/** Oldest first. Empty slots precede the first appearance of the echo. */
export function mirrorQueue(state: GameState, level: LevelDefinition): (MirrorAxis | null)[] {
  const start = getTurn(state) + 1 - level.delay;
  return Array.from({ length: level.delay }, (_, i) => start + i < 0 ? null : mirrorAxis(state, start + i));
}

/** Show the nearest useful countdown once. Each deck still previews its next orientation. */
export function bridgeBadge(state: GameState, level: LevelDefinition): Point | undefined {
  const player = getPlayer(state);
  const footprints = state.path.slice(-2 * level.delay - 1);
  let best = 5;
  let point: Point | undefined;
  for (let y = player.y - 4; y <= player.y + 4; y++) {
    for (let x = player.x - 4; x <= player.x + 4; x++) {
      const distance = Math.abs(x - player.x) + Math.abs(y - player.y);
      if (distance >= best || getTile(level, { x, y }) !== '+') continue;
      if (footprints.some(p => p.x === x && p.y === y)) continue;
      best = distance;
      point = { x, y };
    }
  }
  return point;
}

// Reuse the switch colour on its gate, including the frame, light and pass effect.
const switchColors: Readonly<Record<string, string>> = {
  A: '#5aecd0',
  C: '#71b5ff',
  B: '#ff89be',
  K: '#d3adff',
  Y: '#65f1cc',
};
export const doorColor = '#ffd06c';
export const roleNames = { ghost: '影', far: '蓝', player: '我' };

interface Pad {
  readonly role: keyof typeof roleNames;
  readonly color: string;
}

interface GateMark {
  readonly color: string;
  readonly ghostSwitch: string;
  readonly farSwitch?: string;
}

interface Mechanisms {
  readonly pads: ReadonlyMap<string, Pad>;
  readonly gates: ReadonlyMap<string, GateMark>;
  readonly door?: NonNullable<LevelDefinition['mechanics']['persistentDoor']> & { color: string };
}

const bindings = new WeakMap<LevelDefinition, Mechanisms>();

/** Roles belong to the level, not the letter. B changes roles between levels 1 and 4. */
export function getMechanisms(level: LevelDefinition): Mechanisms {
  const existing = bindings.get(level);
  if (existing) return existing;

  const pads = new Map<string, Pad>();
  const gates = new Map<string, GateMark>();
  const { instantGates, persistentDoor } = level.mechanics;
  for (const { tile, ghostSwitch, farSwitch } of instantGates) {
    const color = switchColors[ghostSwitch] ?? '#b9a1ff';
    pads.set(ghostSwitch, { role: 'ghost', color });
    if (farSwitch) pads.set(farSwitch, { role: 'far', color });
    gates.set(tile, { color, ghostSwitch, farSwitch });
  }
  const door = persistentDoor && { ...persistentDoor, color: doorColor };
  if (door) {
    if (!pads.has(door.ghostSwitch)) pads.set(door.ghostSwitch, { role: 'ghost', color: doorColor });
    if (door.farSwitch && !pads.has(door.farSwitch)) pads.set(door.farSwitch, { role: 'far', color: doorColor });
    pads.set(door.playerSwitch, { role: 'player', color: doorColor });
    if (door.secondPlayerSwitch) pads.set(door.secondPlayerSwitch, { role: 'player', color: doorColor });
  }
  const result = { pads, gates, door };
  bindings.set(level, result);
  return result;
}

// At the fork the blue pad is still four steps away, beyond the board's three-step trail.
// Count only recorded footsteps. A detour may queue the same pad more than once.
export function padCountdowns(state: GameState, level: LevelDefinition): Map<string, number> {
  const arrivals = new Map<string, number>();
  if (state.won || !level.mechanics.dualEcho || !level.mechanics.persistentDoor?.secondPlayerSwitch) return arrivals;
  const { pads } = getMechanisms(level);
  const turn = getTurn(state);
  for (let age = Math.min(turn, 2 * level.delay - 1); age >= 0; age--) {
    const tile = getTile(level, recordedEcho(state, level, turn - age)!)!;
    const role = pads.get(tile)?.role;
    if (!role || role === 'player' || arrivals.has(tile)) continue;
    const remaining = (role === 'far' ? 2 : 1) * level.delay - age;
    if (remaining > 0) arrivals.set(tile, remaining);
  }
  return arrivals;
}

/** Live occupancy and next-turn predictions are deliberately separate. */
export function getMechanismState(level: LevelDefinition, state: GameState, assist: boolean) {
  const actors = { ghost: getGhost(state, level), far: getFarGhost(state, level), player: getPlayer(state) };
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
    const shared = door && (tile === door.ghostSwitch || tile === door.farSwitch) && pad.color !== door.color;
    const star = door?.secondPlayerSwitch && pad.role === 'player' ? ' star-pad' : '';
    const name = level.mechanics.dualEcho && pad.role === 'ghost' ? '紫' : roleNames[pad.role];
    return `<span class="mark pad-mark ${pad.role}${star}${shared ? ' shared' : ''}" data-pad="${tile}"
      style="--ink:${pad.color}"><span>${name}</span><b class="letter">${tile}</b></span>`;
  }
  const color = gates.get(tile)?.color ?? doorColor;
  return `<b class="mark gate-mark" data-gate="${tile}" style="--ink:${color}"><span class="letter">${tile}</span></b>`;
}

export function mechanismKey(level: LevelDefinition): string {
  const { gates, door } = getMechanisms(level);
  const mark = (tile: string) => mechanismMark(level, tile);
  const link = '<span class="link" aria-hidden="true">→</span>';
  const contacts = ({ ghostSwitch, farSwitch }: GateMark) =>
    (farSwitch ? mark(farSwitch) + '<span>+</span>' : '') + mark(ghostSwitch);
  const voices = ({ ghostSwitch, farSwitch }: GateMark) =>
    (farSwitch ? `蓝影踩 ${farSwitch}，` : '') + (level.mechanics.dualEcho ? '紫影' : '影子') + '踩 ' + ghostSwitch;
  const pairs = Array.from(gates, ([tile, gate]) =>
    `<span class="pair" role="group" data-pair="${tile}" style="--ink:${gate.color}"
       aria-label="进入 ${tile} 门时，${voices(gate)}">
      ${contacts(gate)}${link}${mark(tile)}
    </span>`,
  );
  const sync = door?.secondPlayerSwitch ? `
    <span class="pair duo stars" role="group" aria-label="${voices(door)} 时，分别点亮 ${door.playerSwitch} 和 ${door.secondPlayerSwitch}，顺序不限">
      ${contacts(door)}<span>${door.farSwitch ? '分次' : '分别配合'}</span>${mark(door.playerSwitch)}${mark(door.secondPlayerSwitch)}
      ${link}${mark(door.tile)}<span class="door-state" role="status"></span>
    </span>` : door ? `
    <span class="pair duo" role="group" aria-label="同一步，${voices(door)}，你踩 ${door.playerSwitch}，永久开启 ${door.tile} 门">
      <strong>同时</strong>${contacts(door)}<span>+</span>${mark(door.playerSwitch)}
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
  const queue = (lane: string) => [1, 2, 3].map(i => `<i data-${lane}-in="${i}">·</i>`).join('');
  const echoes = level.mechanics.dualEcho ? `
    <span class="echo-key" aria-label="紫影跟随三步前的你，蓝影跟随六步前的你">
      <b>紫影 · 3 步 ${queue('near')}</b><b>蓝影 · 6 步 ${queue('far')}</b>
    </span>` : '';
  const bridge = level.mechanics.rotatingBridges ? `
    <span class="bridge-key" role="group" aria-label="桥面当前方向和未来三步的方向">
      <strong>桥</strong><b data-bridge-in="0"></b><span>›</span>
      ${[1, 2, 3].map(i => `<b data-bridge-in="${i}"></b>`).join('')}
      <strong class="bridge-prediction"></strong>
    </span>` : '';
  return `<div class="mechanism-key" role="group" aria-label="开关与门">
    ${echoes}<div class="pair-list">${pairs.join('')}</div>${sync}${pulse}${mirror}${dial}${bridge}
  </div>`;
}
