import './borrow.css';
import type { Sound } from '../audio/sound';
import { loadTrailEnabled, saveTrailEnabled, recordWin } from '../ui/settings';
import { act, advance, createDuel, hint, seconds, targets, type Effect } from './engine';
import type { BorrowLevel } from './levels';
import { createCanvas } from './scene';

const icons = {
  levels: 'M8 4L2 10L8 16M2 10H14Q21 10 21 17V20',
  menu: 'M3 11L12 3L21 11V21H15V14H9V21H3Z',
  help: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.4 2.7Q12 12.4 12 14M12 17h.01',
  trail: 'M3 19h1M7 15h1M6 9h1M11 6h1M16 9h1M16 15h1M19 13l3 3-3 3',
  sound: 'M3 9H7L12 4V20L7 15H3ZM16 8Q20 12 16 16M19 4Q26 12 19 20',
  music: 'M8 17V6L21 3V15M8 17a3 3 0 1 1-6 0a3 3 0 1 1 6 0M21 15a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  turn: 'M4 5H14a7 7 0 0 1 0 14H4M9 14l-5 5 5 4',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  pause: 'M8 4V20M16 4V20',
  play: 'M6 3L20 12 6 21Z',
  pin: 'M6 3H18L16 6V10L20 14H4L8 10V6ZM12 14V22',
  hit: 'M12 2V6M12 18V22M2 12H6M18 12H22M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0',
  star: 'M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z',
};
type Icon = keyof typeof icons;
const icon = (i: Icon) =>
  `<svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${icons[i]}"/></svg>`;
const button = (key: Icon, name: string, shortcut = '') =>
  `<button type="button" data-b="${key}" aria-label="${name}" title="${name}${shortcut ? ' · ' + shortcut : ''}">${icon(key)}<span>${name}</span>${shortcut ? `<kbd>${shortcut}</kbd>` : ''}</button>`;

const keys: Record<string, string> = {
  Space: 'pin',
  KeyF: 'pin',
  ArrowLeft: 'turn',
  KeyE: 'turn',
  KeyP: 'pause',
  Escape: 'pause',
  KeyR: 'reset',
  KeyT: 'trail',
  KeyH: 'help',
};
const clips: Record<Effect, Parameters<Sound['play']>[0]> = {
  pin: 'step',
  turn: 'undo',
  aim: 'tap',
  hit: 'gate',
  spring: 'echo',
  hurt: 'blocked',
  steal: 'blocked',
  miss: 'bridge',
  shine: 'unlock',
  win: 'win',
  loss: 'collapse',
};
const marks = (life: number) => '<i></i>'.repeat(life);
function markup(l: BorrowLevel) {
  return `<main class="br br-${l.number}">
 <div class="br-shell">
 <header>
 ${button('levels', '选关')}${button('menu', '主菜单')}
 <h1><small>第三章 · 借影</small><b>${l.number}</b> ${l.name}</h1>
 ${button('trail', '轨迹', 'T')}${button('sound', '音效')}${button('music', '音乐')}${button('help', '玩法', 'H')}
 </header>
 <section class="br-frame">
 <canvas aria-label="${l.description}"></canvas>
 <div class="br-dial"><b>小影</b><span>${marks(3)}</span></div>
 <div class="br-foes">${l.pack.map((h) => `<div class="br-${h.kind}"><b>${h.kind === 'fox' ? '赤狐' : '紫狼'}</b><span>${marks(h.hp)}</span></div>`).join('')}</div>
 </section>
 <div class="br-status">
 <div class="br-clock">${icon('star')}<span>0 秒</span></div>
 <div class="br-hint" role="status"></div>
 <div class="br-edit">${button('reset', '重来', 'R')}</div>
 </div>
 <div class="br-bar">
 ${button('turn', '折返', 'E')}${button('pin', '开始交锋', '空格')}${button('pause', '暂停', 'P')}
 </div>
 <dialog aria-labelledby="br-title"><div class="br-dialog"></div></dialog>
 </div></main>`;
}

export function mountBorrow(
  root: HTMLElement,
  level: BorrowLevel,
  sound: Sound,
  actions: { menu: () => void; levels: () => void; next?: () => void }
): () => void {
  root.innerHTML = markup(level);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const btn = (key: Icon) => find<HTMLButtonElement>(`[data-b="${key}"]`);
  const shell = find('.br-shell'),
    dialog = find<HTMLDialogElement>('dialog');
  const frame = find('.br-frame'),
    canvas = find<HTMLCanvasElement>('canvas');
  const scene = createCanvas(canvas, level.number);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController(),
    options = { signal: controller.signal };
  const life = [...shell.querySelectorAll<HTMLElement>('.br-dial span,.br-foes span')];
  const needle = btn('pin'),
    needlePath = needle.querySelector('path')!;
  const note = find('.br-hint'),
    clock = find('.br-clock'),
    value = find('.br-clock span');
  let arena = createDuel(level);
  let trail = loadTrailEnabled(),
    timer = 0,
    raf = 0,
    previous = 0,
    painted = 0,
    dt = 0,
    settled = false;
  const finished = () => arena.mode === 'win' || arena.mode === 'loss';
  function sync() {
    const s = arena,
      playing = s.mode === 'play',
      hit = targets(s).length > 0;
    const label =
      s.mode === 'ready'
        ? '开始交锋'
        : finished()
          ? '交锋结束'
          : s.pin === null
            ? '钉住'
            : hit
              ? '拔钉反击'
              : '拔钉';
    if (needle.getAttribute('aria-label') !== label) {
      needle.querySelector('span')!.textContent = label;
      needle.setAttribute('aria-label', label);
      needle.title = label + ' · 空格 / F';
      needlePath.setAttribute('d', icons[s.mode === 'ready' ? 'play' : hit ? 'hit' : 'pin']);
      needle.classList.toggle('br-ready', hit);
    }
    btn('turn').disabled = btn('pause').disabled = !playing;
    needle.disabled = finished();
    btn('reset').disabled = s.mode === 'ready';
    for (const [i, el] of life.entries()) {
      const n = i ? s.foes[i - 1].hp : s.life;
      if (el.dataset.n === String(n)) continue;
      el.dataset.n = String(n);
      el.setAttribute('aria-label', '剩余' + n + '点');
      [...el.children].forEach((mark, index) => mark.classList.toggle('empty', index >= n));
    }
    const msg = hint(s);
    if (note.textContent !== msg) note.textContent = msg;
    note.classList.toggle('br-good', hit);
    clock.classList.toggle('lit', s.life === 3);
    const time = (finished() ? seconds(s) : Math.floor(s.time)) + ' 秒';
    if (value.textContent !== time) value.textContent = time;
  }
  function preferences() {
    for (const [id, on] of [
      ['trail', trail],
      ['music', !sound.music.isMuted],
      ['sound', !sound.isMuted],
    ] as const)
      btn(id).setAttribute('aria-pressed', String(on));
  }
  function paint() {
    scene.draw(arena, dt, trail, reduced.matches);
  }
  function pause(kind: 'pause' | 'help' | 'result') {
    previous = 0;
    const s = arena,
      won = s.mode === 'win',
      result = kind === 'result',
      help = kind === 'help';
    const title = result ? (won ? '反猎成功' : '小影被捕') : help ? '借影玩法' : '已暂停';
    const about =
      level.number === 21
        ? '赤狐扑向红圈。它剩一点生命时会开盾，骗它扑空后再反击。'
        : '红圈追小影，紫圈抢鸟影。折返可避开紫狼。钉住后，让任一端碰到青灯，可破盾一次。';
    const next = actions.next ? '下一关' : '返回主菜单';
    find('.br-dialog').innerHTML = `<small>第三章 · 借影　/　${level.number}　${level.name}</small>
   <h2 id="br-title">${title}</h2>
   ${
     result
       ? `<p>${seconds(s)} 秒　·　${won ? (s.life === 3 ? '★ 无伤通关' : '☆ 无伤通关可摘星') : level.light ? '赤狐追你，紫狼追鸟，试着变向' : '等赤狐锁定后，离开红圈'}</p>`
       : help
         ? `<p>${icon('pin')}你是小黑影。钉住自己，白鸟继续飞。拔钉，沿金线弹回鸟影。</p>
   <p>${icon('hit')}线穿过猎手会变青，拔钉反击。击败所有猎手即可通关。</p>
   <p>${icon('turn')}折返改变白鸟的飞行方向。${about}</p>
   <p>${icon('star')}无伤通关可摘星。轨迹可预览白鸟飞行一秒的路线。</p>`
         : `<p>${Math.floor(s.time)} 秒　·　小影剩余 ${s.life} 点</p>`
   }
   <div>${
     result
       ? `<button data-b="levels">选关</button><button data-b="reset" class="${won ? '' : 'br-main'}">再来一次</button>${won ? `<button class="br-main" data-b="${actions.next ? 'next' : 'menu'}">${next}</button>` : ''}`
       : `${help ? '' : '<button data-b="reset">重来</button><button data-b="help">玩法</button>'}<button class="br-main" data-b="close">${s.mode === 'ready' ? '知道了' : '继续'}</button>`
   }
   </div>`;
    if (!dialog.open) dialog.showModal();
  }
  function handle() {
    const unique = new Set(arena.sounds);
    for (const event of unique) sound.play(clips[event]);
    arena.sounds.length = 0;
    sync();
    if (finished() && !settled) {
      settled = true;
      if (arena.mode === 'win') recordWin(level.id, seconds(arena), arena.life === 3 ? 'spark' : undefined);
      timer = window.setTimeout(
        () => {
          if (!dialog.open) pause('result');
        },
        reduced.matches ? 210 : 790
      );
    }
  }
  function action(key: string) {
    if (key === 'menu') return actions.menu();
    if (key === 'levels') return actions.levels();
    if (key === 'next') return actions.next?.();
    if (key === 'close') {
      previous = 0;
      dialog.close();
      return;
    }
    if (key === 'reset') {
      clearTimeout(timer);
      dialog.close();
      arena = createDuel(level);
      settled = false;
      previous = 0;
      sound.play('undo');
      sync();
      paint();
      return;
    }
    if (key === 'help') return pause(finished() ? 'result' : 'help');
    if (dialog.open) return;
    if (key === 'pause') {
      if (arena.mode === 'play') pause('pause');
      return;
    }
    if (key === 'turn' || key === 'pin') {
      if (arena.mode === 'ready') {
        previous = performance.now();
        sound.play('tap');
      }
      act(arena, key);
      handle();
    } else {
      if (key === 'music') sound.music.setMuted(!sound.music.isMuted);
      if (key === 'sound') sound.setMuted(!sound.isMuted);
      if (key === 'trail') {
        trail = !trail;
        saveTrailEnabled(trail);
      }
      preferences();
      sound.play('tap');
    }
    paint();
  }
  function loop(now: number) {
    if (!dialog.open && !document.hidden) {
      const live = arena.mode === 'play' || (finished() && arena.bursts.length > 0);
      if (live || (!reduced.matches && now - painted > 32)) {
        const delta = previous ? Math.max(0, Math.min(0.09, (now - previous) / 1000)) : 0;
        previous = now;
        painted = now;
        dt += delta;
        if (live) {
          advance(arena, delta);
          handle();
        }
        paint();
      }
    }
    raf = requestAnimationFrame(loop);
  }
  // Fire combat actions on contact, before a mobile browser synthesizes click.
  // Native keyboard/assistive clicks and dialog navigation still work normally.
  shell.addEventListener(
    'pointerdown',
    (e) => {
      if (!(e.target instanceof Element) || e.button !== 0) return;
      const b = e.target.closest<HTMLButtonElement>('.br-bar button');
      if (!b || b.disabled || dialog.open) return;
      e.preventDefault();
      sound.unlock();
      action(b.dataset.b!);
    },
    options
  );
  shell.addEventListener(
    'click',
    (e) => {
      if (!(e.target instanceof Element)) return;
      const b = e.target.closest<HTMLButtonElement>('[data-b]');
      if (!b || b.disabled || (e.detail && b.closest('.br-bar'))) return;
      if (e.detail) b.blur();
      action(b.dataset.b!);
    },
    options
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.repeat) return;
      if (dialog.open) {
        if (e.code === 'KeyP' && !finished()) {
          e.preventDefault();
          action('close');
        }
        return;
      }
      if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
      const key = keys[e.code];
      if (!key) return;
      e.preventDefault();
      action(key);
    },
    options
  );
  dialog.addEventListener(
    'cancel',
    (e) => {
      if (finished()) e.preventDefault();
    },
    options
  );
  dialog.addEventListener(
    'close',
    () => {
      previous = 0;
    },
    options
  );
  function suspend() {
    if (arena.mode === 'play' && !dialog.open) pause('pause');
  }
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) suspend();
    },
    options
  );
  window.addEventListener('blur', suspend, options);
  window.addEventListener('pagehide', suspend, options);
  reduced.addEventListener('change', paint, options);
  const observe = new ResizeObserver(() => {
    scene.resize();
    paint();
  });
  observe.observe(frame);
  preferences();
  sync();
  paint();
  raf = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    controller.abort();
    observe.disconnect();
    dialog.close();
  };
}
