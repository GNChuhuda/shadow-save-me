import {
  getGhost,
  getInstantGate,
  getNextGhost,
  getPlayer,
  getTurn,
  isCollapsed,
  isExitDoorOpen,
  isFragileTile,
  isInstantGateReady,
  pointsEqual,
} from '../core/rules';
import type { GameState, Point } from '../core/types';
import type { LevelDefinition } from '../levels/schema';

export interface GameElements {
  readonly board: HTMLElement;
  readonly turn: HTMLElement;
  readonly instantGateLabels: ReadonlyMap<string, HTMLElement>;
  readonly persistentDoorLabel: HTMLElement | null;
  readonly undoButton: HTMLButtonElement;
  readonly assistButton: HTMLButtonElement;
  readonly soundButton: HTMLButtonElement;
  readonly guideToggle: HTMLButtonElement;
  readonly guide: HTMLElement;
  readonly scene: HTMLElement;
  readonly par: HTMLElement;
  readonly feedback: HTMLElement;
  readonly winOverlay: HTMLElement;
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
  const instantGateLabels = new Map<string, HTMLElement>();
  root.querySelectorAll<HTMLElement>('[data-gate-status]').forEach((element) => {
    const tile = element.dataset.gateStatus;
    if (tile) instantGateLabels.set(tile, element);
  });

  return {
    board: required(root, '#board'),
    turn: required(root, '#turn'),
    instantGateLabels,
    persistentDoorLabel: root.querySelector('[data-door-status]'),
    undoButton: required(root, '#undo'),
    assistButton: required(root, '#assist'),
    soundButton: required(root, '#sound'),
    guideToggle: required(root, '#guide-toggle'),
    guide: required(root, '#guide'),
    scene: required(root, '#scene'),
    par: required(root, '#par'),
    feedback: required(root, '#feedback'),
    winOverlay: required(root, '#win-overlay'),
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
  assist: boolean,
): HTMLElement {
  const player = getPlayer(state);
  const ghost = getGhost(state, level);
  const preview = getNextGhost(state, level);
  const instantGate = getInstantGate(level, cell);
  const instantGateReady = Boolean(
    assist && instantGate && isInstantGateReady(state, level, instantGate.tile),
  );
  const doorOpen = isExitDoorOpen(state);
  const ghostSwitches = new Set(
    level.mechanics.instantGates.map((gate) => gate.ghostSwitch),
  );
  const persistentDoor = level.mechanics.persistentDoor;
  const tile = document.createElement('div');
  const classes = ['tile'];

  if (cell === '#') classes.push('wall');
  if (cell === '*') classes.push('fragile');
  if (isCollapsed(state, level, point)) classes.push('collapsed');
  else if (isAboutToCollapse(state, level, point)) classes.push('closing');
  if (ghostSwitches.has(cell)) {
    classes.push('switch-ghost', `switch-${cell.toLowerCase()}`);
  }
  if (cell === persistentDoor?.playerSwitch) {
    classes.push(`switch-${cell.toLowerCase()}`);
    if (cell === 'B') classes.push('switch-b');
  }
  if (instantGate) {
    classes.push('echo-gate', `gate-${cell.toLowerCase()}`);
    if (instantGateReady) classes.push('ready');
  }
  if (cell === persistentDoor?.tile) {
    classes.push('door');
    if (doorOpen) classes.push('opened');
  }
  if (cell === level.mechanics.exit.tile) classes.push('exit');
  tile.className = classes.join(' ');
  tile.dataset.symbol = cell;
  tile.setAttribute('role', 'gridcell');

  if (ghostSwitches.has(cell) || cell === persistentDoor?.playerSwitch) {
    const label = document.createElement('span');
    label.className = 'tile-label';
    label.textContent = cell;
    tile.append(label);
  }

  if (
    instantGate ||
    cell === persistentDoor?.tile ||
    cell === level.mechanics.exit.tile
  ) {
    const symbol = document.createElement('span');
    symbol.className = 'symbol';
    symbol.textContent = instantGate
      ? instantGateReady
        ? '◈'
        : assist
          ? '⌛'
          : '◇'
      : cell === persistentDoor?.tile
        ? doorOpen
          ? '◈'
          : '▥'
        : '✦';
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

export function renderGame(
  elements: GameElements,
  state: GameState,
  level: LevelDefinition,
  options: RenderOptions,
): void {
  const turn = getTurn(state);
  const doorOpen = isExitDoorOpen(state);

  elements.turn.textContent = String(turn);
  level.mechanics.instantGates.forEach((gate) => {
    const label = elements.instantGateLabels.get(gate.tile);
    if (!label) return;
    label.hidden = !options.assist;
    const ready = Boolean(options.assist) && isInstantGateReady(state, level, gate.tile);
    label.textContent =
      level.mechanics.instantGates.length === 1
        ? ready
          ? '✦ 下一步可穿过回声门'
          : '⌛ 回声门等待影子'
        : ready
          ? `✦ ${gate.tile} 门下一步就绪`
          : `⌛ ${gate.tile} 门等待 ${gate.ghostSwitch}`;
    label.className = `pill${ready ? ' open' : ''}`;
  });
  if (elements.persistentDoorLabel) {
    elements.persistentDoorLabel.textContent = doorOpen
      ? '✓ 出口门已解锁'
      : '🔒 出口门未开启';
    elements.persistentDoorLabel.className = `pill${doorOpen ? ' open' : ''}`;
  }
  elements.undoButton.disabled = turn === 0 || state.won;
  elements.assistButton.textContent = options.assist ? '辅助显示：开' : '辅助显示：关';
  elements.assistButton.setAttribute('aria-pressed', String(options.assist));

  if (options.board) {
    elements.board.style.gridTemplateColumns = `repeat(${level.width}, minmax(0, 1fr))`;
    elements.board.style.aspectRatio = `${level.width} / ${level.height}`;
    elements.board.setAttribute('aria-label', `${level.width}列${level.height}行迷宫棋盘`);
    elements.board.replaceChildren();

    level.map.forEach((row, y) => {
      [...row].forEach((cell, x) => {
        elements.board.append(createTile(cell, { x, y }, state, level, options.assist));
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

  elements.deadlockText.textContent =
    '⌛ 时间线已断裂：从这里继续下去已无法通关，但还来得及回头。';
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
