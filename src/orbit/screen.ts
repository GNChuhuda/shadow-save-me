import './orbit.css';
import type { Sound } from '../audio/sound';
import { loadTrailEnabled, recordWin, saveTrailEnabled } from '../ui/settings';
import { advance, initial, solve, trace, undo } from './engine';
import type { Move, OrbitLevel } from './engine';
import { orbitLevels } from './levels';
import { mountSky } from './sky';
import { createDial } from './dial';

interface Callbacks {
  menu: () => void;
  levels: () => void;
  next?: () => void;
}

const moves: readonly Move[] = [-2, -1, 1, 2];
const clock = (value: number) => value || 12;
const label = (move: Move) => (move > 0 ? '顺' : '逆') + Math.abs(move);
const symbol = (move: Move) => (move > 0 ? '↻ ' : '↺ ') + Math.abs(move);
const icon = (d: string) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const sparkle = icon('M12 1Q12 11 22 12Q12 13 12 23Q12 13 2 12Q12 11 12 1Z');
const moon = icon('M3 12a9 9 0 0 0 18 0a9 9 0 0 1-9-9a9 9 0 0 0-9 9Z');
const soundIcon = icon('M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14');
const musicIcon = icon(
  'M9 17V5l12-2v12M9 17a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0M21 15a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0'
);

function markup(level: OrbitLevel, hasNext: boolean): string {
  const chain = level.targets.length > 1;
  // Keep the original ids and music slots, but number the bonus stages locally.
  const stage = orbitLevels.findIndex(({ id }) => id === level.id) + 1;
  return `<main class="ast-game ast-${level.number}">
    <canvas class="ast-sky" aria-hidden="true"></canvas>
    <header class="ast-head">
      <div class="ast-links">
        <button id="game-levels">${icon('M15 5l-7 7 7 7')}小游戏</button>
        <button id="game-menu" aria-label="主菜单">${icon('M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10')}<span>菜单</span></button>
      </div>
      <div class="ast-brand">${sparkle}番外 · 星轨与影弦${sparkle}</div>
      <div class="ast-toggles">
        <button id="trail" aria-pressed="false" aria-label="影子轨迹">${moon}轨迹</button>
        <button id="sound" aria-pressed="false" aria-label="音效">${soundIcon}音效</button>
        <button id="music" aria-pressed="false" aria-label="音乐">${musicIcon}音乐</button>
        <button id="guide-toggle" aria-haspopup="dialog">${icon('M3 5q4-2 9 0q5-2 9 0v14q-5-2-9 0q-5-2-9 0ZM12 5v14')}玩法</button>
      </div>
    </header>
    <div class="ast-layout">
      <section class="ast-stage" aria-label="星轨与影弦">
        <div class="ast-dial"></div>
        <div class="ast-legend"><span>● 我</span><span>◆ 影子</span><span>✦ 星光</span><span>◎ 星环</span></div>
      </section>
      <section class="ast-console" aria-label="星盘操作台">
      <div class="ast-heading">
        <h1><span>${String(stage).padStart(2, '0')}</span>${level.title}</h1>
        <div class="ast-count">第 <strong id="turn">0</strong> 拍 <span>最短 ${level.par} 拍</span></div>
      </div>
      <div class="ast-mission">
        <span>${chain ? '连续两拍命中' : '让影弦反射星光'}</span>
        <div class="ast-goals">${level.targets
          .map(
            (t, i) => `
          ${i ? '<span>→</span>' : ''}<span class="ast-goal"><i>${i + 1}</i>${clock(t.goal)} 点</span>`
          )
          .join('')}</div>
      </div>
      <div class="ast-panel">
        <section class="ast-time">
          <div class="ast-caption">${moon}影子落点</div>
          <div class="ast-queue"></div>
        </section>
        <div class="ast-message" role="status" aria-live="polite"></div>
        <div class="ast-pad" aria-label="沿星轨移动">
          ${moves
            .map(
              (m, i) => `<button data-move="${m}" aria-label="${m < 0 ? '逆' : '顺'}时针 ${Math.abs(m)} 格">
            <span>${m < 0 ? '逆时针' : '顺时针'}</span><strong>${symbol(m)}</strong><kbd>${'QADE'[i]}</kbd>
          </button>`
            )
            .join('')}
        </div>
        <div class="ast-tools">
          <button id="undo">${icon('M8 5l-5 5 5 5M4 10h10a5 5 0 0 1 0 10h-3')}撤销</button>
          <button id="reset">${icon('M4 10a8 8 0 1 1 2 8M4 4v6h6')}重开</button>
          <button id="hint">${sparkle}提示</button>
        </div>
        <div class="ast-note">点击发光刻度移动 · <span>悬停预览光路</span></div>
      </div>
      </section>
    </div>
    <dialog class="ast-modal" id="orbit-guide" aria-labelledby="orbit-guide-title">
      <div class="ast-eyebrow">星轨与影弦</div>
      <h2 id="orbit-guide-title">星光如何转弯</h2>
      <div class="ast-lessons">
        <p><b>①</b><span>沿圆盘顺走或逆走 <strong>1 至 2 格</strong>，每次算一拍。思考时星盘静止。</span></p>
        <p><b>②</b><span>第三拍起，<em>影子</em>来到三拍前的位置。你们之间的弦是一面镜子。</span></p>
        <p><b>③</b><span>让金光照到弦面，反射进<span class="ast-green">绿色星环</span>。重合、弦穿过光心或只擦到端点时，光会直行。</span></p>
        ${chain ? '<p><b>④</b><span>先命中 4 点，紧接着命中 1 点。若中断，继续调整位置，重新从 4 点开始。</span></p>' : ''}
      </div>
      <p class="ast-detail">悬停或长按可预览下一拍。虚线表示预计光路。<br>键盘 Q / A 逆走两格 / 一格，D / E 顺走一格 / 两格。Z 撤销，R 重开。</p>
      <form method="dialog"><button class="ast-primary">回到星盘</button></form>
    </dialog>
    <dialog class="ast-modal ast-won" id="win-overlay" aria-labelledby="win-title">
      <div class="ast-crown">${sparkle}</div>
      <h2 id="win-title">${chain ? '双星共鸣' : '星环点亮'}</h2>
      <p>星盘第 ${stage} 关 · ${level.title}</p>
      <div class="ast-stats"></div>
      <div class="ast-finish">
        ${hasNext ? '<button class="ast-primary" id="win-next">下一关 →</button>' : ''}
        <button id="win-restart" ${hasNext ? '' : 'class="ast-primary"'}>再玩一次</button>
        <button id="win-levels">小游戏</button>
      </div>
    </dialog>
  </main>`;
}

export function mountOrbit(
  root: HTMLElement,
  level: OrbitLevel,
  sound: Sound,
  actions: Callbacks
): () => void {
  root.innerHTML = markup(level, !!actions.next);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const bind = (id: string, fn: () => void) => find('#' + id).addEventListener('click', fn);
  const guide = find<HTMLDialogElement>('#orbit-guide');
  const win = find<HTMLDialogElement>('#win-overlay');
  const cleanSky = mountSky(find<HTMLCanvasElement>('.ast-sky'), level.number);
  const dial = createDial(find('.ast-dial'), level);
  const note = find('.ast-message');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const undoButton = find<HTMLButtonElement>('#undo');
  const stopEvents = new AbortController();
  let state = initial(level);
  let trail = loadTrailEnabled();
  let preview: Move | null = null;
  let hint = 0;
  let message = '';
  let shot: number | null = null;
  let settle = 0,
    burst = 0,
    finish = 0;
  const draw = (animate = false, previousTarget?: number) =>
    dial.render(
      {
        state,
        targetIndex: shot ?? Math.min(level.targets.length - 1, state.streak),
        preview,
        trail,
      },
      animate,
      previousTarget
    );
  const syncButtons = () => {
    for (const [id, enabled] of [
      ['trail', trail],
      ['sound', !sound.isMuted],
      ['music', !sound.music.isMuted],
    ] as const)
      find('#' + id).setAttribute('aria-pressed', String(enabled));
  };
  const info = () => {
    if (preview !== null && !state.won) {
      const player = (state.path.at(-1)! + preview + 12) % 12;
      const shadow = state.path.at(-3);
      const { ray, goal } = level.targets[state.streak];
      const beam = trace(ray, goal, player, shadow ?? null);
      note.textContent = `预览 · 我到 ${clock(player)} 点${shadow === undefined ? '' : '，影到 ' + clock(shadow) + ' 点'}${beam.hit ? ' · 命中！' : ''}`;
      return;
    }
    if (message) {
      note.textContent = message;
      return;
    }
    const t = state.path.length - 1;
    if (t < 3) {
      note.textContent =
        t === 0 ? '走三拍，和影子拉起一根反光的弦。' : `再走 ${3 - t} 拍，影子将在 12 点出现。`;
      return;
    }
    const player = state.path.at(-1)!,
      shadow = state.path.at(-4)!;
    const { ray, goal } = level.targets[state.streak];
    const beam = trace(ray, goal, player, shadow);
    if (state.streak) {
      const reachable = moves.some((m) => advance(level, state, m).streak > state.streak);
      note.textContent = reachable
        ? `第一环已亮！下一拍瞄准 ${clock(goal)} 点。`
        : '第一环已亮，但下一拍角度不够。撤销几拍，换条来路。';
    } else if (player === shadow) note.textContent = '你和影子重合了，拉开距离才能反射。';
    else if (Math.abs(player - shadow) === 6) note.textContent = '弦穿过光心，换个步幅让它偏开。';
    else if (!beam.bounce) note.textContent = '光没碰到弦面，让影弦横跨金色光束。';
    else note.textContent = `光已转向，试着对准 ${clock(goal)} 点的绿弧。`;
  };
  function update(animate = false) {
    const t = state.path.length - 1;
    find('#turn').textContent = String(t);
    undoButton.disabled = !t || state.won;
    const times = ['下一拍', '两拍后', '三拍后'];
    find('.ast-queue').innerHTML = times
      .map((name, j) => {
        const pos = state.path[t - 2 + j];
        return `<span class="${pos === undefined ? 'empty' : ''}"><small>${name}</small><b>${pos === undefined ? '—' : clock(pos) + ' 点'}</b></span>`;
      })
      .join('');
    root.querySelectorAll('.ast-goal').forEach((mark, i) => {
      mark.classList.toggle('current', i === state.streak);
      mark.classList.toggle('lit', i < state.streak);
      mark.querySelector('i')!.textContent = i < state.streak ? '✓' : String(i + 1);
    });
    info();
    draw(animate);
  }

  function clearShot() {
    window.clearTimeout(settle);
    window.clearTimeout(burst);
    window.clearTimeout(finish);
    shot = null;
  }

  function play(move: Move) {
    if (state.won || guide.open) return;
    clearShot();
    hint = 0;
    message = '';
    preview = null;
    const prior = state.streak;
    state = advance(level, state, move);
    const hit = state.streak > prior;
    sound.play('step');
    if (state.path.length === 4) sound.play('echo');
    if (hit) {
      shot = prior;
      burst = window.setTimeout(
        () => {
          dial.flash(prior);
          sound.play(state.won ? 'win' : 'unlock');
        },
        reduced.matches ? 0 : 305
      );
    }
    if (state.won) {
      message = '星光已抵达，所有星环点亮。';
      const n = state.path.length - 1;
      const progress = recordWin(level.id, n);
      find('.ast-stats').innerHTML =
        `本次 <b id="final-turns">${n}</b> 拍　最佳 <b>${progress.bestTurns}</b> 拍　最短 ${level.par} 拍`;
      finish = window.setTimeout(() => win.showModal(), reduced.matches ? 200 : 1390);
    } else if (prior !== state.streak) {
      shot = prior;
      if (!hit) message = '连击中断，重新瞄准第一环。可撤销。';
      settle = window.setTimeout(
        () => {
          shot = null;
          draw(false, prior);
        },
        reduced.matches ? 0 : hit ? 830 : 560
      );
    }
    update(true);
  }

  function rewind(restart: boolean) {
    if (guide.open || (!restart && (state.won || state.path.length === 1))) return;
    clearShot();
    win.close();
    state = restart ? initial(level) : undo(level, state);
    message = '';
    preview = null;
    hint = 0;
    sound.play('undo');
    update(!restart);
  }

  const suggest = () => {
    if (state.won) return;
    const route = solve(level, state);
    showPreview(null);
    if (!hint) {
      message =
        level.targets.length === 1
          ? '让影子落在 1 点，试着从另一侧截住光。'
          : '击中第一环时，看看影子下一拍能否到 8 点。';
    } else if (hint === 1) {
      message = `从这里还有 ${route.length} 拍 · 下一步${route[0] > 0 ? '顺' : '逆'}时针走 ${Math.abs(route[0])} 格。`;
    } else {
      message = route.map(label).join(' → ');
    }
    hint++;
    sound.play('tap');
    info();
  };
  bind('game-menu', actions.menu);
  bind('game-levels', actions.levels);
  bind('win-levels', actions.levels);
  if (actions.next) bind('win-next', actions.next);
  bind('win-restart', () => rewind(true));
  win.addEventListener('cancel', (e) => {
    e.preventDefault();
    actions.levels();
  });
  bind('undo', () => rewind(false));
  bind('reset', () => rewind(true));
  bind('hint', suggest);
  bind('guide-toggle', () => {
    if (!state.won) guide.showModal();
  });
  bind('trail', () => {
    trail = !trail;
    saveTrailEnabled(trail);
    syncButtons();
    draw();
    sound.play('tap');
  });
  bind('sound', () => {
    sound.setMuted(!sound.isMuted);
    syncButtons();
    sound.play('tap');
  });
  bind('music', () => {
    sound.music.setMuted(!sound.music.isMuted);
    syncButtons();
    sound.play('tap');
  });

  const showPreview = (m: Move | null) => {
    if (state.won || preview === m) return;
    preview = m;
    shot = null;
    window.clearTimeout(settle);
    draw();
    info();
  };
  const controls = root.querySelectorAll<HTMLButtonElement>('[data-stop],[data-move]');
  for (const b of controls) {
    const choice = () => Number(b.dataset.move ?? b.dataset.delta) as Move;
    let held = false;
    let timer = 0;
    const release = () => {
      window.clearTimeout(timer);
      if (held) showPreview(null);
    };
    b.addEventListener('pointerenter', (e) => {
      if (!b.disabled && e.pointerType === 'mouse' && !guide.open) showPreview(choice());
    });
    b.addEventListener('pointerleave', () => {
      release();
      showPreview(null);
    });
    b.addEventListener('pointerdown', (e) => {
      held = false;
      if (!b.disabled && e.pointerType !== 'mouse') {
        timer = window.setTimeout(() => {
          held = true;
          showPreview(choice());
        }, 360);
      }
    });
    b.addEventListener('pointercancel', release);
    b.addEventListener('pointerup', release);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('click', (e) => {
      if (e.detail && held) {
        held = false;
        return;
      }
      if (!b.disabled) play(choice());
    });
    stopEvents.signal.addEventListener('abort', () => window.clearTimeout(timer), { once: true });
  }
  const keys: Record<string, Move> = { q: -2, a: -1, d: 1, e: 2, arrowleft: -1, arrowright: 1 };
  document.addEventListener(
    'keydown',
    (e) => {
      if (guide.open || win.open || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const k = e.key.toLowerCase();
      if (keys[k]) {
        e.preventDefault();
        play(e.shiftKey && k.startsWith('arrow') ? ((keys[k] * 2) as Move) : keys[k]);
      } else if (k === 'z') rewind(false);
      else if (k === 'r') rewind(true);
      else if (k === 'h') suggest();
      else if (k === 'escape') actions.levels();
    },
    { signal: stopEvents.signal }
  );
  syncButtons();
  update();
  return () => {
    stopEvents.abort();
    clearShot();
    dial.destroy();
    cleanSky();
    guide.close();
    win.close();
  };
}
