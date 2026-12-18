import './styles.css';
import { findLatestLiveTurn } from './core/deadlock';
import { createInitialState, reset, rewindTo, step, undo } from './core/engine';
import { getTurn } from './core/rules';
import { findShortestSolution } from './core/solver';
import type { Direction, GameState } from './core/types';
import { getLevel, levels } from './levels';
import type { LevelDefinition } from './levels/schema';
import type { SceneView } from './scene/SceneView';
import { bindGameControls } from './ui/controls';
import { feedbackForEvent, initialFeedback } from './ui/feedback';
import {
  collectGameElements,
  renderGame,
  resetHint,
  showDeadEnd,
  showFeedback,
  showHint,
} from './ui/render';
import { loadAssistOverride, saveAssistOverride } from './ui/settings';
import { showGameScreen, showLevelSelect, showMainMenu } from './ui/screens';

function getAppRoot(): HTMLElement {
  const element = document.querySelector<HTMLElement>('#app');
  if (!element) throw new Error('找不到应用挂载节点。');
  return element;
}

const root = getAppRoot();

/** How long the exit is shown on its own before the win card appears. */
const WIN_CARD_DELAY_MS = 1600;

/** One mounted level: its state, its interface and (once ready) the scene drawing it. */
interface Session {
  readonly level: LevelDefinition;
  useScene(view: SceneView): void;
}

let session: Session | null = null;
let scene: SceneView | null = null;
let sceneRequested = false;
let removeGameControls: (() => void) | null = null;

function openMenu(): void {
  leaveLevel();
  showMainMenu(root, {
    onStart: () => startLevel(levels[0].id),
    onSelectLevel: openLevelSelect,
  });
}

function openLevelSelect(): void {
  leaveLevel();
  showLevelSelect(root, levels, {
    onBack: openMenu,
    onSelect: startLevel,
  });
}

/** Stops drawing and forgets the current level before another screen replaces it. */
function leaveLevel(): void {
  removeGameControls?.();
  removeGameControls = null;
  scene?.detach();
  session = null;
}

function startLevel(levelId: string): void {
  const level = getLevel(levelId);
  if (!level) throw new Error(`未知关卡：${levelId}`);

  leaveLevel();
  showGameScreen(root, level, {
    onBackToMenu: openMenu,
    onBackToLevels: openLevelSelect,
  });
  const mounted = mountLevel(level);
  void enterScene(level, mounted);
}

/** The 3D module is loaded on first use so the menus stay instant. */
async function loadScene(): Promise<SceneView | null> {
  if (!sceneRequested) {
    sceneRequested = true;
    try {
      scene = (await import('./scene/SceneView')).SceneView.create();
    } catch (error) {
      console.warn('3D 画面加载失败，改用平面棋盘。', error);
      scene = null;
    }
  }
  return scene;
}

async function enterScene(level: LevelDefinition, mounted: Session): Promise<void> {
  const view = await loadScene();
  if (!view) return;
  // The player may have left the level while the module was loading.
  if (session !== mounted) return;

  view.loadLevel(level);
  view.attach(collectGameElements(root).scene);
  root.querySelector('.app.game')?.classList.add('has-scene');
  mounted.useScene(view);
}

function mountLevel(level: LevelDefinition): Session {
  const elements = collectGameElements(root);
  const par = findShortestSolution(level)?.turns ?? null;
  let state: GameState = createInitialState(level);
  let hintIndex = -1;
  // The player's own choice wins; otherwise each level decides how much help to show.
  let assist = loadAssistOverride() ?? level.assistByDefault;
  let view: SceneView | null = null;

  elements.par.textContent = par === null ? '–' : String(par);
  root.querySelector('#final-par')!.textContent = par === null ? '–' : String(par);

  const nextLevel = levels.find((candidate) => candidate.number === level.number + 1);
  const nextButton = root.querySelector<HTMLButtonElement>('#win-next');
  if (nextButton) nextButton.hidden = !nextLevel;

  // The win card waits until the camera has drifted to the exit.
  let winTimer: number | null = null;
  const syncWinCard = (): void => {
    if (state.won) {
      if (winTimer === null && !elements.winOverlay.classList.contains('show')) {
        winTimer = window.setTimeout(() => {
          winTimer = null;
          elements.winOverlay.classList.add('show');
        }, WIN_CARD_DELAY_MS);
      }
      return;
    }
    if (winTimer !== null) window.clearTimeout(winTimer);
    winTimer = null;
    elements.winOverlay.classList.remove('show');
  };

  const redraw = (animate: boolean): void => {
    renderGame(elements, state, level, { assist, board: view === null });
    view?.sync(state, level, { assist, animate });
    showDeadEnd(elements, findLatestLiveTurn(state, level));
    syncWinCard();
  };

  const move = (direction: Direction): void => {
    const result = step(state, direction, level);
    state = result.state;
    redraw(true);
    view?.play(result, direction, level);
    const feedback = feedbackForEvent(result, state, level, { assist });
    showFeedback(elements, feedback.message, feedback.success);
  };

  const undoMove = (): void => {
    if (getTurn(state) === 0 || state.won) return;
    state = undo(state);
    redraw(true);
    showFeedback(elements, '已撤销一步。留意地面上的标记圈，那是影子下一步的位置。');
  };

  const rewindMove = (): void => {
    const turn = elements.rewindButton.dataset.turn;
    if (turn === undefined) return;
    state = rewindTo(state, Number(turn));
    redraw(true);
    showFeedback(elements, `已回溯到第 ${getTurn(state)} 步，影子也回到了当时的站位。`);
  };

  const resetLevel = (): void => {
    state = reset(level);
    hintIndex = -1;
    redraw(false);
    resetHint(elements);
    showFeedback(elements, initialFeedback(level));
  };

  const revealHint = (): void => {
    hintIndex = Math.min(level.hints.length - 1, hintIndex + 1);
    showHint(elements, level, hintIndex);
  };

  const toggleAssist = (): void => {
    assist = !assist;
    saveAssistOverride(assist);
    redraw(false);
    showFeedback(
      elements,
      assist
        ? '辅助显示已开启：门在下一次移动后可以穿过时会亮起。'
        : '辅助显示已关闭：需要自己判断门的开启时机。',
    );
  };

  const toggleGuide = (): void => {
    const open = !elements.guide.classList.contains('open');
    elements.guide.classList.toggle('open', open);
    elements.guideToggle.setAttribute('aria-expanded', String(open));
  };

  redraw(false);
  showFeedback(elements, initialFeedback(level));
  removeGameControls = bindGameControls(root, {
    onMove: move,
    onUndo: undoMove,
    onReset: resetLevel,
    onHint: revealHint,
    onWait: () =>
      showFeedback(
        elements,
        '本关不能原地等待。时间只在移动时前进，请用空间路线调整影子到达开关的时机。',
      ),
    onWinRestart: resetLevel,
  });
  elements.assistButton.addEventListener('click', toggleAssist);
  elements.guideToggle.addEventListener('click', toggleGuide);
  elements.rewindButton.addEventListener('click', rewindMove);
  nextButton?.addEventListener('click', () => {
    if (nextLevel) startLevel(nextLevel.id);
  });

  const mounted: Session = {
    level,
    useScene(sceneView) {
      view = sceneView;
      redraw(false);
    },
  };
  session = mounted;
  return mounted;
}

openMenu();
