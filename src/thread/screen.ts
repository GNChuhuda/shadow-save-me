import './screen.css';
import { Pond, HEIGHT, WIDTH, TANK, type Pulse } from './pond';
import { painter } from './art';
import { icon } from '../market/art';
import type { Sound } from '../audio/sound';
import { loadThreadBest, saveThreadBest } from '../ui/settings';

const pauseIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5V19M16 5V19" stroke="currentColor" stroke-linecap="round" stroke-width="4"/></svg>';
const control = (key: string, label: string, art: string) =>
  `<button data-pond="${key}" title="${label}" aria-label="${label}">${art}</button>`;
type Panel = 'pause' | 'help' | 'quit' | 'over';

export function mountThread(root: HTMLElement, sound: Sound, back: () => void) {
  root.innerHTML = `<main class="pond"><section class="pond-game">
    <header>${control('back', '小游戏', icon('levels'))}<h1>缝光</h1>
      ${control('sound', '音效', icon('sound'))}
      ${control('help', '玩法', icon('help'))}
      ${control('pause', '暂停', pauseIcon)}
    </header>
    <section class="pond-hud" aria-label="成绩">
      <div><span>得分</span><b data-score>0</b></div>
      <div><span>最高分</span><b data-best>0</b></div>
      <div class="pond-streak"><span>连捕</span><b data-combo>0</b><em>×1</em><i></i></div>
    </section>
    <div class="pond-meter">
      <span>流光</span><div role="meter" aria-label="剩余流光" aria-valuemin="0" aria-valuemax="${TANK}"><i></i></div>
      <strong></strong>
    </div>
    <div class="pond-lake"><canvas aria-label="拖动金鱼，用实线扫萤火，用虚线围住莲花。也可按方向键移动。"></canvas></div>
    <footer><span class="pond-tip"></span><span class="pond-lotus">✿ <b>0</b></span></footer>
    <dialog aria-labelledby="pond-title"></dialog>
  </section></main>`;
  const controller = new AbortController(),
    { signal } = controller;
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const canvas = get<HTMLCanvasElement>('canvas'),
    dialog = get<HTMLDialogElement>('dialog');
  const paint = painter(canvas, matchMedia('(prefers-reduced-motion: reduce)').matches);
  const muted = () => get('[data-pond="sound"]').setAttribute('aria-pressed', String(!sound.isMuted));
  muted();
  let game = new Pond(),
    best = loadThreadBest(),
    record = best,
    frame = 0,
    clock = 0,
    last = 0,
    latest: Pulse | undefined;
  let pulses: Pulse[] = [],
    pointer: number | undefined;
  const keys = new Set<string>();
  const score = get('[data-score]'),
    bestText = get('[data-best]'),
    combo = get('[data-combo]'),
    multiple = get('.pond-streak em');
  const meter = get('[role=meter]'),
    fill = get('.pond-meter i'),
    time = get('.pond-meter strong'),
    count = get('.pond-lotus b');
  const tip = get('.pond-tip'),
    streak = get('.pond-streak i');
  const set = (el: HTMLElement, text: string | number) => {
    const str = String(text);
    if (el.textContent !== str) el.textContent = str;
  };
  function clue() {
    if (!game.active) return '金鱼先行 · 影鱼晚 1.6 秒';
    if (latest && game.time - latest.time < 1.65) {
      if (latest.kind === 'sync') return '双鱼归位 · 流光 +8';
      if (latest.kind === 'ink') return '碰刺 −3 · 连捕中断';
      if (latest.kind === 'knot') return '结莲成功 · 流光 +6，墨刺消散';
    }
    if (game.lights.some((o) => o.kind === 'ink' && game.time - o.born < 1.6))
      return '避开红刺 · 停下可收线';
    if (game.tier > 0 && game.time - game.tier * 25 < 2.6)
      return '第 ' + (game.tier + 1) + ' 段 · 萤火与墨刺加速';
    if (game.rings)
      return game.arrival === undefined ? '先穿紫环，再游进金环' : '金鱼停在金环，等影鱼入紫环';
    if (game.time < 3 && !game.caught) return '让亮线穿过金萤';
    if (game.blooming && !game.knots) return '沿粉圈画一圈 · 回到水痕上';
    if (game.energy < 8) return '扫萤续光 · 绕莲多补 6 点';
    if (game.combo >= 3) return '连捕 ' + game.combo + ' 只 · 继续扫萤';
    return game.blooming ? '画圈围莲 · 清刺续光' : '金萤补充流光 · 虚线预告影鱼';
  }
  function refresh() {
    set(score, game.score);
    set(bestText, best);
    set(combo, game.combo);
    set(multiple, '×' + game.multiplier);
    set(count, game.knots);
    set(tip, clue());
    set(time, Math.ceil(game.energy));
    meter.setAttribute('aria-valuenow', String(Math.ceil(game.energy)));
    meter.classList.toggle('low', game.energy <= 7);
    fill.style.transform = 'scaleX(' + game.energy / TANK + ')';
    streak.style.transform = 'scaleX(' + game.grace / 2.6 + ')';
    paint(game, pulses, clock);
  }
  function freeze() {
    cancelAnimationFrame(frame);
    keys.clear();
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
  function panel(kind: Panel) {
    freeze();
    const title = {
      help: '缝光怎么玩',
      pause: '湖面已暂停',
      quit: '离开本局？',
      over: game.score > record ? '新纪录！' : '流光散尽',
    }[kind];
    const action = (key: string, label: string) => `<button data-pond="${key}">${label}</button>`;
    const summary = `<strong>${game.score} 分</strong><p>第 ${game.tier + 1} 段　·　双鱼归位 ${game.syncs} 次<br>捕萤 ${game.caught} 只　·　结莲 ${game.knots} 朵<br>最长连捕 ${game.bestCombo} 只　·　纪录 ${best} 分</p>`;
    const help = `<p>拖动金鱼，紫鱼会重游 <b>1.6 秒前</b>的水痕。两鱼间的<b>亮线</b>扫过金萤就能得分和补充流光。线太短时无法捕萤。</p>
      <p><b>画圈围莲</b>　趁虚线还在，围着粉莲画一圈，回到自己的水痕上。成功补 6 点流光并清除红刺。</p>
      <p><b>双鱼归位</b>　先经过紫环，接着在金环里等影鱼。两鱼同时入环补 8 点。十秒内没赶上也能继续。</p>
      <p><b>红刺</b>亮满一圈才生效。亮线碰刺会扣 3 点并断连，停下可等影鱼靠拢。</p>
      <p>2.6 秒内接着捕萤，连捕倍率最高 6 倍。每 25 秒提升一段，最多六段。流光耗尽时结算。</p><small>方向键或 WASD 移动，P 暂停。</small>`;
    const content =
      kind === 'help'
        ? help
        : summary + (kind === 'quit' ? '<small>本局会结束，最高分已保留。</small>' : '');
    const controls =
      kind === 'help'
        ? action('resume', '知道了')
        : kind === 'over'
          ? action('leave', '小游戏') + action('restart', '再游一局')
          : kind === 'quit'
            ? action('leave', '离开') + action('resume', '继续玩')
            : action('quit', '离开') + action('restart', '重来') + action('resume', '继续');
    dialog.innerHTML = `<h2 id="pond-title">${title}</h2>${content}<nav>${controls}</nav>`;
    dialog.scrollTop = 0;
    if (!dialog.open) dialog.showModal();
  }
  function update(now: number) {
    if (signal.aborted || dialog.open) return;
    const dt = last ? Math.min(0.085, (now - last) / 1000) : 0;
    last = now;
    clock += dt;
    const dx = Number(keys.has('right')) - Number(keys.has('left')),
      dy = Number(keys.has('down')) - Number(keys.has('up'));
    if (dx || dy) game.steer(game.head.x + dx * 42, game.head.y + dy * 42);
    const events = game.step(dt);
    if (events.length) {
      if (game.score > best) {
        best = game.score;
        saveThreadBest(best);
      }
      pulses.push(...events);
      const focus = events.find((e) => e.kind !== 'firefly') ?? events[0];
      if (focus.kind !== 'firefly') latest = focus;
      sound.play(
        focus.kind === 'ink'
          ? 'blocked'
          : focus.kind === 'knot' || focus.kind === 'sync'
            ? 'unlock'
            : game.combo % 4 === 0
              ? 'echo'
              : 'gate'
      );
    }
    pulses = pulses.filter((e) => game.time - e.time < 0.9);
    refresh();
    if (game.over) {
      sound.play('collapse');
      panel('over');
      return;
    }
    frame = requestAnimationFrame(update);
  }

  get('.pond').addEventListener(
    'click',
    (e) => {
      const btn = (e.target as Element).closest<HTMLButtonElement>('[data-pond]');
      if (!btn || (dialog.open && !dialog.contains(btn))) return;
      if (e.detail) btn.blur();
      sound.unlock();
      switch (btn.dataset.pond) {
        case 'sound':
          sound.setMuted(!sound.isMuted);
          muted();
          sound.play('tap');
          break;
        case 'back':
        case 'quit':
          if (game.active) panel('quit');
          else back();
          break;
        case 'pause':
          panel('pause');
          break;
        case 'help':
          panel('help');
          break;
        case 'leave':
          back();
          break;
        case 'resume':
          resume();
          break;
        case 'restart':
          game = new Pond();
          record = best;
          pulses = [];
          latest = undefined;
          resume();
          break;
      }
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
  const steer = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    game.steer(((e.clientX - r.left) * WIDTH) / r.width, ((e.clientY - r.top) * HEIGHT) / r.height);
  };
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || pointer !== undefined || e.button !== 0 || dialog.open) return;
      sound.unlock();
      keys.clear();
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
      steer(e);
    },
    { signal }
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (pointer === e.pointerId) steer(e);
    },
    { signal }
  );
  const end = (e: PointerEvent) => {
    if (e.pointerId === pointer) pointer = undefined;
  };
  canvas.addEventListener('pointerup', end, { signal });
  canvas.addEventListener('pointercancel', end, { signal });
  canvas.addEventListener('lostpointercapture', end, { signal });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  const dir: Record<string, string> = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
  };
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.metaKey || e.altKey || e.ctrlKey || e.isComposing || game.over) return;
      if (e.code === 'KeyP' && !e.repeat) {
        e.preventDefault();
        if (dialog.open) resume();
        else panel('pause');
      } else if (!dialog.open && dir[e.code]) {
        e.preventDefault();
        keys.add(dir[e.code]);
        if (!e.repeat) sound.unlock();
      } else if (!dialog.open && e.code === 'Escape') panel('pause');
    },
    { signal }
  );
  window.addEventListener(
    'keyup',
    (e) => {
      if (dir[e.code] && keys.delete(dir[e.code]) && !keys.size && pointer === undefined)
        game.target = { ...game.head };
    },
    { signal }
  );
  const blur = () => {
    keys.clear();
    if (!game.over && game.active && !dialog.open) panel('pause');
  };
  window.addEventListener('blur', blur, { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) blur();
      last = 0;
    },
    { signal }
  );
  resume();
  return () => {
    controller.abort();
    freeze();
    dialog.close();
  };
}
