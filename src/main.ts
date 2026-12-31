import './styles.css';
import { Sound } from './audio/sound';
import { borrowLevels } from './borrow/levels';
import { mountBorrow } from './borrow/screen';
import { findLatestLiveTurn } from './core/deadlock';
import { createInitialState, reset, rewindTo, step, undo } from './core/engine';
import { bridgeAxis, getTurn } from './core/rules';
import { findShortestSolution } from './core/solver';
import type { Direction, GameState } from './core/types';
import { getLevel, levels } from './levels';
import { mountThread } from './thread/screen';
import { mountDrops } from './drops/screen';
import { marketLevels } from './market/levels';
import { mountMarket } from './market/screen';
import { orbitLevels } from './orbit/levels';
import { mountOrbit } from './orbit/screen';
import { theaterLevels } from './theater/levels';
import { mountTheater } from './theater/screen';
import type { LevelDefinition } from './levels/schema';
import type { SceneView } from './scene/SceneView';
import { bindGameControls, protectGameButtons } from './ui/controls';
import { feedbackForEvent, initialFeedback } from './ui/feedback';
import { completedRoute, routeBadges } from './ui/routes';
import {
  collectGameElements,
  renderGame,
  resetHint,
  showDeadEnd,
  showFeedback,
  showHint,
} from './ui/render';
import {
  loadAssistOverride,
  loadLettersEnabled,
  loadProgress,
  loadTrailEnabled,
  recordWin,
  saveAssistOverride,
  saveLettersEnabled,
  saveTrailEnabled,
} from './ui/settings';
import { showGameScreen, showLevelSelect, showMainMenu, showMiniGames } from './ui/screens';

function getAppRoot(): HTMLElement {
  const element = document.querySelector<HTMLElement>('#app');
  if (!element) throw new Error('找不到应用挂载节点。');
  return element;
}

const root = getAppRoot();
protectGameButtons(root);
const campaign = [...levels, ...theaterLevels, ...borrowLevels, ...marketLevels];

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
const sound = new Sound();

// Browsers only allow sound after the player has pressed or clicked something.
window.addEventListener('pointerdown', () => sound.unlock());
window.addEventListener('keydown', () => sound.unlock(), { capture: true });
document.addEventListener('visibilitychange', () => sound.setHidden(document.hidden));

function openMenu(): void {
  leaveLevel();
  showMainMenu(root, levels, loadProgress(), {
    onStart: () => startLevel(levels[0].id),
    onStartTheater: () => startLevel(theaterLevels[0].id),
    onStartBorrow: () => startLevel(borrowLevels[0].id),
    onStartMarket: () => startLevel(marketLevels[0].id),
    onMiniGames: openMiniGames,
    onSelectLevel: () => openLevelSelect(),
  });
  void showMenuScene();
}

function openThread(): void {
  leaveLevel();
  removeGameControls = mountThread(root, sound, openMiniGames);
}

function openDrops(): void {
  leaveLevel();
  removeGameControls = mountDrops(root, sound, openMiniGames);
}

function openMiniGames(): void {
  leaveLevel();
  showMiniGames(root, { onBack: openMenu, onSelect: startLevel, onDrops: openDrops, onThread: openThread }, loadProgress());
}

function openLevelSelect(focusId?: string): void {
  leaveLevel();
  showLevelSelect(
    root,
    levels,
    { onBack: openMenu, onSelect: startLevel },
    loadProgress(),
    focusId,
  );
}

/** Pass the next level through so consecutive rooms can share a single music loop. */
function leaveLevel(nextLevel: number | 'orbit' | null = null): void {
  removeGameControls?.();
  removeGameControls = null;
  scene?.stopAttract();
  scene?.detach();
  session = null;
  sound.music.selectLevel(nextLevel);
}

function chapterActions(level: { id: string; number: number }) {
  const next = campaign.find(candidate => candidate.number === level.number + 1);
  return {
    menu: openMenu,
    levels: () => openLevelSelect(level.id),
    next: next && (() => startLevel(next.id)),
  };
}

function startLevel(levelId: string): void {
  const market = marketLevels.find(candidate => candidate.id === levelId);
  if (market) {
    leaveLevel(market.number);
    removeGameControls = mountMarket(root, market, sound, chapterActions(market));
    return;
  }
  const borrowed = borrowLevels.find(candidate => candidate.id === levelId);
  if (borrowed) {
    leaveLevel(borrowed.number);
    removeGameControls = mountBorrow(root, borrowed, sound, chapterActions(borrowed));
    return;
  }
  const stage = theaterLevels.find(candidate => candidate.id === levelId);
  if (stage) {
    leaveLevel(stage.number);
    removeGameControls = mountTheater(root, stage, sound, chapterActions(stage));
    return;
  }
  const orbit = orbitLevels.find(candidate => candidate.id === levelId);
  if (orbit) {
    leaveLevel('orbit');
    const next = orbitLevels.find(candidate => candidate.number === orbit.number + 1);
    removeGameControls = mountOrbit(root, orbit, sound, {
      menu: openMenu, levels: openMiniGames, next: next && (() => startLevel(next.id)),
    });
    return;
  }
  const level = getLevel(levelId);
  if (!level) throw new Error(`未知关卡：${levelId}`);

  leaveLevel(level.number);
  showGameScreen(root, level, {
    onBackToMenu: openMenu,
    onBackToLevels: () => openLevelSelect(),
  });
  const mounted = mountLevel(level);
  void enterScene(level, mounted);
}

/** The 3D module is loaded once, the first time any screen wants it. */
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

/** Behind the menus the first level quietly plays its own solution. */
async function showMenuScene(): Promise<void> {
  const view = await loadScene();
  const container = root.querySelector<HTMLElement>('#menu-scene');
  // The player may have moved on to another screen while the module was loading.
  if (!view || !container) return;

  view.startAttract(levels[0]);
  view.attach(container);
  root.querySelector('.app.menu')?.classList.add('has-scene');
}

async function enterScene(level: LevelDefinition, mounted: Session): Promise<void> {
  const view = await loadScene();
  if (!view) return;
  // The player may have left the level while the module was loading.
  if (session !== mounted) return;

  view.stopAttract();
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
  let showTrail = loadTrailEnabled();
  let showLetters = loadLettersEnabled();
  let view: SceneView | null = null;

  elements.par.textContent = par === null ? '–' : String(par);
  root.querySelector('#final-par')!.textContent = par === null ? '–' : String(par);
  const syncAudioButtons = (): void => {
    elements.soundButton.setAttribute('aria-pressed', String(!sound.isMuted));
    elements.musicButton.setAttribute('aria-pressed', String(!sound.music.isMuted));
  };

  const nextLevel = campaign.find((candidate) => candidate.number === level.number + 1);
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
    renderGame(elements, state, level, { assist, showTrail, showLetters, board: view === null });
    view?.sync(state, level, { assist, showTrail, showLetters, animate });
    showDeadEnd(elements, findLatestLiveTurn(state, level));
    syncWinCard();
  };

  const move = (direction: Direction): void => {
    const wasWon = state.won;
    const result = step(state, direction, level);
    if (result.event !== 'already-won') sound.play(result.moved ? 'step' : 'blocked');
    if (level.mechanics.rotatingBridges && bridgeAxis(state, level) !== bridgeAxis(result.state, level)) {
      sound.play('bridge');
    }
    state = result.state;
    redraw(true);
    view?.play(result, direction, level);
    const feedback = feedbackForEvent(result, state, level, { assist, showTrail });
    showFeedback(elements, feedback.message, feedback.success);

    switch (result.event) {
      case 'won':
        sound.play('win');
        if (!wasWon) {
          const route = completedRoute(level, state);
          const progress = recordWin(level.id, getTurn(state), route?.id);
          elements.winRoutes.innerHTML = routeBadges(level, progress, route?.id);
          if (route) {
            elements.winTitle.textContent = `✦ ${route.label} · 通关`;
            elements.restartButton.textContent = level.routes?.some(({ id }) => !progress.routeBests?.[id])
              ? '挑战另一条路线 ↺'
              : '再玩一次 ↺';
          }
        }
        break;
      case 'seal-lit':
      case 'door-unlocked':
        sound.play('unlock');
        break;
      case 'echo-gate-passed':
        sound.play('gate');
        break;
      case 'mirror-flipped':
      case 'ghost-appeared':
      case 'far-ghost-appeared':
        sound.play('echo');
        break;
    }

    if (result.collapsed) sound.play('collapse');
  };

  const undoMove = (): void => {
    if (getTurn(state) === 0 || state.won) return;
    state = undo(state);
    redraw(true);
    sound.play('undo');
    showFeedback(elements, '已撤销一步。');
  };

  const rewindMove = (): void => {
    const turn = elements.rewindButton.dataset.turn;
    if (turn === undefined) return;
    state = rewindTo(state, Number(turn));
    redraw(true);
    sound.play('undo');
    showFeedback(elements, `已回到第 ${getTurn(state)} 步。`);
  };

  const resetLevel = (): void => {
    state = reset(level);
    hintIndex = -1;
    redraw(false);
    resetHint(elements);
    sound.play('undo');
    showFeedback(elements, initialFeedback(level));
  };

  const revealHint = (): void => {
    hintIndex = Math.min(level.hints.length - 1, hintIndex + 1);
    showHint(elements, level, hintIndex);
    sound.play('tap');
  };

  const toggleAssist = (): void => {
    assist = !assist;
    saveAssistOverride(assist);
    redraw(false);
    sound.play('tap');
    showFeedback(
      elements,
      assist
        ? '下一步满足条件的门会亮起。'
        : '已关闭门的预告，开关配对仍可见。',
    );
  };

  const toggleSound = (): void => {
    sound.setMuted(!sound.isMuted);
    syncAudioButtons();
    sound.play('tap');
  };

  const toggleMusic = (): void => {
    sound.music.setMuted(!sound.music.isMuted);
    syncAudioButtons();
    sound.play('tap');
  };

  const toggleTrail = (): void => {
    showTrail = !showTrail;
    saveTrailEnabled(showTrail);
    redraw(false);
    sound.play('tap');
    showFeedback(elements, showTrail ? '虚线是过去的脚印，1 是下一步。' : '影子轨迹已隐藏。');
  };

  const toggleLetters = (): void => {
    showLetters = !showLetters;
    saveLettersEnabled(showLetters);
    redraw(false);
    sound.play('tap');
    showFeedback(elements, showLetters ? '已显示棋盘字母。' : '同色开关对应同色门。顶部图例保留字母。');
  };

  const toggleGuide = (): void => {
    const open = !elements.guide.classList.contains('open');
    elements.guide.classList.toggle('open', open);
    elements.guideToggle.setAttribute('aria-expanded', String(open));
    sound.play('tap');
  };

  syncAudioButtons();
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
        '不能原地等待。移动一格才算一步。',
      ),
    onWinRestart: resetLevel,
  });
  elements.assistButton.addEventListener('click', toggleAssist);
  elements.trailButton.addEventListener('click', toggleTrail);
  elements.lettersButton.addEventListener('click', toggleLetters);
  elements.soundButton.addEventListener('click', toggleSound);
  elements.musicButton.addEventListener('click', toggleMusic);
  elements.guideToggle.addEventListener('click', toggleGuide);
  elements.rewindButton.addEventListener('click', rewindMove);
  nextButton?.addEventListener('click', () => {
    if (nextLevel) startLevel(nextLevel.id);
  });

  const mounted: Session = {
    level,
    useScene(sceneView) {
      view = sceneView;
      // Drop the temporary flat grid, including any trails drawn while WebGL loaded.
      elements.board.replaceChildren();
      redraw(false);
    },
  };
  session = mounted;
  return mounted;
}

// Allow direct playtests of a chapter without changing the default start screen.
const params = new URLSearchParams(location.search);
const mini = params.get('mini');
const requested = params.get('level');
// Preserve shared links to the old cable-car demo with their original revision.
const oldRail = requested === '14' && params.get('rev') === '4014696';
const entrance = mini === null
  ? campaign.find(level => String(level.number) === (oldRail ? '13' : requested))
  : orbitLevels.find((_, index) => String(index + 1) === mini);
if (entrance) startLevel(entrance.id);
else if (mini === 'thread') openThread();
else if (mini === 'drops') openDrops();
else if (mini !== null) openMiniGames();
else openMenu();
