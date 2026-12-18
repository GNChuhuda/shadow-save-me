import type { LevelDefinition } from '../levels/schema';
import { getTheme } from '../scene/themes';
import type { LevelProgress } from './settings';

export interface MenuCallbacks {
  readonly onStart: () => void;
  readonly onSelectLevel: () => void;
}

export interface LevelSelectCallbacks {
  readonly onBack: () => void;
  readonly onSelect: (levelId: string) => void;
}

export interface GameScreenCallbacks {
  readonly onBackToMenu: () => void;
  readonly onBackToLevels: () => void;
}

function levelNumber(level: LevelDefinition): string {
  return String(level.number).padStart(2, '0');
}

function renderHud(level: LevelDefinition): string {
  const instantGates = level.mechanics.instantGates
    .map(
      (gate) =>
        `<span class="pill" data-gate-status="${gate.tile}">⌛ ${gate.tile} 门等待 ${gate.ghostSwitch}</span>`,
    )
    .join('');
  const persistentDoor = level.mechanics.persistentDoor
    ? '<span class="pill" data-door-status>🔒 出口门未开启</span>'
    : '';

  return `
    <div class="hud-group">
      <span class="pill">关卡 <b>${levelNumber(level)}</b> · ${level.title}<small>${getTheme(level.theme).title}</small></span>
      <span class="pill">步数 <b id="turn">0</b><span class="par"> · 最短 <b id="par">–</b></span></span>
      ${instantGates}
      ${persistentDoor}
    </div>
    <div class="hud-actions">
      <button class="chip" id="assist" aria-pressed="false">辅助显示：关</button>
      <button class="chip" id="sound" aria-pressed="false">声音：开</button>
      <button class="chip" id="guide-toggle" aria-expanded="false" aria-controls="guide">玩法</button>
      <button class="chip" id="game-levels">关卡选择</button>
      <button class="chip" id="game-menu">主菜单</button>
    </div>
  `;
}

function renderGuide(level: LevelDefinition): string {
  const steps = level.guide.steps
    .map(
      (step, index) =>
        `<div class="step"><span class="num">${index + 1}</span><span>${step}</span></div>`,
    )
    .join('');
  const legend = level.guide.legend
    .map(
      (item) =>
        `<div><i class="dot ${item.kind}"></i>${item.label}</div>`,
    )
    .join('');

  return `
    <h2>第${level.number}关：${level.title}</h2>
    ${steps}
    <div class="legend">${legend}</div>
    <div class="keyboard">
      <h3>${level.guide.detailTitle}</h3>
      <p>${level.guide.detail}</p>
    </div>
    <p class="small side-goal">${level.guide.goal}</p>
  `;
}

/** The 3D scene showing behind a menu, plus the shade that keeps the text readable. */
const MENU_BACKDROP = `
  <div class="scene backdrop" id="menu-scene"></div>
  <div class="backdrop-shade" aria-hidden="true"></div>
`;

export function showMainMenu(root: HTMLElement, callbacks: MenuCallbacks): void {
  root.innerHTML = `
    <main class="app screen-shell menu">
      ${MENU_BACKDROP}
      <div class="topline">
        <span class="eyebrow">ECHO / TIME PUZZLE</span>
        <span class="version">第一章 · 时间回声</span>
      </div>
      <section class="panel menu-card" aria-labelledby="game-title">
        <p class="menu-kicker">单人行动 · 多时间线协作</p>
        <h1 id="game-title">三步后的<span>我</span></h1>
        <p class="menu-lead">你只能控制现在的自己。三步前的影子，会沿着你曾经走过的路准时出现。</p>
        <div class="menu-actions">
          <button class="primary menu-primary" id="start-game">开始游戏</button>
          <button id="select-level">关卡选择</button>
        </div>
        <p class="small menu-note">回合制空间解谜 · 每一步都可以慢慢思考</p>
      </section>
    </main>
  `;

  root.querySelector('#start-game')?.addEventListener('click', callbacks.onStart);
  root.querySelector('#select-level')?.addEventListener('click', callbacks.onSelectLevel);
}

function renderProgress(progress: LevelProgress | undefined): string {
  if (!progress?.completed) {
    return '<span class="level-badge">未通关</span>';
  }
  const turns = progress.bestTurns === null ? '' : ` · 最少 ${progress.bestTurns} 步`;
  return `<span class="level-badge done">✓ 已通关${turns}</span>`;
}

export function showLevelSelect(
  root: HTMLElement,
  levels: readonly LevelDefinition[],
  callbacks: LevelSelectCallbacks,
  progress: Readonly<Record<string, LevelProgress>>,
): void {
  root.innerHTML = `
    <main class="app screen-shell menu">
      ${MENU_BACKDROP}
      <div class="topline">
        <span class="eyebrow">LEVEL SELECT</span>
        <button class="quiet-button" id="back-menu">← 主菜单</button>
      </div>
      <section class="panel select-panel" aria-labelledby="select-title">
        <h1 id="select-title">选择<span>关卡</span></h1>
        <p class="desc">共 ${levels.length} 个经过自动化验证的时间分身谜题。</p>
        <div class="level-list">
          ${levels
            .map(
              (level) => `
                <button class="level-card" data-level-id="${level.id}">
                  <span class="level-number">${levelNumber(level)}</span>
                  <span class="level-copy">
                    <strong>${level.title}<small class="level-theme">${getTheme(level.theme).title}</small></strong>
                    <small>${level.tagline}</small>
                    ${renderProgress(progress[level.id])}
                  </span>
                  <span class="level-arrow">→</span>
                </button>
              `,
            )
            .join('')}
        </div>
      </section>
    </main>
  `;

  root.querySelector('#back-menu')?.addEventListener('click', callbacks.onBack);
  root.querySelectorAll<HTMLElement>('[data-level-id]').forEach((button) => {
    button.addEventListener('click', () => {
      const levelId = button.dataset.levelId;
      if (levelId) callbacks.onSelect(levelId);
    });
  });
}

/**
 * The game screen: a full-window scene with the interface floating on top of it.
 * `#board` is only drawn when the 3D scene is unavailable.
 */
export function showGameScreen(
  root: HTMLElement,
  level: LevelDefinition,
  callbacks: GameScreenCallbacks,
): void {
  const theme = getTheme(level.theme);
  root.innerHTML = `
    <main class="app game">
      <div class="scene" id="scene"></div>
      <div id="board" class="board" role="grid"></div>
      <div class="level-intro" aria-hidden="true">
        <small>第 ${level.number} 关</small>
        <strong>${level.title}</strong>
        <span>${theme.title}</span>
      </div>
      <header class="hud hud-top">
        ${renderHud(level)}
      </header>
      <aside class="guide" id="guide" aria-label="关卡说明">
        ${renderGuide(level)}
      </aside>
      <footer class="hud hud-bottom">
        <div class="deadlock" id="deadlock" role="alert">
          <span id="deadlock-text"></span>
          <button id="rewind"></button>
        </div>
        <p class="feedback" id="feedback" aria-live="polite"></p>
        <div class="control-row">
          <button id="undo" disabled>↶ 撤销</button>
          <button id="reset">⟲ 重开</button>
          <button id="hint">💡 提示</button>
        </div>
        <div class="hint" id="hint-text"></div>
      </footer>
      <div class="dpad" aria-label="触控方向键">
        <button class="up" data-dir="up" aria-label="上">↑</button>
        <button class="left" data-dir="left" aria-label="左">←</button>
        <button class="wait" disabled title="本关不可等待，必须利用空间绕路">禁等</button>
        <button class="right" data-dir="right" aria-label="右">→</button>
        <button class="down" data-dir="down" aria-label="下">↓</button>
      </div>
      <div id="win-overlay" class="win-overlay" aria-live="polite">
        <div class="win-card">
          <h2>✦ 时间同步成功</h2>
          <p>${level.victoryText}</p>
          <p class="win-stats">本关用了 <strong id="final-turns">0</strong> 步 · 最短 <span id="final-par">–</span> 步</p>
          <div class="win-actions">
            <button class="primary" id="win-next">下一关 →</button>
            <button class="primary" id="win-restart">再玩一次 ↺</button>
            <button id="win-levels">返回关卡选择</button>
          </div>
        </div>
      </div>
    </main>
  `;

  root.querySelector('#game-menu')?.addEventListener('click', callbacks.onBackToMenu);
  root.querySelector('#game-levels')?.addEventListener('click', callbacks.onBackToLevels);
  root.querySelector('#win-levels')?.addEventListener('click', callbacks.onBackToLevels);
}
