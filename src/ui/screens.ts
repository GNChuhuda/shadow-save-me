import { isPulseTile } from '../core/rules';
import { borrowLevels, type BorrowLevel } from '../borrow/levels';
import type { LevelDefinition } from '../levels/schema';
import { marketLevels, type MarketLevel } from '../market/levels';
import { orbitLevels } from '../orbit/levels';
import { getTheme } from '../scene/themes';
import { theaterLevels, type TheaterLevel } from '../theater/levels';
import { concertArtwork } from './concertArtwork';
import { borrowArtwork, borrowEmblem } from './borrowArtwork';
import { dropsArtwork } from './dropsArtwork';
import { threadArtwork } from './threadArtwork';
import { marketArtwork, marketEmblem } from './marketArtwork';
import { getMechanisms, mechanismKey } from './mechanisms';
import { routeBadges } from './routes';
import { loadDropsBest, loadThreadBest, type LevelProgress } from './settings';

export interface MenuCallbacks {
  readonly onStart: () => void;
  readonly onStartTheater: () => void;
  readonly onStartBorrow: () => void;
  readonly onStartMarket: () => void;
  readonly onMiniGames: () => void;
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

const starEmblem = `<svg width="30" height="30" viewBox="-16 -16 32 32" fill="none" aria-hidden="true">
  <circle r="11" stroke="currentColor" stroke-opacity=".65"/>
  <ellipse rx="16" ry="6" transform="rotate(-32)" stroke="currentColor"/>
  <path d="M0 -7 1.8 -1.8 7 0 1.8 1.8 0 7 -1.8 1.8 -7 0 -1.8 -1.8Z" fill="#ffde93"/>
  <circle cx="-8" cy="8" r="2.1" fill="#74f5e1"/>
  <circle cx="5" cy="-10" r="1.8" fill="#c09bff"/>
</svg>`;

const theaterEmblem = `<svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
  <circle cx="18" cy="18" r="14" stroke="currentColor" stroke-width="1.6" opacity=".65"/>
  <path d="M18 1v6m0 22v6M1 18h6m22 0h6" stroke="currentColor" stroke-width="1.8"/>
  <path d="M14 10.5 25 18 14 25.5Z" fill="currentColor"/>
</svg>`;

const mazeEmblem = `<svg width="34" height="34" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
  <path d="M13 4H4v28h28V4H18v6H10v10m0 6h10v-6m0-10h6v16m-6-10h-5v5"/>
  <circle cx="4" cy="4" r="2.3" fill="currentColor"/>
</svg>`;

const theaterThemes: Record<NonNullable<TheaterLevel['motion']>, string> = {
  lift: '双影接力',
  rail: '缆车换乘',
  pass: '隔层传球',
  storm: '落地引雷',
  concert: '进阶演出',
};

/** Each miniature shows the explorer, the shadow and the central action. */
function theaterPreview(level: TheaterLevel): string {
  const traveler = `<path d="M-6 -14q0-5 3-6h6q3 2 3 6l3 1v2H5q0 5-4 5l3 5-3 1-2-4-2 4-3-1 2-6q-2-1-2-4h-3v-2Z"/>
    <path d="M-3 -9q-5-3-12 0l-4-2q3 8 14 5Z"/><circle cx="3" cy="-10" r="1" fill="#131d36"/>`;
  const start = '<svg class="mini-theater" viewBox="0 0 210 118" fill="none" aria-hidden="true">';
  const exit = 'M0 -12 3 -3 11 0 3 3 0 12 -3 3 -11 0 -3 -3Z';
  if (level.motion === 'concert' && concertArtwork[level.number]) {
    return `${start}${concertArtwork[level.number].draw(traveler)}</svg>`;
  }
  if (level.motion === 'pass') {
    return `${start}
      <defs>
        <radialGradient id="mail-sunset">
          <stop stop-color="#ffda8b" stop-opacity=".85"/>
          <stop offset="1" stop-color="#ff7471" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="125" cy="53" rx="85" ry="64" fill="url(#mail-sunset)"/>
      <circle cx="125" cy="53" r="18" fill="#ffdf9d"/>
      <path d="M32 96L65 66 80 81 109 54 135 72 150 58 173 83 202 60V104H32Z" fill="#432650" opacity=".58"/>
      <g transform="translate(111 18) rotate(-13)">
        <path d="M-39 -3H-18M-32 3H-20" stroke="currentColor" stroke-width="2"/>
        <path d="M-13 -9H13V9H-13Z" fill="#fff3ca"/>
        <path d="M-13 -8L0 2 13 -8" stroke="#cb6757" stroke-width="2"/>
      </g>
      <path d="M0 38H26V46H0ZM53 38H163V46H53ZM190 38H210V46H190ZM0 103H210V118H0Z" fill="#21162f"/>
      <path d="M0 38H26M53 38H163M190 38H210M0 103H210" stroke="currentColor" stroke-width="3"/>
      <path d="M95 103V85H114V103M95 86L114 102M95 102L114 86" fill="#814559" stroke="#ffcf95" stroke-width="2"/>
      <path d="M171 86Q191 61 175 30" stroke="#ffe8b9" stroke-width="2" stroke-dasharray="3 4"/>
      <path d="M172 39L174 28 185 33" stroke="#ffe8b9" stroke-width="2"/>
      <g transform="translate(64 36) scale(-1 1)" fill="#99edff">${traveler}</g>
      <g transform="translate(59 101) scale(-1 1)" fill="#fffbea">${traveler}</g>
      <path d="M54 27Q26 22 35 61" stroke="#ffce59" stroke-width="3"/>
      <path d="M35 61Q38 77 49 87" stroke="#fff1b2" stroke-width="2" stroke-dasharray="3 4"/>
      <circle cx="35" cy="61" r="16" fill="#ffbb3d" opacity=".23"/>
      <circle cx="35" cy="61" r="8" fill="#ffcc49" stroke="#fff9c8" stroke-width="2.5" class="mini-ray"/>
      <circle cx="33" cy="59" r="3" fill="#fffef3"/>
      <path transform="translate(13 86)" d="${exit}" fill="#fff6cc"/>
    </svg>`;
  }
  if (level.motion === 'storm') {
    return `${start}
      <g fill="currentColor">
        <path d="M112 101V26L134 1 156 26V101Z" opacity=".15"/>
        <circle cx="134" cy="39" r="16" fill="#273461" stroke="currentColor" stroke-width="2"/>
        <path d="M134 27V39L142 44" stroke="#ffdf91" stroke-width="3"/>
        <path d="M0 22Q7 8 22 14Q39 -10 69 9Q95 -2 109 18L74 28 37 21Z" opacity=".35"/>
      </g>
      <path d="M17 29L9 42M55 23L49 34M109 28L101 41M25 73L17 86M141 70L135 80M179 5L171 18" stroke="currentColor" stroke-width="1.5" opacity=".5"/>
      <path d="M0 62H49V70H0ZM109 62H175V29H210V70H109ZM0 106H210V118H0Z" fill="#10152e"/>
      <path d="M0 62H49M109 62H175V29H210M0 106H210" stroke="currentColor" stroke-width="3"/>
      <g fill="#96f5ff" stroke="#e1ffff">
        <path d="M50 62H64L56 72ZM62 75L77 70 74 86ZM80 88L92 78 92 90ZM92 62H109L98 73Z"/>
      </g>
      <path d="M89 6L65 37H80L70 63 98 28H83Z" fill="#f5ffff" stroke="#83dfff" stroke-width="2" style="filter:drop-shadow(0 0 5px #58caff)"/>
      <path d="M82 43L100 46 104 55M72 31L60 36 49 29" stroke="#d0ffff" stroke-width="2"/>
      <g transform="translate(34 60)" fill="#99edff">${traveler}</g>
      <g transform="translate(125 104)" fill="#fffbea">${traveler}</g>
      <path transform="translate(191 87)" d="${exit}" fill="#fff6cc"/>
    </svg>`;
  }
  if (level.motion === 'rail') {
    const car = `<rect x="-15" y="0" width="30" height="12" rx="4" fill="#131830" stroke="currentColor" stroke-width="2"/>
      <path d="M-10 6H10" stroke="#ffe9b0" stroke-width="4" stroke-dasharray="4 4"/>`;
    return `${start}
      <path d="M6 71L38 32L55 56L80 30L115 69L148 39L210 76V118H6Z" fill="currentColor" opacity=".15"/>
      <path d="M0 86H31V103H183V34H210V118H0Z" fill="#121b35"/>
      <path d="M0 86H31V103H183V34H210" stroke="currentColor" stroke-width="3"/>
      <path d="M35 73H103M107 52H174" stroke="currentColor" stroke-width="1.5" opacity=".75"/>
      <path d="M42 65H59L54 60M163 44H146L151 39" stroke="currentColor" stroke-width="2"/>
      <g transform="translate(83 69)" color="#84e8ff">${car}</g>
      <g transform="translate(124 48)" color="#edb2ff">${car}</g>
      <path d="M83 63Q102 15 124 44" stroke="#fffbea" stroke-dasharray="3 4" stroke-width="1.7"/>
      <g transform="translate(101 33) rotate(8)" fill="#fffbea">${traveler}</g>
      <g transform="translate(136 101) scale(-1 1)" fill="#99edff">${traveler}</g>
      <path d="M103 93H123M109 88L103 93L109 98" stroke="#86e3ff" stroke-width="2"/>
      <path transform="translate(195 15)" d="${exit}" fill="#fff6cc"/>
    </svg>`;
  }
  const lift = level.motion === 'lift';
  return `${start}
    <g fill="currentColor">
      <circle cx="126" cy="48" r="39" opacity=".13"/>
      <circle cx="126" cy="48" r="32" opacity=".16"/>
      <circle cx="126" cy="48" r="24" opacity=".65"/>
      <path d="M8 100 48 39 76 69 101 54 126 80 167 36 205 75V118H8Z" opacity=".17"/>
      <path d="M0 100 36 68 68 84 101 68 128 97 179 53 210 90V118H0Z" opacity=".23"/>
    </g>
    ${lift ? `
      <path d="M0 106H59V42H104L85 118H0ZM174 54H210V118H190Z" fill="#121b35"/>
      <path d="M0 106H59V42H104M174 54H210" stroke="currentColor" stroke-width="3"/>
      <path d="M21 85H47V104H21ZM21 85L47 104M47 85L21 104" stroke="#ffd79a" stroke-width="2.5"/>
      <path d="M29 79V68M34 76V67M39 80V69" stroke="#8ae9ff" stroke-width="2"/>
      <path d="M37 35Q52 2 75 24" stroke="#fffbea" stroke-dasharray="3 4" stroke-width="1.7"/>
      <g transform="translate(33 62)" fill="#99edff">${traveler}</g>
      <g transform="translate(86 40)" fill="#d9bdff">${traveler}</g>
      <path d="M97 27H130a6 6 0 1 0-6-6M103 34h52a5 5 0 1 1-5 5M115 41h18" stroke="#acfaff" stroke-width="2.5"/>
      <g transform="translate(149 21) rotate(18)" fill="#fffbea">${traveler}</g>
      <g transform="translate(77 69)" fill="#7bded2">
        <path d="M-2 0L-6 -6L-6 -17H0Z M2 0L6 6L6 17H0Z M0 -2L6 -6H17V0Z M0 2L-6 6H-17V0Z" transform="rotate(30)"/>
        <circle r="3" fill="#ffd79a"/>
      </g>` : `
      <path d="M0 99H82V60H125L110 118H0ZM157 48H210V118H183Z" fill="#121b35"/>
      <path d="M0 99H82V60H125M157 48H210" stroke="currentColor" stroke-width="3"/>
      <path d="M60 70Q75 -9 114 51" stroke="#fffbea" stroke-dasharray="3 4" stroke-width="1.7"/>
      <g transform="translate(58 97)" fill="#99edff">${traveler}</g>
      <g transform="translate(85 28) rotate(8)" fill="#fffbea">${traveler}</g>`}
    <path transform="translate(190 ${lift ? 32 : 25})" d="${exit}" fill="#fff6cc"/>
  </svg>`;
}

/** A sample reflection, rotated for each cover to avoid giving away the solution. */
function orbitPreview(chain: boolean): string {
  const marks = Array.from({ length: 12 }, (_, i) => `
    <g transform="rotate(${i * 30})">
      <path d="M-1 -48h2L0 -44Z" fill="#ffdc99"/>
      <circle cy="-40" r="1.35" fill="#a68a68"/>
    </g>`);
  return `<svg class="mini-orbit" viewBox="-66 -54 132 108" fill="none" aria-hidden="true">
    <ellipse rx="65" ry="24" transform="rotate(-24)" stroke="#af9bff" opacity=".46" stroke-width=".6"/>
    <circle r="49" fill="#101830" stroke="#c59b5c"/>
    <circle r="46" stroke="#f4c987" stroke-width="2" stroke-dasharray=".55 1.86" opacity=".55"/>
    <circle r="40" stroke="#867557" fill="#202550"/>
    <circle r="30" stroke="#968bce" stroke-dasharray=".8 3"/>
    <path d="M-36 0H36 M0 -36V36 M-25 25 25 -25 M-25 -25 25 25" stroke="#8581c3" stroke-width=".4" opacity=".55"/>
    ${marks.join('')}
    <g transform="${chain ? 'rotate(60) scale(-1 1)' : 'rotate(-30)'}">
      ${chain ? '<circle cx="-40" r="4" stroke="#7fead8" stroke-dasharray="2 1.5" stroke-width="1.4"/>' : ''}
      <path d="M34.64 -20 0 40" stroke="#bcb2ff" stroke-width="2"/>
      <path d="M34.64 -25 39.64 -20 34.64 -15 29.64 -20Z" fill="#bf9aff" stroke="#fff0ff"/>
      <circle cy="40" r="4.2" fill="#52e2ff" stroke="#e3feff"/>
      <path d="M0 0H23.094L0 -40" stroke="#ffce70" stroke-width="1.7" class="mini-ray"/>
      <circle cx="23.094" r="2.4" fill="#fff4cd"/>
      <circle cy="-40" r="4.2" stroke="#76ffe0" stroke-width="1.6"/>
      <circle cy="-40" r="2.2" fill="#c5fff0"/>
    </g>
    <path d="M0 -9 2 -2 9 0 2 2 0 9 -2 2 -9 0 -2 -2Z" fill="#ffedb8" class="mini-ray"/>
  </svg>`;
}

function progressSummary(
  stages: readonly { id: string }[],
  progress: Readonly<Record<string, LevelProgress>>,
  label = '主线',
): string {
  const count = stages.filter(({ id }) => progress[id]?.completed).length;
  const dots = stages.map(({ id }) => `<i class="${progress[id]?.completed ? 'done' : ''}"></i>`);
  return `<span class="chapters"><span class="chapter-marks" aria-hidden="true">${dots.join('')}</span>${label} ${count} / ${stages.length}</span>`;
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
        ${progressSummary([...levels, ...theaterLevels, ...borrowLevels, ...marketLevels], progress)}
      </div>
      <div class="stage" aria-hidden="true">
        <div class="orbit"></div>
        ${mapPreview(levels[0])}
        <div class="scene backdrop" id="menu-scene"></div>
      </div>
      <section class="menu-card" aria-labelledby="game-title">
        <p class="menu-kicker">THREE STEPS BEHIND ME</p>
        <h1 id="game-title">三步后的<span>我</span></h1>
        <p class="menu-lead">穿过迷宫与剧场，借影反击。<br>今夜，和影子一起出牌。</p>
        <div class="menu-actions">
          <button class="chapter-entry" id="start-game" title="从第一关开始游戏">
            ${mazeEmblem}<span><small>第一章</small>回声迷宫</span>
          </button>
          <button class="chapter-entry theater-entry" id="start-theater">
            ${theaterEmblem}<span><small>第二章</small>时间剧场</span>
          </button>
          <button class="chapter-entry borrow-entry" id="start-borrow">
            ${borrowEmblem}<span><small>第三章</small>借影</span>
          </button>
          <button class="chapter-entry market-entry" id="start-market">
            ${marketEmblem}<span><small>第四章</small>影市</span>
          </button>
          <button id="select-level">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M0 0h7v7H0zm9 0h7v7H9zM0 9h7v7H0zm9 0h7v7H9z"/></svg>关卡选择
          </button>
          <button id="mini-games">${starEmblem}小游戏</button>
        </div>
      </section>
      <div class="menu-note"><kbd>W A S D</kbd> 或 <kbd>↑ ← ↓ →</kbd> 移动 <kbd>Z</kbd> 回退</div>
    </main>
  `;

  root.querySelector('#start-game')?.addEventListener('click', callbacks.onStart);
  root.querySelector('#start-theater')?.addEventListener('click', callbacks.onStartTheater);
  root.querySelector('#start-borrow')?.addEventListener('click', callbacks.onStartBorrow);
  root.querySelector('#start-market')?.addEventListener('click', callbacks.onStartMarket);
  root.querySelector('#mini-games')?.addEventListener('click', callbacks.onMiniGames);
  root.querySelector('#select-level')?.addEventListener('click', callbacks.onSelectLevel);
}

function renderProgress(progress: LevelProgress | undefined, unit = '步'): string {
  if (!progress?.completed) {
    return '<span class="level-badge">未通关</span>';
  }
  const turns = progress.bestTurns === null ? '' : ` · ${unit === '秒' ? '最快' : '最少'} ${progress.bestTurns} ${unit}`;
  return `<span class="level-badge done">✓ 已通关${turns}</span>`;
}

function starTotal(
  stages: readonly { id: string }[],
  progress: Readonly<Record<string, LevelProgress>>,
): string {
  const count = stages.filter(level => progress[level.id]?.routeBests?.spark !== undefined).length;
  return `<span class="star-total" role="img" aria-label="收集星星 ${count} / ${stages.length}">★ ${count} / ${stages.length}</span>`;
}

function huntStar(level: BorrowLevel, collected: boolean): string {
  switch (level.number) {
    case 23: return collected ? '已零封紫狼' : '零封紫狼可摘星';
    case 27: return collected ? '已一网双擒' : '末波一网双擒可摘星';
    case 28: return collected ? '已守住三灯' : '三灯全亮可摘星';
    case 29: return collected ? '已一斩双破' : '末波一斩击败狐狼可摘星';
    case 30: return collected ? '已无伤击败无相' : '从头连续无伤击败无相可摘星';
    default:
      if (level.relay) return collected ? '已完美接力' : '接力无失误且零封对手可摘星';
      return collected ? '已无伤通关' : '无伤通关可摘星';
  }
}

function stageCards(
  stages: readonly (TheaterLevel | BorrowLevel | MarketLevel)[],
  progress: Readonly<Record<string, LevelProgress>>,
): string {
  return stages.map((level) => {
    const theater = 'slots' in level;
    const market = 'opponent' in level;
    const motion = theater ? level.motion : undefined;
    const art = theater
      ? (motion === 'concert' ? concertArtwork[level.number] : undefined)
      : market ? marketArtwork[level.number] : borrowArtwork[level.number];
    const theme = art?.theme ?? (motion ? theaterThemes[motion] : '录制影子');
    const color = art ? ` style="--accent:${art.accent}"` : '';
    const collected = progress[level.id]?.routeBests?.spark !== undefined;
    const starLabel = theater
      ? (collected ? '已收集星星' : '尚未收集星星')
      : market ? (collected ? '已摘星' : level.star + '可摘星') : huntStar(level, collected);
    const preview = theater ? theaterPreview(level) :
      `<svg class="${market ? 'mini-market' : 'mini-borrow'}" viewBox="0 0 210 118" fill="none" aria-hidden="true">${market ? marketArtwork[level.number].scene : borrowArtwork[level.number].scene}</svg>`;
    return `<button class="level-card feature-option" data-level-id="${level.id}" data-motion="${motion ?? ''}"${color}>
      <span class="level-heading">
        <span class="level-number">${level.number}</span>
        <strong>${level.name}</strong>
        <span class="stage-star${collected ? ' collected' : ''}" role="img" aria-label="${starLabel}" title="${starLabel}">${collected ? '★' : '☆'}</span>
        <span class="level-arrow" aria-hidden="true">↗</span>
      </span>
      ${preview}
      <span class="level-copy">
        <span class="level-theme">${market ? level.opponent + ' · ' : ''}${theme}</span>
        <small>${level.description}</small>
      </span>
      ${renderProgress(progress[level.id], theater ? '个影子' : market ? '轮' : '秒')}
    </button>`;
  }).join('');
}

export function showLevelSelect(
  root: HTMLElement,
  levels: readonly LevelDefinition[],
  callbacks: LevelSelectCallbacks,
  progress: Readonly<Record<string, LevelProgress>>,
  focusId?: string,
): void {
  const early = theaterLevels.filter(level => level.motion !== 'concert');
  const advanced = theaterLevels.filter(level => level.motion === 'concert');
  root.innerHTML = `
    <main class="app screen-shell menu selection">
      <div class="topline">
        <button class="quiet-button" id="back-menu">← 主菜单</button>
        ${progressSummary([...levels, ...theaterLevels, ...borrowLevels, ...marketLevels], progress)}
      </div>
      <section class="select-panel" aria-labelledby="select-title">
        <div class="select-title-row">
          <h1 id="select-title">${emblem} 选择关卡</h1>
          <nav class="stage-links" aria-label="快速选关">
            <button id="to-theater" class="quiet-button" aria-controls="theater-levels">第二章<span> · 时间剧场</span> ↓</button>
            ${advanced.length ? `<button id="to-advanced" class="quiet-button" aria-controls="theater-advanced">进阶 ${advanced[0].number}–${advanced.at(-1)!.number} ↓</button>` : ''}
            <button id="to-borrow" class="quiet-button" aria-controls="borrow-levels">第三章<span> · 借影</span> ↓</button>
            <button id="to-market" class="quiet-button" aria-controls="market-levels">第四章<span> · 影市</span> ↓</button>
          </nav>
        </div>
        <p class="desc"><strong>第一章 · 回声迷宫</strong>　每条路线单独记录最佳步数。</p>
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
        <section id="theater-levels" aria-labelledby="theater-title">
          <h2 id="theater-title">${theaterEmblem} 第二章 · 时间剧场
            ${starTotal(theaterLevels, progress)}
          </h2>
          <div class="feature-list">${stageCards(early, progress)}</div>
          ${advanced.length ? `<section id="theater-advanced" aria-labelledby="advanced-title">
            <h3 id="advanced-title">进阶演出</h3>
            <div class="feature-list">${stageCards(advanced, progress)}</div>
          </section>` : ''}
        </section>
        <section id="borrow-levels" aria-labelledby="borrow-title">
          <h2 id="borrow-title">${borrowEmblem} 第三章 · 借影 ${starTotal(borrowLevels, progress)}</h2>
          <div class="feature-list">${stageCards(borrowLevels, progress)}</div>
        </section>
        <section id="market-levels" aria-labelledby="market-title">
          <h2 id="market-title">${marketEmblem} 第四章 · 影市 ${starTotal(marketLevels, progress)}</h2>
          <div class="feature-list">${stageCards(marketLevels, progress)}</div>
        </section>
      </section>
    </main>
  `;

  bindLevelCards(root, callbacks);
  const focusSection = (selector: string) => {
    const section = root.querySelector(selector);
    section?.scrollIntoView({ block: 'start' });
    section?.querySelector('button')?.focus({ preventScroll: true });
  };
  root.querySelector('#to-theater')?.addEventListener('click', () => focusSection('#theater-levels'));
  root.querySelector('#to-advanced')?.addEventListener('click', () => focusSection('#theater-advanced'));
  root.querySelector('#to-borrow')?.addEventListener('click', () => focusSection('#borrow-levels'));
  root.querySelector('#to-market')?.addEventListener('click', () => focusSection('#market-levels'));
  if (focusId) {
    const selected = root.querySelector<HTMLButtonElement>(`[data-level-id="${focusId}"]`);
    if (!selected) return focusSection('#theater-levels');
    selected.scrollIntoView({ block: 'center' });
    selected.focus({ preventScroll: true });
  }
}

function arcadeCard(id: 'thread' | 'drops', title: string, tagline: string, score: number, artwork: string) {
  return `<button class="arcade-game" id="start-${id}" type="button">
    <span class="arcade-label">无尽挑战</span>
    <strong>${title}</strong>
    <span class="arcade-tagline">${tagline}</span>
    <span class="arcade-record">最高分 <b>${score.toLocaleString('zh-CN')}</b></span>
    <span class="arcade-start">开始游戏 <span aria-hidden="true">↗</span></span>
    ${artwork}
  </button>`;
}

export function showMiniGames(
  root: HTMLElement,
  callbacks: LevelSelectCallbacks & { readonly onDrops?: () => void; readonly onThread?: () => void },
  progress: Readonly<Record<string, LevelProgress>>,
): void {
  root.innerHTML = `
    <main class="app screen-shell menu selection arcade">
      <div class="topline">
        <button class="quiet-button" id="back-menu">← 主菜单</button>
        <h1>小游戏</h1>
      </div>
      <div class="select-panel">
        <div class="arcade-games">
          ${callbacks.onThread ? arcadeCard('thread', '缝光', '影线捕萤 · 回头打结', loadThreadBest(), threadArtwork) : ''}
          ${callbacks.onDrops ? arcadeCard('drops', '影团团', '镜像与回声 · 连锁合成', loadDropsBest(), dropsArtwork) : ''}
        </div>
        <div class="topline orbit-group">
          <h2 id="orbit-title">${starEmblem}星轨与影弦</h2>
          ${progressSummary(orbitLevels, progress, '番外')}
        </div>
        <div class="feature-list" role="group" aria-labelledby="orbit-title">
          ${orbitLevels.map((level, index) => {
            const chain = level.targets.length > 1;
            return `<button class="level-card feature-option" data-level-id="${level.id}">
              <span class="level-heading">
                <span class="level-number">${String(index + 1).padStart(2, '0')}</span>
                <strong>${level.title}</strong>
                <span class="level-arrow" aria-hidden="true">↗</span>
              </span>
              ${orbitPreview(chain)}
              <span class="level-copy">
                <span class="level-theme">${chain ? '连续反射' : '影弦反射'}</span>
                <small>${chain ? '连续两拍，依次点亮两枚星环。' : '让你和影子之间的弦把星光反射进星环。'}</small>
              </span>
              ${renderProgress(progress[level.id], '拍')}
            </button>`;
          }).join('')}
        </div>
      </div>
    </main>
  `;
  if (callbacks.onThread) root.querySelector('#start-thread')?.addEventListener('click', callbacks.onThread);
  if (callbacks.onDrops) root.querySelector('#start-drops')?.addEventListener('click', callbacks.onDrops);
  bindLevelCards(root, callbacks);
}

function bindLevelCards(root: HTMLElement, callbacks: LevelSelectCallbacks): void {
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
