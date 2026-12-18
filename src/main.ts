import './styles.css';
import { findLatestLiveTurn } from './core/deadlock';
import { createInitialState, reset, rewindTo, step, undo } from './core/engine';
import { getTurn } from './core/rules';
import type { Direction, GameState } from './core/types';
import { getLevel, levels } from './levels';
import type { LevelDefinition } from './levels/schema';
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

let removeGameControls: (() => void) | null = null;

function clearGameControls(): void {
  removeGameControls?.();
  removeGameControls = null;
}

function openMenu(): void {
  clearGameControls();
  showMainMenu(root, {
    onStart: () => startLevel(levels[0].id),
    onSelectLevel: openLevelSelect,
  });
}

function openLevelSelect(): void {
  clearGameControls();
  showLevelSelect(root, levels, {
    onBack: openMenu,
    onSelect: startLevel,
  });
}

function startLevel(levelId: string): void {
  const level = getLevel(levelId);
  if (!level) throw new Error(`未知关卡：${levelId}`);

  clearGameControls();
  showGameScreen(root, level, {
    onBackToMenu: openMenu,
    onBackToLevels: openLevelSelect,
  });
  mountLevel(level);
}

function mountLevel(level: LevelDefinition): void {
  const elements = collectGameElements(root);
  let state: GameState = createInitialState(level);
  let hintIndex = -1;
  // The player's own choice wins; otherwise each level decides how much help to show.
  let assist = loadAssistOverride() ?? level.assistByDefault;

  const redraw = (): void => {
    renderGame(elements, state, level, { assist, board: true });
    showDeadEnd(elements, findLatestLiveTurn(state, level));
  };

  const move = (direction: Direction): void => {
    const result = step(state, direction, level);
    state = result.state;
    redraw();
    const feedback = feedbackForEvent(result, state, level, { assist });
    showFeedback(elements, feedback.message, feedback.success);
  };

  const undoMove = (): void => {
    if (getTurn(state) === 0 || state.won) return;
    state = undo(state);
    redraw();
    showFeedback(elements, '已撤销一步。观察影子的下一步标记，重新规划当前行动。');
  };

  const rewindMove = (): void => {
    const turn = elements.rewindButton.dataset.turn;
    if (turn === undefined) return;
    state = rewindTo(state, Number(turn));
    redraw();
    showFeedback(elements, `已回溯到第 ${getTurn(state)} 步，影子也回到了当时的站位。`);
  };

  const resetLevel = (): void => {
    state = reset(level);
    hintIndex = -1;
    redraw();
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
    redraw();
    showFeedback(
      elements,
      assist
        ? '辅助显示已开启：门在下一次移动后可以穿过时会亮起。'
        : '辅助显示已关闭：需要自己判断门的开启时机。',
    );
  };

  redraw();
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
  elements.rewindButton.addEventListener('click', rewindMove);
}

openMenu();
