import {
  echoPosition,
  getGhost,
  getNextGhost,
  getPlayer,
  getTurn,
  isCollapsed,
  isFragileTile,
  isPulseTile,
  nextBeat,
  pointsEqual,
} from '../core/rules';
import type { GameState, Point } from '../core/types';
import type { LevelDefinition } from '../levels/schema';
import { getMechanisms, getMechanismState, mechanismMark } from './mechanisms';

export interface GameElements {
  readonly board: HTMLElement;
  readonly turn: HTMLElement;
  readonly key: HTMLElement;
  readonly undoButton: HTMLButtonElement;
  readonly assistButton: HTMLButtonElement;
  readonly soundButton: HTMLButtonElement;
  readonly guideToggle: HTMLButtonElement;
  readonly guide: HTMLElement;
  readonly scene: HTMLElement;
  readonly par: HTMLElement;
  readonly feedback: HTMLElement;
  readonly winOverlay: HTMLElement;
  readonly winTitle: HTMLElement;
  readonly winRoutes: HTMLElement;
  readonly restartButton: HTMLButtonElement;
  readonly finalTurns: HTMLElement;
  readonly hintText: HTMLElement;
  readonly hintButton: HTMLButtonElement;
  readonly deadlock: HTMLElement;
  readonly deadlockText: HTMLElement;
  readonly rewindButton: HTMLButtonElement;
}

export interface RenderOptions {
  /** Reveal whether a gate lines up for the next step, on the board and in the status bar. */
  readonly assist: boolean;
  /** Draw the CSS tile grid. Off while the 3D scene draws the board instead. */
  readonly board: boolean;
}

function required<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`缺少界面元素：${selector}`);
  return element;
}

export function collectGameElements(root: ParentNode): GameElements {
  return {
    board: required(root, '#board'),
    turn: required(root, '#turn'),
    key: required(root, '.mechanism-key'),
    undoButton: required(root, '#undo'),
    assistButton: required(root, '#assist'),
    soundButton: required(root, '#sound'),
    guideToggle: required(root, '#guide-toggle'),
    guide: required(root, '#guide'),
    scene: required(root, '#scene'),
    par: required(root, '#par'),
    feedback: required(root, '#feedback'),
    winOverlay: required(root, '#win-overlay'),
    winTitle: required(root, '#win-title'),
    winRoutes: required(root, '#win-routes'),
    restartButton: required(root, '#win-restart'),
    finalTurns: required(root, '#final-turns'),
    hintText: required(root, '#hint-text'),
    hintButton: required(root, '#hint'),
    deadlock: required(root, '#deadlock'),
    deadlockText: required(root, '#deadlock-text'),
    rewindButton: required(root, '#rewind'),
  };
}

function createActor(kind: 'player' | 'ghost', both: boolean): HTMLElement {
  const actor = document.createElement('div');
  actor.className = `actor ${kind}${both ? ' both' : ''}`;
  actor.textContent = kind === 'player' ? '我' : '影';
  return actor;
}

/** A fragile tile the echo is about to step on in the very next move; it closes in that step. */
function isAboutToCollapse(state: GameState, level: LevelDefinition, point: Point): boolean {
  return isFragileTile(level, point) && pointsEqual(point, getNextGhost(state, level));
}

function createTile(
  cell: string,
  point: Point,
  state: GameState,
  level: LevelDefinition,
  status: ReturnType<typeof getMechanismState>,
): HTMLElement {
  const player = getPlayer(state);
  const ghost = getGhost(state, level);
  const preview = getNextGhost(state, level);
  const { pads, gates, door } = getMechanisms(level);
  const pad = pads.get(cell);
  const gate = gates.get(cell) ?? (cell === door?.tile ? door : undefined);
  const tile = document.createElement('div');
  const classes = ['tile'];

  if (cell === '#') classes.push('wall');
  if (level.mechanics.mirror && point.x === (level.width - 1) / 2) classes.push('mirror-axis');
  if (level.mechanics.rotate) {
    const axis = (level.width - 1) / 2;
    const mid = (level.height - 1) / 2;
    if (point.x === axis) classes.push('dial-axis');
    if (point.x === axis && point.y === mid) tile.textContent = '↷';
    if (point.x === mid && point.y === 0) tile.textContent = '▲';
    if (point.x === level.width - 1 && point.y === mid) tile.textContent = '▶';
  }
  if (isPulseTile(cell)) {
    const open = nextBeat(state) === Number(cell);
    classes.push('pulse-tile', open ? 'open' : 'closed');
    tile.setAttribute('aria-label', `${cell} 号闸，${open ? '可进' : '关闭'}`);
    tile.innerHTML = `<b class="pulse-mark">${cell}</b>`;
  }
  if (cell === '*') classes.push('fragile');
  if (isCollapsed(state, level, point)) classes.push('collapsed');
  else if (isAboutToCollapse(state, level, point)) classes.push('closing');
  if (pad || gate) {
    classes.push(pad ? 'switch' : 'gate');
    tile.style.setProperty('--ink', (pad ?? gate)!.color);
    tile.innerHTML = mechanismMark(level, cell);
    if (status.lit.has(cell)) tile.firstElementChild?.classList.add('lit');
    if (status.pressed.has(cell)) classes.push('pressed');
    if (status.ready.has(cell) || (cell === door?.tile && status.unlocked)) classes.push('ready');
  }
  if (cell === level.mechanics.exit.tile) classes.push('exit');
  tile.className = classes.join(' ');
  tile.dataset.symbol = cell;
  tile.setAttribute('role', 'gridcell');

  if (cell === level.mechanics.exit.tile) {
    const symbol = document.createElement('span');
    symbol.className = 'symbol';
    symbol.textContent = '✦';
    tile.append(symbol);
  }

  if (preview && pointsEqual(preview, point) && !pointsEqual(ghost, point)) {
    const ring = document.createElement('div');
    ring.className = 'preview';
    ring.title = '下回合影子会到这里';
    tile.append(ring);
  }

  const both = pointsEqual(player, point) && pointsEqual(ghost, point);
  if (pointsEqual(ghost, point)) tile.append(createActor('ghost', both));
  if (pointsEqual(player, point)) tile.append(createActor('player', both));

  return tile;
}

function arrow(from: Point, to: Point): string {
  if (from.x !== to.x) return to.x > from.x ? '→' : '←';
  return to.y > from.y ? '↓' : '↑';
}

export function renderGame(
  elements: GameElements,
  state: GameState,
  level: LevelDefinition,
  options: RenderOptions,
): void {
  const turn = getTurn(state);
  const status = getMechanismState(level, state, options.assist);

  elements.turn.textContent = String(turn);
  if (level.mechanics.rotate) {
    const prev = state.path[turn - 1];
    const now = getPlayer(state);
    required(elements.key, '[data-heading="player"]').textContent = prev ? arrow(prev, now) : '↑';
    required(elements.key, '[data-heading="echo"]').textContent = prev
      ? arrow(echoPosition(prev, level), echoPosition(now, level)) : '→';
  }
  if (level.mechanics.pulse) {
    const beat = nextBeat(state);
    elements.key.querySelectorAll<HTMLElement>('[data-beat]').forEach((item) => {
      item.classList.toggle('active', Number(item.dataset.beat) === beat);
    });
    required(elements.key, '.beat-state').textContent = beat === 3 ? '全闭' : `${beat} 号开`;
  }
  const door = level.mechanics.persistentDoor;
  for (const root of [elements.key, elements.scene]) {
    root.querySelectorAll<HTMLElement>('[data-pad]').forEach((mark) => {
      const pressed = status.pressed.has(mark.dataset.pad!);
      mark.classList.toggle('pressed', pressed);
      const lit = status.lit.has(mark.dataset.pad!);
      mark.classList.toggle('lit', lit);
      const label = mark.classList.contains('star-pad') ? (lit ? '已点亮' : '未点亮') : (pressed ? '已到位' : '未到位');
      mark.setAttribute('aria-label', `${mark.textContent?.trim()} ${label}`);
    });
    root.querySelectorAll<HTMLElement>('[data-gate]').forEach((mark) => {
      const tile = mark.dataset.gate!;
      mark.classList.toggle('ready', status.ready.has(tile));
      mark.classList.toggle('unlocked', tile === door?.tile && status.unlocked);
    });
  }
  elements.key.querySelectorAll<HTMLElement>('[data-pair]').forEach((pair) => {
    const ready = status.ready.has(pair.dataset.pair!);
    pair.classList.toggle('ready', ready);
    pair.title = ready ? '下一步对齐' : '';
  });
  if (door) {
    const duo = required<HTMLElement>(elements.key, '.duo');
    duo.classList.toggle('unlocked', status.unlocked);
    const label = required<HTMLElement>(duo, '.door-state');
    const text = status.unlocked ? '已开' : door.secondPlayerSwitch ? `${status.lit.size}/2` : '未开';
    if (label.textContent !== text) label.textContent = text;
  }
  elements.undoButton.disabled = turn === 0 || state.won;
  elements.assistButton.textContent = options.assist ? '辅助显示：开' : '辅助显示：关';
  elements.assistButton.setAttribute('aria-pressed', String(options.assist));

  if (options.board) {
    elements.board.style.gridTemplateColumns = `repeat(${level.width}, minmax(0, 1fr))`;
    elements.board.style.gridTemplateRows = `repeat(${level.height}, minmax(0, 1fr))`;
    elements.board.style.aspectRatio = `${level.width} / ${level.height}`;
    elements.board.style.setProperty('--ratio', String(level.width / level.height));
    elements.board.setAttribute('aria-label', `${level.width}列${level.height}行迷宫棋盘`);
    elements.board.replaceChildren();

    level.map.forEach((row, y) => {
      [...row].forEach((cell, x) => {
        elements.board.append(createTile(cell, { x, y }, state, level, status));
      });
    });
  }

  // The win card itself is timed by the session so the camera can reach the exit first.
  if (state.won) elements.finalTurns.textContent = String(turn);
}

export function showFeedback(
  elements: GameElements,
  message: string,
  success = false,
): void {
  elements.feedback.textContent = message;
  elements.feedback.className = `feedback${success ? ' success' : ''}`;
}

/** Warns that the level can no longer be won from here and offers the latest turn that still can. */
export function showDeadEnd(elements: GameElements, liveTurn: number | null): void {
  elements.deadlock.classList.toggle('show', liveTurn !== null);
  if (liveTurn === null) return;

  elements.deadlockText.textContent = '前方已无解，可以回溯。';
  elements.rewindButton.textContent = `↶ 回溯到第 ${liveTurn} 步`;
  elements.rewindButton.dataset.turn = String(liveTurn);
}

export function showHint(
  elements: GameElements,
  level: LevelDefinition,
  hintIndex: number,
): void {
  elements.hintText.textContent = level.hints[hintIndex];
  elements.hintText.classList.add('show');
  elements.hintButton.textContent =
    hintIndex === level.hints.length - 1 ? '已显示完整提示' : '💡 下一条提示';
}

export function resetHint(elements: GameElements): void {
  elements.hintText.textContent = '';
  elements.hintText.classList.remove('show');
  elements.hintButton.textContent = '💡 提示';
}
