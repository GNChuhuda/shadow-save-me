import { isPulseTile } from '../core/rules';
import type { LevelDefinition } from '../levels/schema';
import { getTheme } from '../scene/themes';
import { getMechanisms, mechanismKey } from './mechanisms';
import { routeBadges } from './routes';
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
  return `
    <div class="hud-group">
      <span class="pill">关卡 <b>${levelNumber(level)}</b> · ${level.title}<small>${getTheme(level.theme).title}</small></span>
      <span class="pill">步数 <b id="turn">0</b><span class="par"> · 最短 <b id="par">–</b></span></span>
    </div>
    <div class="hud-actions">
      <button class="chip" id="trail" aria-label="影子轨迹" aria-pressed="false" title="显示影子走过的路线和接下来三步的落点">轨迹</button>
      <button class="chip" id="letters" aria-label="棋盘字母" aria-pressed="true" title="显示棋盘上门和开关的字母">字母</button>
      <button class="chip" id="assist" aria-label="门预告" aria-pressed="false" title="提示下一步可以穿过的门">门预告</button>
      <button class="chip" id="sound" aria-label="音效" aria-pressed="false" title="脚步和机关提示音">音效</button>
      <button class="chip" id="music" aria-label="背景音乐" aria-pressed="false" title="关卡背景音乐">音乐</button>
      <button class="chip" id="guide-toggle" aria-expanded="false" aria-controls="guide">玩法</button>
      <button class="chip" id="game-levels" aria-label="关卡选择">选关</button>
      <button class="chip" id="game-menu" aria-label="主菜单">菜单</button>
    </div>
    ${mechanismKey(level)}
  `;
}

function renderGuide(level: LevelDefinition): string {
  const steps = level.guide.steps
    .map(
      (step, index) =>
        `<div class="step"><span class="num">${index + 1}</span><span>${step}</span></div>`,
    )
    .join('');
  return `
    <h2>第${level.number}关：${level.title}</h2>
    <div class="role-key">${level.mechanics.dualEcho
      ? '<span>紫</span>三步前<span class="far">蓝</span>六步前'
      : '<span>影</span>影子'}<span>我</span>玩家</div>
    ${steps}
    <div class="keyboard">
      <h3>${level.guide.detailTitle}</h3>
      <p>${level.guide.detail}</p>
    </div>
    <p class="small side-goal">${level.guide.goal}</p>
  `;
}

/** A small plan of the actual corridors, even if WebGL is unavailable. */
function mapPreview(level: LevelDefinition): string {
  const { gates, pads, door } = getMechanisms(level);
  const cells: string[] = [];
  level.map.forEach((row, y) => [...row].forEach((cell, x) => {
    if (cell === '#') return;
    const color = gates.get(cell)?.color ?? pads.get(cell)?.color ??
      (cell === door?.tile ? door.color : undefined);
    const fill = color ?? (cell === '*' ? '#ffa872' : isPulseTile(cell) ? '#ffe89a' : 'currentColor');
    const at = `translate(${x * 10} ${y * 10})`;
    cells.push(`<rect transform="${at}" width="9" height="9" rx="1.4" fill="${fill}"
      opacity="${fill === 'currentColor' ? 0.39 : 1}"/>`);
    if (cell === 'M') cells.push(`<path transform="${at}" d="M4.5 -2 11 4.5 4.5 11 -2 4.5Z" fill="#78ddff" stroke="#fff1be"/>`);
    if (cell === 'S') cells.push(`<circle transform="${at}" cx="4.5" cy="4.5" r="5" fill="#ffc46b"/>`);
    if (cell === 'P') cells.push(`<circle transform="${at}" cx="4.5" cy="4.5" r="4" fill="#ffc46b" stroke="#fff2ce"/>`);
    if (cell === '+') cells.push(`<path transform="${at}" d="M2 0v9M7 0v9" stroke="#70f9da" stroke-width="2"/>`);
    if (cell === 'E') cells.push(`<path transform="${at}" d="M4.5 -3 7 2 12 4.5 7 7 4.5 12 2 7 -3 4.5 2 2Z" fill="white"/>`);
  }));
  if (level.mechanics.mirror) {
    cells.push(`<path d="M${level.width * 5 - .5} 0v${level.height * 10}" stroke="#9deaff" stroke-width="2"/>`);
  }
  if (level.mechanics.rotate) {
    const x = level.width * 5 - 0.5;
    const y = level.height * 5 - 0.5;
    cells.push(`<path d="M${x} 0v${level.height * 10}" stroke="#ecbd76" stroke-width="1"/>
      <circle cx="${x}" cy="${y}" r="9" fill="#322440" stroke="#ffdc8c"/>
      <text x="${x}" y="${y + 5}" font-size="15" font-weight="bold" fill="#ffdc8c" text-anchor="middle">↷</text>`);
  }
  return `<svg class="mini-map" viewBox="0 0 ${level.width * 10} ${level.height * 10}"
    aria-hidden="true">${cells.join('')}</svg>`;
}

const emblem = `<svg class="emblem" width="35" height="36" viewBox="0 0 36 36" fill="none" stroke-width="2" aria-hidden="true">
  <path d="m2 21 16 9 16-9M2 16l16 9 16-9" stroke="#9286ee"/>
  <path d="M18 2 34 11 18 20 2 11Z" stroke="#d8d1ff"/>
  <path d="m18 7 6 4-6 4-6-4Z" fill="#ffcf7b"/>
</svg>`;

function progressSummary(levels: readonly LevelDefinition[], progress: Readonly<Record<string, LevelProgress>>): string {
  const count = levels.filter(({ id }) => progress[id]?.completed).length;
  const dots = levels.map(({ id }) => `<i class="${progress[id]?.completed ? 'done' : ''}"></i>`);
  return `<span class="chapters">${dots.join('')} 已通关 ${count} / ${levels.length}</span>`;
}

export function showMainMenu(
  root: HTMLElement,
  levels: readonly LevelDefinition[],
  progress: Readonly<Record<string, LevelProgress>>,
  callbacks: MenuCallbacks,
): void {
  root.innerHTML = `
    <main class="app screen-shell menu home">
      <div class="topline">
        <span class="eyebrow">${emblem} 时间回声</span>
        ${progressSummary(levels, progress)}
      </div>
      <div class="stage" aria-hidden="true">
        <div class="orbit"></div>
        ${mapPreview(levels[0])}
        <div class="scene backdrop" id="menu-scene"></div>
      </div>
      <section class="menu-card" aria-labelledby="game-title">
        <p class="menu-kicker">THREE STEPS BEHIND ME</p>
        <h1 id="game-title">三步后的<span>我</span></h1>
        <p class="menu-lead">你先走，影子慢三步。<br>让过去的自己，为此刻的你开门。</p>
        <div class="menu-actions">
          <button class="primary menu-primary" id="start-game">
            <svg width="17" height="18" viewBox="0 0 17 18" fill="currentColor" aria-hidden="true"><path d="M3 1 16 9 3 17Z"/></svg>开始游戏
          </button>
          <button id="select-level">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M0 0h7v7H0zm9 0h7v7H9zM0 9h7v7H0zm9 0h7v7H9z"/></svg>关卡选择
          </button>
        </div>
      </section>
      <div class="menu-note"><kbd>W A S D</kbd> 或 <kbd>↑ ← ↓ →</kbd> 移动 <kbd>Z</kbd> 撤销</div>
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
    <main class="app screen-shell menu selection">
      <div class="topline">
        <button class="quiet-button" id="back-menu">← 主菜单</button>
        ${progressSummary(levels, progress)}
      </div>
      <section class="select-panel" aria-labelledby="select-title">
        <h1 id="select-title">${emblem} 选择关卡</h1>
        <p class="desc">第二关起，任一路线都能通关。每条路线单独记录最佳步数。</p>
        <div class="level-list">
          ${levels
            .map(
              (level) => `
                <button class="level-card" data-level-id="${level.id}" style="--accent:${getTheme(level.theme).inlayColor}">
                  <span class="level-heading">
                    <span class="level-number">${levelNumber(level)}</span>
                    <strong>${level.title}</strong>
                    <span class="level-arrow" aria-hidden="true">↗</span>
                  </span>
                  ${mapPreview(level)}
                  <span class="level-copy">
                    <span class="level-theme">${getTheme(level.theme).title}</span>
                    <small>${level.tagline}</small>
                  </span>
                  ${routeBadges(level, progress[level.id]) || renderProgress(progress[level.id])}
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
    <main class="app game${level.mechanics.dualEcho ? ' dual' : ''}" style="--accent:${theme.inlayColor}">
      <div class="playfield">
        <div class="scene" id="scene"></div>
        <div id="board" class="board" role="grid"></div>
      </div>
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
          <h2 id="win-title">✦ 时间同步成功</h2>
          <p>${level.victoryText}</p>
          <p class="win-stats">本次 <strong id="final-turns">0</strong> 步 · 全关最短 <span id="final-par">–</span> 步</p>
          <div id="win-routes"></div>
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
