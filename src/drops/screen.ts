import './screen.css';
import type { Sound } from '../audio/sound';
import { loadDropsBest, saveDropsBest } from '../ui/settings';
import { icon } from '../market/art';
import { DropGame, DANGER_TIME, HEIGHT, WIDTH } from './physics';
import { draw, badge, names, HEAD, type Flash } from './art';

const pause =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5V19M17 5V19" stroke="currentColor" stroke-linecap="round" stroke-width="4"/></svg>';
const btn = (action: string, title: string, art: string) =>
  `<button data-drop="${action}" aria-label="${title}" title="${title}">${art}</button>`;

export function mountDrops(root: HTMLElement, sound: Sound, back: () => void) {
  root.innerHTML = `<main class="dd">
    <div class="dd-stars"></div>
    <section class="dd-game">
    <header>${btn('back', '返回小游戏', icon('levels'))}
      <h1>影团团</h1>
      ${btn('sound', '音效', icon('sound'))}${btn('help', '玩法', icon('help'))}${btn('pause', '暂停', pause)}
    </header>
    <section class="dd-hud" aria-label="计分板">
      <div class="dd-score"><small>本局得分</small><b>0</b></div>
      <div class="dd-best"><small>最高分</small><b>0</b></div>
      <button class="dd-sweep" data-drop="sweep" aria-label="集三颗星消除最高的三个团子" disabled></button>
      <div class="dd-next"><small>下一对</small><canvas></canvas></div>
    </section>
    <div class="dd-jar">
      <canvas class="dd-canvas" width="720" height="1072" aria-label="拖动瞄准，松手投放，或按左右方向键和空格"></canvas>
      <div class="dd-alert" role="status" hidden></div>
    </div>
    <div class="dd-message" aria-live="polite"></div>
    <div class="dd-chain" aria-label="团子合成图鉴">${names.map((n, i) => `<canvas aria-label="${i + 1} 阶 ${n}" title="${i + 1} 阶 · ${n}"></canvas>`).join('')}</div>
    <dialog aria-labelledby="dd-title"></dialog>
    </section></main>`;
  const controller = new AbortController(),
    { signal } = controller;
  const get = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const gameCanvas = get<HTMLCanvasElement>('.dd-canvas'),
    c = gameCanvas.getContext('2d')!;
  const dialog = get<HTMLDialogElement>('dialog');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const next = get<HTMLCanvasElement>('.dd-next canvas');
  const badges = Array.from(root.querySelectorAll<HTMLCanvasElement>('.dd-chain canvas'));
  const bestLabel = get('.dd-best b'),
    score = get('.dd-score b'),
    message = get('.dd-message'),
    alert = get('.dd-alert');
  badges.forEach((canvas, i) => badge(canvas, i));
  const startingBest = loadDropsBest();
  let best = startingBest,
    personal = best,
    game = new DropGame(),
    aim = 104,
    pointer: number | undefined;
  let frame = 0,
    last = 0,
    cache = '',
    flashes: Flash[] = [];
  const muted = () => get('[data-drop="sound"]').setAttribute('aria-pressed', String(!sound.isMuted));
  muted();
  function hud() {
    const warning = game.warning > 0 ? Math.ceil((1 - game.warning) * DANGER_TIME * 10) : 0;
    const key = [
      game.score,
      game.current,
      game.next,
      game.highest,
      game.combo,
      game.stars,
      !!game.pending,
      game.ready,
      warning,
    ].join('/');
    if (cache === key) return;
    cache = key;
    const sweep = get<HTMLButtonElement>('.dd-sweep');
    sweep.disabled = game.stars < 3;
    sweep.textContent = game.stars === 3 ? '✦ 清场' : '★'.repeat(game.stars) + '☆'.repeat(3 - game.stars);
    bestLabel.textContent = String(best);
    score.textContent = String(game.score);
    const upcoming = game.ready ? game.next : game.current;
    badge(next, upcoming);
    next.setAttribute('aria-label', names[upcoming]);
    badges.forEach((canvas, i) => canvas.classList.toggle('seen', i <= game.highest));
    alert.hidden = !warning;
    if (warning) alert.textContent = '快合成！还剩 ' + (warning / 10).toFixed(1) + ' 秒';
    const streak = game.combo >= 2 && game.stars < 3;
    message.classList.toggle('streak', streak);
    message.textContent = streak
      ? '✦ ' + game.combo + ' 连击　得分 ×' + Math.min(8, game.combo) + ' ✦'
      : game.pending
        ? '影子即将落下…'
        : !game.ready
          ? '下一对准备中'
          : game.balls.length
            ? game.stars === 3
              ? '点清场，消除最高的三个团子'
              : (game.leftStar ? '左' : '右') + '侧金区合影得星 · 集三颗可清场'
            : '金边是你　·　紫边是影子';
  }
  function refresh() {
    draw(c, game, aim, flashes, quiet);
    hud();
  }
  function freeze() {
    cancelAnimationFrame(frame);
    pointer = undefined;
    last = 0;
  }
  function resume() {
    if (signal.aborted || game.over) return;
    dialog.close();
    freeze();
    refresh();
    frame = requestAnimationFrame(update);
  }
  function modal(kind: 'pause' | 'help' | 'quit' | 'over' | 'reset') {
    freeze();
    const action = (key: string, label: string, main = false) =>
      `<button data-drop="${key}" class="${main ? 'dd-main' : ''}">${label}</button>`;
    const title = {
      pause: '已暂停',
      help: '怎样合成',
      quit: '离开本局？',
      over: game.score > personal ? '新纪录！' : '团子满了',
      reset: '重新开局？',
    }[kind];
    const summary = `<p class="dd-total">${game.score} <small>分</small></p><p>最高 ${best} 分　·　最多 ${game.bestCombo} 连击</p>`;
    const help = `<p>左右拖动，松手投下金边团子。<b>0.65 秒</b>后，紫影会在左右对称的位置落下。</p>
      <p>同级团子碰到就升一阶。金紫合成得 <b>1.5 倍</b>分，1.3 秒内继续合成，连击倍率最高 8 倍。</p>
      <p>金色区域内金紫合成得 3 倍分和一颗星，亮区随之换边。集满三颗星可点「清场」消除最高的三个团子。</p>
      <p>两颗满阶星君相碰会一起消除。堆过虚线持续 2.5 秒才结束。</p>
      <small>也可以用 ← → 瞄准，空格投放，S 清场，P 暂停。</small>`;
    const hint = kind === 'over' ? '团子在警戒线上停留了 2.5 秒。' : '当前团子将清空，最高分会保留。';
    const content = kind === 'help' ? help : kind === 'pause' ? summary : summary + '<p>' + hint + '</p>';
    const controls =
      kind === 'over'
        ? action('leave', '小游戏') + action('restart', '再来一局', true)
        : kind === 'pause'
          ? action('back', '离开') + action('reset', '重来') + action('resume', '继续', true)
          : kind === 'help'
            ? action('resume', '知道了', true)
            : action('resume', '继续玩') +
              (kind === 'quit' ? action('leave', '离开', true) : action('restart', '重来', true));
    dialog.innerHTML = `<h2 id="dd-title">${title}</h2>${content}<div>${controls}</div>`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function update(now: number) {
    if (signal.aborted || dialog.open) return;
    const events = game.step(last ? Math.min(0.08, (now - last) / 1000) : 0);
    last = now;
    for (const e of events) {
      if (e.type === 'over' || e.type === 'shadow') continue;
      flashes.push({ event: e, time: game.time });
    }
    if (events.length) {
      if (game.score > best) {
        best = game.score;
        saveDropsBest(best);
      }
      const soundEvent = events.at(-1)!;
      sound.play(
        game.over
          ? 'collapse'
          : soundEvent.type === 'shadow'
            ? 'echo'
            : soundEvent.type === 'clear'
              ? 'win'
              : game.combo >= 2
                ? 'unlock'
                : 'gate'
      );
    }
    if (flashes.length) flashes = flashes.filter((f) => game.time - f.time < 0.86);
    refresh();
    if (game.over) {
      modal('over');
      return;
    }
    frame = requestAnimationFrame(update);
  }
  function drop() {
    if (!game.over && !dialog.open && game.drop(aim)) {
      sound.play('step');
      refresh();
    }
  }
  function action(name: string) {
    switch (name) {
      case 'sweep': {
        const removed = game.sweep();
        if (removed.length) {
          sound.play('unlock');
          for (const b of removed)
            flashes.push({
              time: game.time,
              event: { type: 'clear', level: b.level, x: b.x, y: b.y, combo: 0, points: 0, mixed: false },
            });
          refresh();
        }
        break;
      }
      case 'back':
        if (!game.balls.length) {
          back();
          return;
        }
        modal('quit');
        break;
      case 'leave':
        back();
        break;
      case 'restart':
        game = new DropGame();
        personal = best;
        cache = '';
        flashes = [];
        aim = 104;
        resume();
        break;
      case 'resume':
        resume();
        break;
      case 'sound':
        sound.setMuted(!sound.isMuted);
        muted();
        sound.play('tap');
        break;
      case 'pause':
      case 'reset':
      case 'help':
        modal(name);
        break;
    }
  }
  get('.dd').addEventListener(
    'click',
    (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('[data-drop]');
      if (!b || (dialog.open && !dialog.contains(b))) return;
      if (e.detail) b.blur();
      action(b.dataset.drop!);
    },
    { signal }
  );
  dialog.addEventListener(
    'cancel',
    (e) => {
      e.preventDefault();
      if (!game.over) resume();
    },
    { signal }
  );
  const point = (e: PointerEvent) => {
    const rect = gameCanvas.getBoundingClientRect();
    aim = game.clampX(((e.clientX - rect.left) / rect.width) * WIDTH);
  };
  gameCanvas.addEventListener(
    'pointerdown',
    (e) => {
      if (dialog.open || game.over || e.button !== 0 || !e.isPrimary || pointer !== undefined) return;
      pointer = e.pointerId;
      gameCanvas.setPointerCapture(pointer);
      point(e);
      sound.unlock();
    },
    { signal }
  );
  gameCanvas.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId === pointer || (e.pointerType === 'mouse' && pointer === undefined)) point(e);
    },
    { signal }
  );
  gameCanvas.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerId !== pointer) return;
      pointer = undefined;
      point(e);
      const r = gameCanvas.getBoundingClientRect();
      if (
        e.clientY >= r.top - 12 &&
        e.clientY <= r.bottom + 12 &&
        e.clientX >= r.left - 22 &&
        e.clientX <= r.right + 22
      )
        drop();
    },
    { signal }
  );
  const cancel = () => {
    pointer = undefined;
  };
  gameCanvas.addEventListener('pointercancel', cancel, { signal });
  gameCanvas.addEventListener('lostpointercapture', cancel, { signal });
  gameCanvas.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || game.over || e.isComposing) return;
      if (e.code === 'KeyP' && !e.repeat) {
        if (dialog.open) resume();
        else modal('pause');
        e.preventDefault();
        return;
      }
      if (dialog.open) return;
      if (e.code === 'KeyS' && !e.repeat) action('sweep');
      else if (e.code === 'Escape') modal('pause');
      else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight')
        aim = game.clampX(aim + (e.code === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 3 : 10));
      else if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
        if (!e.repeat) drop();
      } else return;
      e.preventDefault();
    },
    { signal }
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden && !dialog.open && !game.over && game.balls.length) modal('pause');
      last = 0;
    },
    { signal }
  );
  gameCanvas.width = WIDTH * Math.min(3, Math.max(2, Math.ceil(devicePixelRatio)));
  gameCanvas.height = ((HEIGHT + HEAD) * gameCanvas.width) / WIDTH;
  resume();
  return () => {
    controller.abort();
    freeze();
    dialog.close();
  };
}
