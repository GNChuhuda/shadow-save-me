import './theater.css';
import type { Sound } from '../audio/sound';
import { loadTrailEnabled, recordWin, saveTrailEnabled } from '../ui/settings';
import { HEIGHT, HZ, MAX_TICKS, Theater } from './engine';
import type { TheaterLevel } from './levels';
import { markup, prompt } from './panel';
import { createScene } from './scene';
import { atWindow, EAST, UP_TICKS, WEST } from './pass';
import { DROP } from './storm';
import { onCrest, missedGoal } from './concert';
import { previewHint } from './prism';

interface Callbacks {
  menu: () => void;
  levels: () => void;
  next?: () => void;
}

const keys: Record<string, string> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  KeyF: 'wind',
  KeyZ: 'rewind',
  KeyQ: 'join',
  KeyE: 'save',
  KeyC: 'edit',
  KeyR: 'retry',
  KeyH: 'help',
  Escape: 'pause',
  KeyP: 'pause',
};

export function mountTheater(
  root: HTMLElement,
  level: TheaterLevel,
  sound: Sound,
  actions: Callbacks
): () => void {
  root.innerHTML = markup(level, !!actions.next);
  const game = new Theater(level);
  const find = <T extends HTMLElement = HTMLElement>(query: string) => root.querySelector<T>(query)!;
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-act]'));
  const controls = new Map(buttons.map((el) => [el.dataset.act!, el]));
  const btn = (name: string) => controls.get(name)!;
  const dialog = find<HTMLDialogElement>('dialog');
  const canvas = find<HTMLCanvasElement>('canvas');
  const screen = find('.th-screen');
  const draw = createScene(canvas, game);
  const abort = new AbortController();
  const stages = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-prism]'));
  let preview = 0;
  const options = { signal: abort.signal };
  const held = new Map<string, string>();
  const hint = find('.th-prompt');
  const live = find('.th-live');
  const stateName = find('.th-live span');
  const timer = find('time');
  const rail = [...root.querySelectorAll<HTMLElement>('.th-lines i')];
  const marker = find('.th-lines em');
  const counter = find('.th-count b');
  const spark = find('.th-spark');
  const starCount = find('.th-spark span');
  let jump = false,
    play = false,
    toss = false,
    wind = false,
    trail = loadTrailEnabled();
  let replay: number | null = null;
  let slow = false;
  let message = '',
    messageUntil = 0,
    winDelay = 0;
  let raf = 0,
    last = performance.now(),
    acc = 0,
    seconds = 0;
  const down = (act: string) => [...held.values()].includes(act);
  const flash = () => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      find('.th-flash').animate(
        [{ boxShadow: 'inset 0 0 100px #aeeaffbc' }, { boxShadow: 'inset 0 0 0 #b7e3ff00' }],
        380
      );
  };
  function tell(msg: string, duration = 1.55) {
    message = msg;
    messageUntil = seconds + duration;
  }
  function release() {
    held.clear();
    jump = wind = toss = play = false;
    root.querySelectorAll('.th-pad .active').forEach((el) => el.classList.remove('active'));
  }
  function show(kind: 'pause' | 'help' | 'win') {
    release();
    const won = kind === 'win';
    find('dialog h2').textContent = won ? '演出成功' : kind === 'pause' ? '已暂停' : '怎么玩';
    find('.th-rules').hidden = kind !== 'help';
    find('.th-result').hidden = !won;
    find('.th-result').textContent =
      `${game.takes.length} 道影子　·　${(game.tick / HZ).toFixed(1)} 秒　·　${game.frame.spark ? '★ 已摘星' : '☆ 未摘星'}`;
    btn('resume').hidden = won;
    btn('next').hidden = btn('replay').hidden = !won;
    dialog.showModal();
    // A short landscape viewport otherwise scrolls to the focused footer button.
    if (kind === 'help') {
      find('dialog h2').focus({ preventScroll: true });
      dialog.scrollTop = 0;
    }
  }
  function close() {
    dialog.close();
    last = performance.now();
    acc = 0;
  }
  function sync() {
    for (const [key, value] of [
      ['sound', !sound.isMuted],
      ['music', !sound.music.isMuted],
      ['trail', trail],
    ] as const)
      btn(key).setAttribute('aria-pressed', String(value));
  }
  function act(action: string) {
    if (action === 'back') return actions.levels();
    if (action === 'home') return actions.menu();
    if (action === 'next') {
      close();
      return (actions.next ?? actions.levels)();
    }
    if (action === 'resume') return close();
    if (action === 'reset') {
      preview = 0;
      close();
      game.reset();
      replay = null;
      winDelay = messageUntil = 0;
      sound.play('undo');
      return;
    }
    if (action === 'replay') {
      close();
      replay = 0;
      return;
    }
    if (dialog.open) return;
    if (action === 'slow' && level.motion) {
      slow = !slow;
    } else if (action === 'trail') saveTrailEnabled((trail = !trail));
    else if (action === 'sound') sound.setMuted(!sound.isMuted);
    else if (action === 'music') sound.music.setMuted(!sound.music.isMuted);
    else if (action === 'pause' || action === 'help') {
      if (game.frame.won) {
        replay = null;
        winDelay = 0;
        show('win');
      } else show(action);
      return;
    } else {
      if (game.frame.won) return;
      if (action === 'jump') {
        jump = true;
        return;
      }
      if (action === 'toss') {
        toss = true;
        return;
      }
      if (action === 'wind' && level.crate) {
        wind = true;
        return;
      }
      if (action === 'retry') {
        preview = 0;
        game.retry();
        tell('已回到起点，保留所有影子');
      } else if (action === 'save') {
        if (level.concert && game.takes.length && !game.tick) {
          play = true;
          messageUntil = 0;
          return;
        }
        if (!game.rehearsed && !game.takes.length) {
          tell(prompt(game));
          return;
        }
        if (!game.save()) {
          tell(game.takes.length === level.slots ? '影子已满，可点「改录」调整上一段' : '移动后站稳再留影');
          return;
        }
        messageUntil = 0;
      } else if (action === 'edit') {
        if (!game.editLast()) return;
        tell('回到上一段末尾，可移动或倒带后重新留影');
      } else if (action === 'join') {
        if (!game.join()) return;
        messageUntil = 0;
      } else return;
      release();
      flash();
      sound.play(action === 'save' || action === 'join' ? 'echo' : 'undo');
      return;
    }
    sync();
    sound.play('tap');
  }

  function press(token: string, action: string) {
    if (level.motion === 'storm' && !game.tick) void sound.prepareStorm();
    if (action === 'left' || action === 'right' || action === 'rewind') {
      if (game.frame.won) return;
      held.set(token, action);
      btn(action).classList.add('active');
      if (action === 'rewind') sound.play('undo');
    } else act(action);
  }
  function lift(token: string) {
    const action = held.get(token);
    held.delete(token);
    if (action && !down(action)) btn(action).classList.remove('active');
  }
  // Safari can start text selection independently of pointer capture. Only
  // suppress native touch handling on controls driven directly by pointerdown.
  // Leave click-based controls (save, join, etc.) and keyboard focus intact.
  const preventNative = (e: Event) => {
    if (e.cancelable) e.preventDefault();
  };
  const pad = find('.th-pad');
  pad.addEventListener('selectstart', preventNative);
  pad.addEventListener('dragstart', preventNative);
  const releasePointer = (e: PointerEvent) => lift(String(e.pointerId));
  for (const [i, button] of stages.entries()) {
    button.addEventListener('click', (e) => {
      if (game.tick || replay !== null || dialog.open) return;
      if (e.detail) button.blur();
      preview = preview === i ? 0 : i;
      messageUntil = 0;
      sound.play('tap');
      render();
    });
  }
  for (const button of buttons) {
    const action = button.dataset.act!;
    if (['left', 'right', 'rewind', 'jump', 'wind', 'toss'].includes(action)) {
      button.addEventListener('touchstart', preventNative, { passive: false });
      button.addEventListener('pointerdown', (e) => {
        if (button.disabled || e.button !== 0) return;
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        press(String(e.pointerId), action);
      });
      button.addEventListener('pointerup', releasePointer);
      button.addEventListener('pointercancel', releasePointer);
      button.addEventListener('lostpointercapture', releasePointer);
      button.addEventListener('click', (e) => {
        if (e.detail === 0) act(action);
      });
    } else button.addEventListener('click', () => act(action));
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (dialog.open || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
      if (
        e.code === 'Space' &&
        e.target instanceof HTMLElement &&
        e.target.matches('[data-prism]:focus-visible')
      )
        return;
      const action =
        e.code === 'KeyF' && level.motion === 'pass'
          ? 'toss'
          : e.code === 'KeyQ' && level.motion
            ? 'slow'
            : e.code === 'KeyE' && level.motion === 'lift' && game.canJoin
              ? 'join'
              : keys[e.code];
      if (!action) return;
      e.preventDefault();
      if (!e.repeat) press(e.code, action);
    },
    options
  );
  window.addEventListener('keyup', (e) => lift(e.code), options);
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    if (!game.frame.won) close();
  });
  function suspend() {
    release();
    if (!dialog.open && game.tick && !game.frame.won) show('pause');
  }
  window.addEventListener('blur', suspend, options);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) suspend();
    },
    options
  );
  find('.th-shell').addEventListener('contextmenu', preventNative);

  function step() {
    if (replay !== null) {
      if (replay < game.tick) replay++;
      else {
        replay = null;
        show('win');
      }
      return;
    }
    if (game.frame.won) {
      if (winDelay > 0 && --winDelay === 0) show('win');
      return;
    }
    if (down('rewind')) {
      game.rewind(3);
      jump = wind = toss = play = false;
      messageUntil = 0;
      return;
    }
    const before = game.frame;
    const left = down('left'),
      right = down('right');
    const moved = game.step({ move: left === right ? 0 : left ? -1 : 1, jump, wind, toss, play });
    jump = wind = toss = play = false;
    if (!moved) return;
    const f = game.frame;
    if (f.won) {
      release();
      recordWin(level.id, game.takes.length, f.spark ? 'spark' : undefined);
      sound.play('win');
      winDelay = 33;
    } else if (f.actor.y > HEIGHT + 58) {
      game.recover();
      release();
      flash();
      tell('已回到安全位置，调整起跳点再试');
      sound.play('undo');
    } else if (f.failed) {
      if (!before.failed) {
        release();
        messageUntil = 0;
        if (f.storm?.strike?.target === 'bridge') sound.shatter();
        else sound.play(f.storm ? 'collapse' : 'blocked');
      }
    } else if (missedGoal(level, f) && !missedGoal(level, before)) {
      messageUntil = 0;
      sound.play('blocked');
    } else if (f.performance?.offKey && !before.performance?.offKey) sound.play('blocked');
    else if (f.performance && f.performance.note !== before.performance?.note)
      sound.play(level.concert?.kind === 'prism' && f.performance.note === 1 ? 'bridge' : 'unlock');
    else if (f.performance?.open.some((v, i) => v && !before.performance?.open[i])) sound.play('gate');
    else if (f.performance?.deck?.solid && !before.performance?.deck?.solid) sound.play('bridge');
    else if (f.pass?.toss || (f.pass?.phase === 'down' && before.pass?.phase !== 'down')) sound.play('echo');
    else if (f.pass && f.pass.phase !== before.pass?.phase)
      sound.play(f.pass.phase === 'caught' ? 'unlock' : 'gate');
    else if (f.storm?.glassAge === 0) sound.shatter();
    else if (f.storm?.strike) sound.play(f.storm.practice ? 'echo' : 'collapse');
    else if (f.storm?.boxAge === DROP && before.storm?.boxAge === DROP - 1) sound.play('bridge');
    else if (f.storm?.core && !before.storm?.core) sound.play('unlock');
    else if (f.cable !== undefined && before.cable === undefined) sound.play('bridge');
    else if (f.spark && !before.spark) sound.play('unlock');
    else if (f.effect === 'lift') sound.play('gate');
    else if (f.effect === 'bounce') sound.play('echo');
    else if (f.ride !== undefined && f.effect === 'land') sound.play('echo');
    else if (f.effect === 'blast') sound.play('gate');
    else if (f.effect === 'jump' || f.effect === 'land') sound.play('step');
    else if (f.effect === 'wind') sound.play('tap');
  }
  const set = (el: HTMLElement, value: string) => {
    if (el.textContent !== value) el.textContent = value;
  };
  function render() {
    const tick = replay ?? game.tick;
    const f = game.history[tick];
    const n = game.takes.length;
    const reverse = down('rewind');
    const full = tick === MAX_TICKS;
    const busy = game.frame.won;
    if (stages.length) {
      const locked = !!tick || busy || reverse;
      if (locked) preview = 0;
      screen.classList.toggle('prism-preview', !!preview);
      const selected = preview || f.performance!.note;
      for (const [i, button] of stages.entries()) {
        if (button.disabled !== locked) button.disabled = locked;
        const pressed = String(i === selected);
        if (button.getAttribute('aria-pressed') !== pressed) button.setAttribute('aria-pressed', pressed);
      }
    }
    draw(tick, seconds, reverse, trail, preview);
    live.classList.toggle('active', !busy && !!tick && !reverse && !f.failed);
    set(
      stateName,
      replay !== null
        ? '回放'
        : busy
          ? '抵达'
          : reverse
            ? '倒带'
            : f.failed
              ? '失误'
              : f.performance
                ? f.performance.practice
                  ? n
                    ? '紫影'
                    : '蓝影'
                  : '演出'
                : f.pass?.phase === 'practice' || f.storm?.practice
                  ? '排练'
                  : !tick
                    ? '待机'
                    : full
                      ? '已录满'
                      : '录制中'
    );
    set(timer, (tick / HZ).toFixed(1) + ' s');
    set(counter, n + ' / ' + level.slots);
    const duration = Math.max(8 * HZ, game.tick, ...game.takes.map((t) => t.length - 1));
    for (const [i, bar] of rail.entries()) {
      const span = i === level.slots ? tick : (game.takes[i]?.length ?? 1) - 1;
      bar.style.width = (100 * span) / duration + '%';
    }
    marker.style.left = (100 * tick) / duration + '%';
    set(starCount, f.spark ? '1 / 1' : '0 / 1');
    spark.classList.toggle('lit', f.spark);
    if (!level.motion) btn('join').disabled = busy || !game.canJoin;
    else {
      btn('slow').setAttribute('aria-pressed', String(slow));
      if (level.motion === 'lift') {
        btn('join').hidden = !game.canJoin;
        btn('save').hidden = game.canJoin;
      }
      const canToss =
        f.pass &&
        (f.pass.phase === 'practice'
          ? f.pass.ready && !f.pass.rehearsed && atWindow(f.actor, WEST)
          : f.pass.phase === 'held' &&
            atWindow(f.actor, EAST) &&
            !!game.takes[0]?.[tick + UP_TICKS]?.pass?.stay);
      if (f.pass) btn('toss').classList.toggle('ready', !!canToss);
      hint.classList.toggle('cue', !busy && !reverse && (!!canToss || game.timeToJump() || onCrest(f)));
      hint.classList.toggle(
        'danger',
        !busy &&
          !reverse &&
          (!!f.failed ||
            missedGoal(level, f) ||
            !!f.performance?.offKey ||
            (!!f.storm?.warning && !f.storm.practice))
      );
    }
    const start = !!level.concert && !!n && !tick;
    if (level.concert) {
      const title = start ? (n === level.slots ? '开演' : '跟录') : '留影';
      const record = btn('save');
      set(record.querySelector('span')!, title);
      if (record.getAttribute('aria-label') !== title) {
        record.setAttribute('aria-label', title);
        record.title = title + ' · E';
      }
    }
    btn('save').disabled =
      busy || (!start && (n >= level.slots || !tick || !f.actor.grounded || !game.rehearsed));
    btn('edit').disabled = busy || !n;
    btn('retry').disabled = busy || !tick;
    btn('rewind').disabled = busy || (!tick && !reverse);
    if (level.crate) btn('wind').setAttribute('aria-pressed', String(f.actor.wind));
    set(
      hint,
      replay !== null
        ? '通关回放　·　按暂停结束回放'
        : busy
          ? '已抵达时空环'
          : reverse
            ? '松开即可从这里继续'
            : full
              ? '本段已满，留影、倒带或重试'
              : preview
                ? previewHint(preview)
                : seconds < messageUntil
                  ? message
                  : prompt(game)
    );
  }
  function loop(now: number) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (!dialog.open) {
      acc += slow && !game.frame.won ? dt * 0.5 : dt;
      seconds += dt;
      while (acc >= 1 / HZ && !dialog.open) {
        step();
        acc -= 1 / HZ;
      }
      render();
    }
    raf = requestAnimationFrame(loop);
  }
  sync();
  render();
  raf = requestAnimationFrame(loop);
  return () => {
    abort.abort();
    cancelAnimationFrame(raf);
    if (dialog.open) dialog.close();
  };
}
