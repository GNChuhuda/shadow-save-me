import './borrow.css';
import type { Sound } from '../audio/sound';
import { loadTrailEnabled, saveTrailEnabled, recordWin } from '../ui/settings';
import { move, neighbor, spring, start, type State } from './engine';
import type { BorrowLevel } from './levels';
import { createCanvas } from './scene';
import { colors } from './art';

const icons = {
  levels: 'M8 4L2 10L8 16M2 10H14Q21 10 21 17V20',
  menu: 'M3 11L12 3L21 11V21H15V14H9V21H3Z',
  help: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.4 2.7Q12 12.4 12 14M12 17h.01',
  trail: 'M3 19h1M7 15h1M6 9h1M11 6h1M16 9h1M16 15h1M19 13l3 3-3 3',
  sound: 'M3 9H7L12 4V20L7 15H3ZM16 8Q20 12 16 16M19 4Q26 12 19 20',
  music: 'M8 17V6L21 3V15M8 17a3 3 0 1 1-6 0a3 3 0 1 1 6 0M21 15a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  undo: 'M8 4L2 10L8 16M2 10H14A7 7 0 0 1 21 17V20',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  step: 'M4 4L15 12L4 20ZM20 4V20',
  pin: 'M6 3H18L16 6V10L20 14H4L8 10V6ZM12 14V22',
  transfer: 'M3 7H21L16 2M21 17H3L8 22',
  star: 'M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z',
};
type Icon = keyof typeof icons;
const icon = (i: Icon) =>
  `<svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${icons[i]}"/></svg>`;
const button = (key: Icon, name: string, shortcut = '') =>
  `<button type="button" data-b="${key}" aria-label="${name}" title="${name}${shortcut ? ' · ' + shortcut : ''}">${icon(key)}<span>${name}</span>${shortcut ? `<kbd>${shortcut}</kbd>` : ''}</button>`;

const keys: Record<string, string> = {
  Space: 'step',
  ArrowRight: 'step',
  KeyD: 'step',
  KeyF: 'pin',
  KeyE: 'transfer',
  KeyZ: 'undo',
  ArrowLeft: 'undo',
  KeyR: 'reset',
  KeyH: 'help',
  KeyT: 'trail',
  Escape: 'help',
};

function markup(l: BorrowLevel) {
  return `<main class="br br-${l.number}">
  <div class="br-shell">
    <header>
      ${button('levels', '选关')}${button('menu', '主菜单')}
      <h1><small>第三章 · 借影</small><b>${l.number}</b> ${l.name}</h1>
      ${button('trail', '轨迹')}${button('sound', '音效')}${button('music', '音乐')}${button('help', '玩法')}
    </header>
    <section class="br-frame">
      <canvas aria-label="${l.description}"></canvas>
      <div class="br-dial"><i></i><b></b><span></span></div>
      <div class="br-star">${icon('star')}<span></span></div>
    </section>
    <div class="br-status">
      <div class="br-clock"><span></span><div>${l.paths[0].map(() => '<i></i>').join('')}</div></div>
      <div class="br-hint" role="status"></div>
      <div class="br-edit">${button('undo', '撤销', 'Z')}${button('reset', '重来', 'R')}</div>
    </div>
    <div class="br-bar">
      ${button('step', '走一拍', '空格')}${button('pin', '钉住', 'F')}${button('transfer', l.number === 21 ? '换船' : '换鸟', 'E')}
    </div>
    <dialog aria-labelledby="br-title"><div class="br-dialog"></div></dialog>
  </div></main>`;
}

export function mountBorrow(
  root: HTMLElement,
  level: BorrowLevel,
  sound: Sound,
  actions: {
    menu: () => void;
    levels: () => void;
    next?: () => void;
  }
): () => void {
  root.innerHTML = markup(level);
  const find = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const btn = (k: Icon) => find<HTMLButtonElement>(`[data-b="${k}"]`);
  const dialog = find<HTMLDialogElement>('dialog');
  const frame = find('.br-frame');
  const canvas = find<HTMLCanvasElement>('canvas');
  const scene = createCanvas(canvas, level);
  const night = level.number === 22;
  const cycle = level.paths[0].length;
  const noun = night ? '鸟' : '船';
  const hostNames = ['橙', '青', '紫'].map((name) => name + noun + '影');
  const history: State[] = [start];
  const current = () => history[history.length - 1];
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let trail = loadTrailEnabled(),
    timer = 0,
    raf = 0,
    previous = start,
    began = 0,
    duration = 0,
    last = 0;
  const pips = [...root.querySelectorAll('.br-clock i')];

  function hint(s: State) {
    if (s.won) return '归影成功';
    if (neighbor(level, s) >= 0) return '影子相接了，点「换' + noun + '」';
    if (s.pin) {
      const flight = spring(level, s);
      if (flight.host !== s.host) return '回弹穿过' + hostNames[flight.host] + '，拔钉就能搭上';
      if (flight.star && !s.star) return '回弹会穿过星星，试试拔钉';
      if (move(level, s, 'pin').won) return '旅人就在落点，拔钉归影';
      if (s.host === level.paths.length - 1)
        return s.star ? '拔钉，跟着影子回到旅人身边' : '回弹穿过星星即可摘星';
      const lastCycle = history[history.length - cycle - 1];
      if (lastCycle?.pin === s.pin && s.turns - lastCycle.turns === cycle)
        return '绕了一圈，试试拔钉换个位置';
      if (night && s.host === 0) return '让回弹线穿过青鸟的影子';
      return '影子已固定，走一拍等另一道影子';
    }
    if (s.host === level.paths.length - 1) return s.star ? '跟到旅人脚下' : '跟到旅人脚下 · 拔钉回弹可摘星';
    if (s.turns >= cycle && !trail) return '可点「轨迹」查看接下来三拍';
    if (!s.turns) return night ? '钉住鸟影，拔钉时可以弹向另一只鸟' : '搭船去右岸 · 点「走一拍」出发';
    if (s.host === 1) return '钉住青鸟影，等紫鸟靠近';
    if (night) return '钉住橙鸟影，观察它的回弹线';
    return '船会折返，试着把船影钉在水面上';
  }

  function sync() {
    const s = current(),
      ready = neighbor(level, s) >= 0;
    const flight = s.pin ? spring(level, s) : null;
    for (const [name, on] of [
      ['trail', trail],
      ['music', !sound.music.isMuted],
      ['sound', !sound.isMuted],
      ['pin', !!s.pin],
    ] as const)
      btn(name).setAttribute('aria-pressed', String(on));
    const pin = s.pin ? '拔钉' : '钉住';
    btn('pin').querySelector('span')!.textContent = pin;
    btn('pin').setAttribute('aria-label', pin);
    btn('pin').title = pin + ' · F';
    btn('pin').classList.toggle('br-ready', !!flight && (flight.host !== s.host || (flight.star && !s.star)));
    btn('transfer').classList.toggle('br-ready', ready);
    btn('undo').disabled = history.length === 1 || s.won;
    btn('reset').disabled = history.length === 1;
    btn('transfer').disabled = s.won || !ready;
    btn('step').disabled = btn('pin').disabled = s.won;
    find('.br-dial i').style.backgroundColor = colors[s.host];
    find('.br-dial b').textContent = hostNames[s.host];
    find('.br-dial span').textContent = s.pin ? '已钉住' : '';
    find('.br-star').classList.toggle('lit', s.star);
    find('.br-star span').textContent = s.star ? '1 / 1' : '0 / 1';
    find('.br-hint').textContent = hint(s);
    find('.br-clock span').textContent = s.turns + ' 拍';
    pips.forEach((pip, i) => pip.classList.toggle('br-now', i === s.turns % cycle));
  }

  function paint(now: number) {
    const progress = duration && !reduced.matches ? Math.min(1, Math.max(0, (now - began) / duration)) : 1;
    scene.draw(current(), previous, progress, reduced.matches ? 0 : now * 0.001, trail);
    last = now;
  }
  function loop(now: number) {
    if (!document.hidden && !dialog.open && !reduced.matches && (now - last > 31 || now - began < duration))
      paint(now);
    raf = requestAnimationFrame(loop);
  }
  function show(won: boolean) {
    const s = current();
    const hint = night
      ? '钉住鸟影，拔钉时沿亮线回弹。途中碰到另一道鸟影就会自动换鸟。'
      : '钉住脚下的船影，船会继续走。拔钉后，你会沿亮线弹回船边。';
    find('.br-dialog').innerHTML = `<small>第三章 · 借影　/　${level.number}</small>
    <h2 id="br-title">${won ? '回到旅人身边' : level.name}</h2>
    ${
      won
        ? `<p>${s.turns} 拍　·　${s.star ? '★ 已摘星' : '☆ 回弹经过星星可以摘星'}</p>`
        : `<p>你是小黑影，目标是回到右边旅人的脚下。</p>
     <p>${icon('step')}走一拍，${noun}才会前进。打开「轨迹」可看未来三拍。</p>
     <p>${icon('pin')}${hint}</p>
     <p>${icon('transfer')}两道影子相接时可以换${noun}，影钉自动收回。</p>
     <p>${icon('star')}让回弹线穿过星星。摘星是可选挑战。</p>`
    }
     <div>${won ? `<button data-b="levels">选关</button><button data-b="reset">再来一次</button><button class="br-main" data-b="${actions.next ? 'next' : 'menu'}">${actions.next ? '下一关' : '返回主菜单'}</button>` : '<button class="br-main" data-b="close">继续</button>'}</div>`;
    dialog.showModal();
  }
  function act(a: string) {
    if (a === 'levels') return actions.levels();
    if (a === 'menu') return actions.menu();
    if (a === 'next') return actions.next?.();
    if (a === 'close') return dialog.close();
    if (dialog.open && a !== 'reset') return;
    if (a === 'help') return show(current().won);
    if (a === 'sound' || a === 'music' || a === 'trail') {
      if (a === 'sound') sound.setMuted(!sound.isMuted);
      if (a === 'music') sound.music.setMuted(!sound.music.isMuted);
      if (a === 'trail') {
        trail = !trail;
        saveTrailEnabled(trail);
      }
      sound.play('tap');
      sync();
      paint(performance.now());
      return;
    }
    const s = current();
    if (a === 'reset') {
      clearTimeout(timer);
      dialog.close();
      history.length = 1;
      previous = start;
      duration = 0;
      sound.play('undo');
    } else if (s.won) return;
    else if (a === 'undo') {
      if (history.length === 1) return;
      previous = history.pop()!;
      duration = 190;
      sound.play('undo');
    } else if (a === 'step' || a === 'pin' || a === 'transfer') {
      const next = move(level, s, a);
      if (next === s) return;
      previous = s;
      history.push(next);
      duration = next.won ? 760 : a === 'pin' && !s.pin ? 120 : a === 'pin' ? 490 : 330;
      if (next.won) sound.play('win');
      else if (next.star !== s.star) sound.play('unlock');
      else if (next.host !== s.host) sound.play('echo');
      else if (a === 'pin') sound.play(s.pin ? 'bridge' : 'gate');
      else sound.play('step');
      if (next.won) {
        recordWin(level.id, next.turns, next.star ? 'spark' : undefined);
        timer = window.setTimeout(
          () => {
            if (!dialog.open) show(true);
          },
          reduced.matches ? 250 : 1060
        );
      }
    } else return;
    began = performance.now();
    sync();
    paint(began);
  }

  const shell = find('.br-shell');
  shell.addEventListener(
    'click',
    (e) => {
      if (!(e.target instanceof Element)) return;
      const b = e.target.closest<HTMLButtonElement>('[data-b]');
      if (!b || b.disabled) return;
      if (e.detail) b.blur();
      act(b.dataset.b!);
    },
    options
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (dialog.open || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
      if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
      const key = keys[e.code];
      if (!key) return;
      e.preventDefault();
      if (!e.repeat) act(key);
    },
    options
  );
  dialog.addEventListener(
    'cancel',
    (e) => {
      if (current().won) e.preventDefault();
    },
    options
  );
  reduced.addEventListener('change', () => paint(performance.now()), options);
  const resize = new ResizeObserver(() => {
    scene.resize();
    paint(performance.now());
  });
  resize.observe(frame);
  sync();
  paint(performance.now());
  raf = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    resize.disconnect();
    controller.abort();
    dialog.close();
  };
}
