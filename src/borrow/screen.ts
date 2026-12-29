import './borrow.css';
import { bossMeter, chapterStats, updateBossMeter } from './finaleHud';
import { damageHistory, damageHud, damageTip, mountDamageHud } from './damageHud';
import { bossWarnings } from './bossWarnings';
import { fieldWarnings, type CombatWarning } from './fieldWarnings';
import { fieldHistory, fieldRules } from './fieldHistory';
import {
  busy,
  cutPoint,
  finaleStar,
  finishing,
  goldReady,
  huntGuide,
  nearSeal,
  progressLeft,
  retryStage,
  titles,
} from './finale';
import type { Duel } from './engine';
import type { Sound } from '../audio/sound';
import { loadTrailEnabled, saveTrailEnabled, recordWin } from '../ui/settings';
import { act, advance, createDuel, hint, seconds, targets, type Effect } from './engine';
import type { BorrowLevel } from './levels';
import { createCanvas } from './scene';
import { contestCollects } from './contest';
import { canLure } from './deception';
import { windup } from './relay';
import { coversWolf, netCenter, turnCue, waitingForDodge, wallTime } from './weave';

const icons = {
  special: 'M3 7H21L16 2M21 17H3L8 22',
  ghost: 'M3 18Q6 15 4 10L4 4L9 7Q12 6 15 7L20 4L20 11Q18 16 21 19L16 17L12 20L8 17Z M10 11V13 M15 11V13',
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
  wall: 'M3 3V21M21 3V21M3 6H21M3 12H21M3 18H21M9 6V12M15 12V18',
  net: 'M12 2L22 12L12 22L2 12ZM7 7L17 17M7 17L17 7M12 2V22M2 12H22',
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
  KeyQ: 'special',
  ArrowRight: 'special',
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
  break: 'collapse',
};
const marks = (life: number) => '<i></i>'.repeat(life);
function weaveHelp(defend: boolean) {
  return `<p>${icon('wall')}开局已钉住。白燕沿实线织墙，维持 ${wallTime} 秒。重织会替换旧墙。</p>
   <p>${icon('special')}换金乌会自动钉住。让金线穿过青墙，菱形就是网的范围。</p>
   <p>${icon('turn')}折返扫回落点，变青后收网撤墙。开启轨迹可提示折返时机。</p>
   ${
     defend
       ? `<p>${icon('ghost')}首末波白狐回跳，留墙挡狼。第二波狐直扑，先捉狐，再换白燕折返补墙。连守同侧会引来佯攻。</p>
        <p>${icon('star')}守过三波，保全三灯可摘星。</p>`
       : `<p>${icon('net')}首波可提前放网。第二波起，狼撞墙破甲，遇网会回跳。末波两只狼先后回跳。</p>
        <p>${icon('star')}重试只追漏网的狼。第三波一网双擒可摘星。</p>`
   }
  `;
}

function finaleDialog(s: Duel, kind: 'pause' | 'help' | 'result', star: boolean, page = s.finale!.phase) {
  const f = s.finale!,
    won = s.mode === 'win',
    result = kind === 'result',
    help = kind === 'help';
  const title = help
    ? titles[page] + '玩法'
    : !result
      ? '已暂停'
      : won
        ? f.phase
          ? '无相已破'
          : '借刃破阵'
        : s.life
          ? '灯火尽灭'
          : '生命耗尽';
  const detail = [
    [
      '白线横切狼的路线时织墙。墙只能拦狼，红线倒数三秒后才会斩下。',
      '随鸟飞离红线，至少保住一盏灯。遇到白狐时，织墙后等一拍再折返，用虚影引它上红线。',
      '狐狼同来时，织墙后先换金乌再折返。菱形罩住它们时收网，撤墙后影斩仍会落下。',
    ],
    [
      '钉住小影等红爪锁定，织墙飞出红圈。让三秒后的影斩击中落地的巨爪，破甲三次。',
      '紫色虚爪只会重新锁定。飞羽瞄准白燕，鸟旁亮起红色叹号时折返。',
    ],
    [
      '白燕拔钉击中携火狼，金乌接火。红爪挡路时折返，接住后飞到暗灯旁点亮。',
      '青灯封狼，金灯驱狐，赤灯阻止吞火。狼扑灭灯台只影响点灯进度。',
    ],
    [
      '织墙三秒后，分身在对面斩下并留下黑墙。换金乌让金线穿墙，折返诱核心入网。',
      '收网缚住核心后，换白燕让白线穿过它，再拔钉。缚住期间暗月倒数暂停。',
    ],
  ][page];
  const rules = [
    '紫狼冲出右门、红线斩中小影、巨眼倒数归零，各扣 1 点。每波首次倒数 9 秒，之后每次 4.6 秒。灯灭不扣血，全灭则失败。',
    '巨爪抓到小影、红线斩中小影（含两端）、飞羽击中白燕，各扣 1 点。',
    '灵火落地、被白狐截走或被无相吞掉，各扣 1 点。夺火限时 12 秒，接火后点灯限时 9 秒。超时扣 1 点，之后每 6 秒再扣 1 点。',
    '镜斩命中、落入紫网、核心反震或暗月侵蚀各扣 1 点。黑墙在场时别用白线穿过未缚核心。暗月首次倒数 13.5 秒，之后每次 9 秒。',
  ];
  const tabs =
    help && f.phase
      ? '<nav class="br-stages" aria-label="查看各阶段玩法">' +
        [1, 2, 3]
          .map((n) => `<button data-b="stage-${n}" aria-pressed="${n === page}">第 ${n} 阶段</button>`)
          .join('') +
        '</nav>'
      : '';
  const summary = f.phase
    ? '第 ' + f.phase + ' 阶段 · ' + titles[f.phase]
    : '第 ' + f.wave + ' 波 · 余灯 ' + f.lights.filter((l) => l.out === null).length;
  const starGoal = f.phase ? '从头连续无伤通关' : '末波一斩双破';
  const primary = (key: string, text: string) =>
    '<button data-b="' + key + '" class="br-main">' + text + '</button>';
  const retry =
    f.phase > 1 && !won ? '<button data-b="checkpoint" class="br-main">本阶段重试</button>' : '';
  return (
    '<small>第三章 · 借影　/　' +
    s.level.number +
    '　' +
    s.level.name +
    '</small><h2 id="br-title">' +
    title +
    '</h2>' +
    tabs +
    (help
      ? detail.map((v, i) => '<p>' + icon((['pin', 'turn', 'hit'] as const)[i]) + v + '</p>').join('') +
        '<p class="br-hunt-rules">' +
        rules[page] +
        '</p>' +
        '<p>' +
        icon('star') +
        starGoal +
        '可摘星。</p>'
      : result
        ? '<p>' +
          seconds(s) +
          ' 秒　·　' +
          (won ? (star ? '★ ' : '☆ ') + starGoal : summary) +
          '</p>' +
          (won ? (f.phase ? chapterStats() : '') : '<p>' + damageTip(s, f) + '</p>')
        : '<p>' + summary + '　·　' + Math.floor(s.time) + ' 秒</p>') +
    (help ? '' : damageHistory(f)) +
    '<div>' +
    (result
      ? '<button data-b="levels">选关</button>' +
        (won || retry ? '<button data-b="reset">从头挑战</button>' : primary('reset', '再来一次')) +
        (won ? (f.phase ? primary('menu', '返回主菜单') : primary('next', '挑战无相')) : retry)
      : (help
          ? f.phase === 0
            ? '<button data-b="guide">看演示 · 31 秒</button>'
            : ''
          : '<button data-b="reset">从头重来</button>' +
            (f.phase > 1 ? '<button data-b="checkpoint">本段重试</button>' : '') +
            '<button data-b="help">玩法</button>') +
        primary('close', s.mode === 'ready' ? '知道了' : '继续')) +
    '</div>'
  );
}

function markup(l: BorrowLevel) {
  const race = l.number === 23 || !!l.relay;
  const trick = l.number === 24;
  const special = race || trick || !!l.weave || l.number >= 29;
  const left = l.weave ? '波次' : race ? '左台' : '生命';
  const right =
    l.number >= 29
      ? '<div><b>波次</b><span>' + marks(3) + '</span></div>'
      : l.weave
        ? `<div><b>${l.weave.defend ? '剩灯' : '生命'}</b><span>${marks(3)}</span></div>`
        : l.pack
            .filter((h) => !l.relay || h.kind === 'wolf')
            .map(
              (h) =>
                `<div class="br-${h.kind}"><b>${trick ? '镇影灯' : race ? '狼台' : h.kind === 'fox' ? '赤狐' : '紫狼'}</b><span>${marks(trick ? 3 : h.hp)}</span></div>`
            )
            .join('');
  return `<main class="br br-${l.number}${special ? ' br-special' : ''}">
 <div class="br-shell">
 <header>
 ${button('levels', '选关')}${button('menu', '主菜单')}
 <h1><small>第三章 · 借影</small><b>${l.number}</b> ${l.name}</h1>
 ${special ? button('pause', '暂停', 'P') : ''}
 ${button('trail', '轨迹', 'T')}${button('sound', '音效')}${button('music', '音乐')}${button('help', '玩法', 'H')}
 </header>
 <section class="br-frame">
 <canvas aria-label="${l.description}"></canvas>
 <div class="br-dial"><b>${left}</b><span>${marks(3)}</span></div>
 ${l.number === 30 ? bossMeter() : ''}
 ${damageHud(l.number !== 29)}
 <div class="br-foes">${right}</div>
 ${l.relay ? '<div class="br-pass-meter" hidden><span>接火</span><i></i></div>' : ''}
 </section>
 <div class="br-status">
 <div class="br-clock">${icon('star')}<span>0 秒</span></div>
 ${l.number === 30 ? '<div class="br-pass-meter br-wall-meter" hidden><span>接火</span><i></i></div>' : ''}
 ${l.weave ? '<div class="br-pass-meter br-wall-meter" hidden><span>影墙</span><i></i></div>' : ''}
 <div class="br-hint" role="status"></div>
 <div class="br-edit">${button('reset', '重来', 'R')}</div>
 </div>
 <div class="br-bar">
 ${button('turn', '折返', 'E')}${button('pin', '开始交锋', '空格')}${special ? button('special', trick ? '虚影' : '换金乌', 'Q') : button('pause', '暂停', 'P')}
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
  const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector)!;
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
  const updateDamage = mountDamageHud(frame);
  const needle = btn('pin'),
    needlePath = needle.querySelector('path')!;
  needlePath.setAttribute('d', icons.play);
  const note = find('.br-hint'),
    clock = find('.br-clock'),
    value = find('.br-clock span');
  let arena = createDuel(level);
  let warnings: CombatWarning[] = [];
  let trail = loadTrailEnabled(),
    timer = 0,
    raf = 0,
    previous = 0,
    painted = 0,
    dt = 0,
    settled = false;
  const finished = () => arena.mode === 'win' || arena.mode === 'loss';
  const bar = find('.br-bar');
  const meter = level.relay || level.weave || level.number === 30 ? find('.br-pass-meter') : null;
  const defend = !!level.weave?.defend;
  function starred() {
    if (arena.finale) return finaleStar(arena, arena.finale);
    if (arena.weave && !defend) return arena.weave.double;
    if (arena.relay) return arena.relay.wolf === 0 && !arena.relay.mistakes;
    return arena.contest ? arena.contest.wolf === 0 : arena.life === 3;
  }
  const extra = shell.querySelector<HTMLButtonElement>('.br-bar [data-b="special"]');
  if (extra && arena.trick) extra.querySelector('path')!.setAttribute('d', icons.ghost);
  function sync() {
    const s = arena,
      playing = s.mode === 'play',
      caught = targets(s),
      hit = caught.length > 0;
    const race = s.contest ?? s.relay;
    const pass = s.relay?.pass;
    const weave = s.weave;
    const wall = weave?.wall;
    const f = s.finale;
    const guide = f?.phase === 0 ? huntGuide(s, f) : undefined;
    warnings = f?.phase ? bossWarnings(s, f) : fieldWarnings(s);
    updateDamage(s, warnings);
    const priority = warnings.find((w) => w.hint && w.tone === 'danger') ?? warnings.find((w) => w.hint);
    const resetting = !!s.relay?.reset || !!weave?.reset || !!(f && playing && busy(f));
    const canEnd = f?.phase === 3 && (finishing(s, f) || goldReady(s, f));
    const lighting = f?.phase === 2 && s.relay?.carrying;
    const canLight = !!(f && lighting && nearSeal(s, f) >= 0);
    if (f) {
      if (f.phase) updateBossMeter(root, f.phase, progressLeft(f));
      const right = find('.br-foes b'),
        label = ['波次', '影甲', '暗灯', '核心'][f.phase];
      if (right.textContent !== label) right.textContent = label;
      btn('turn').classList.toggle(
        'br-switch',
        guide
          ? guide.action === 'turn'
          : playing &&
              (priority?.mark === 'bird' ||
                priority?.mark === 'landing' ||
                (trail && /折返 · 在交点/.test(hint(s, trail))))
      );
    }
    if (meter) {
      meter.hidden = weave ? !wall || resetting || !playing : !pass || !!pass.result;
      bar.classList.toggle('br-passing', !!pass && !meter.hidden);
      if (!meter.hidden) {
        const fraction = wall
          ? Math.max(0, wall.left / wallTime)
          : pass
            ? Math.max(0, 1 - Math.max(0, pass.age - windup) / pass.duration)
            : 0;
        meter.querySelector('i')!.style.transform = 'scaleX(' + fraction.toFixed(3) + ')';
      }
    }
    const toss = s.contest?.selected === 'white' && s.contest.stolen;
    const risky = hit && s.contest?.carrying;
    const pickup = s.contest && contestCollects(s, s.contest);
    // Catching the fox alone would remove the wall in front of a charging wolf.
    const expose =
      defend && weave?.wave !== 2 && caught.length === 1 && caught[0].kind === 'fox' && s.foes[0].hp > 0;
    const warning = !!risky || expose || warnings.some((w) => w.riskyRelease);
    if (weave) {
      const learning = weave.wave === (weave.defend ? 1 : 2);
      btn('turn').classList.toggle('br-switch', (trail || learning) && turnCue(s, weave));
    }
    const canSetNet =
      !!weave &&
      !!wall &&
      !hit &&
      !resetting &&
      playing &&
      !waitingForDodge(s, weave) &&
      !weave.dodges.size &&
      !!netCenter(s, weave);
    const canBlock =
      defend &&
      playing &&
      !resetting &&
      !wall &&
      weave?.selected === 'white' &&
      !s.foes[1].hp &&
      !!s.foes[0].hp &&
      coversWolf(s);
    function pinAction(): [string, Icon] {
      if (s.mode === 'ready') return ['开始交锋', 'play'];
      if (finished()) return ['交锋结束', 'pin'];
      if (f && resetting)
        return [f.ending ? '破晓' : f.transition ? '转场中' : f.rest ? '整备中' : '开场中', 'pin'];
      if (lighting) return ['点灯', 'hit'];
      if (resetting) return [weave ? '整备中' : '下一盏', 'pin'];
      if (pass) return ['接力中', 'pin'];
      if (s.pin === null) return ['钉住', 'pin'];
      if (f && f.phase !== 2) {
        if (f.selected === 'white') return f.bound ? ['斩核心', 'hit'] : ['织墙', 'wall'];
        if (f.phase === 3 && !f.echo.wall) return [f.bound ? '已缚住' : '等黑墙', 'net'];
        return f.echo.wall || (f.wall && f.phase === 0) ? ['收网', 'net'] : ['拔钉', 'pin'];
      }
      if (f && hit && !caught.includes(s.foes[0])) return ['击退', 'hit'];
      if (weave?.selected === 'white') return ['织墙', 'wall'];
      if (wall) return ['收网', 'net'];
      if (hit && s.relay) return ['拔钉传火', 'hit'];
      if (risky) return ['反击丢火', 'hit'];
      if (pickup) return ['拔钉取火', hit ? 'hit' : 'pin'];
      if (hit) return [toss ? '击飞灯火' : '拔钉反击', 'hit'];
      return ['拔钉', 'pin'];
    }
    const [label, glyph] = pinAction();
    if (needle.getAttribute('aria-label') !== label) {
      needle.querySelector('span')!.textContent = label;
      needle.setAttribute('aria-label', label);
      needle.title = label + ' · 空格 / F';
      needlePath.setAttribute('d', icons[glyph]);
    }
    needle.classList.toggle(
      'br-ready',
      guide ? guide.action === 'pin' : (hit || canBlock || !!canEnd || canLight) && !warning
    );
    needle.classList.toggle('br-risk', warning);
    needle.classList.toggle('br-take', !!pickup || canSetNet || !!(f && !guide && cutPoint(s, f)));
    if (extra) {
      const r = s.trick;
      const wait = r && Math.ceil(r.cooldown * 10) / 10;
      const spent = r?.lamps.every((l) => l.broken !== null);
      const selected = weave?.selected ?? race?.selected ?? f?.selected;
      const name =
        f?.phase === 1
          ? '白燕'
          : lighting
            ? '金乌'
            : selected
              ? pass
                ? '金乌'
                : selected === 'white'
                  ? '换金乌'
                  : '换白燕'
              : spent
                ? '已破盾'
                : wait
                  ? wait.toFixed(1) + ' 秒'
                  : '虚影';
      if (extra.querySelector('span')!.textContent !== name) {
        extra.querySelector('span')!.textContent = name;
        extra.setAttribute('aria-label', wait ? '虚影冷却中' : name);
        extra.title = name + ' · Q';
      }
      extra.disabled =
        !playing || !!wait || !!spent || !!pass || resetting || f?.phase === 1 || !!lighting;
      extra.classList.toggle('br-lure', !!r && !extra.disabled && canLure(s, r));
      extra.classList.toggle(
        'br-switch',
        guide?.action === 'special' ||
          !!(
            f &&
            f.phase === 3 &&
            ((f.bound && selected === 'gold') || (!f.bound && f.echo.wall && selected === 'white'))
          ) ||
          (!!wall &&
            selected === 'white' &&
            s.pin === null &&
            !extra.disabled &&
            (!defend || s.foes[1].hp > 0))
      );
    }
    btn('pause').disabled = !playing;
    btn('turn').disabled = !playing || resetting || !!pass?.result;
    needle.disabled =
      finished() ||
      !!pass ||
      resetting ||
      !!(playing && f?.phase === 3 && f.selected === 'gold' && s.pin !== null && !f.echo.wall);
    btn('reset').disabled = s.mode === 'ready';
    for (const [i, el] of life.entries()) {
      const n = f
        ? i
          ? progressLeft(f)
          : s.life
        : weave
          ? i
            ? s.life
            : weave.wave
          : race
            ? i
              ? race.wolf
              : race.player
            : i && s.trick
              ? s.trick.lamps.filter((l) => l.broken === null).length
              : i
                ? s.foes[i - 1].hp
                : s.life;
      if (el.dataset.n === String(n)) continue;
      el.dataset.n = String(n);
      const label = f
        ? i && f.phase === 0
          ? '第' + n + '波，共三波'
          : '剩余' + n + '点'
        : weave
          ? i
            ? '剩余' + n + (defend ? '盏灯' : '点')
            : '第' + n + '波，共三波'
          : race
            ? '已送达' + n + '盏'
            : '剩余' + n + '点';
      el.setAttribute('aria-label', label);
      [...el.children].forEach((mark, index) => mark.classList.toggle('empty', index >= n));
    }
    const msg = priority?.hint ?? guide?.msg ?? hint(s, trail);
    if (note.textContent !== msg) note.textContent = msg;
    note.classList.toggle(
      'br-good',
      guide ? !!guide.action : hit && !warning && priority?.tone !== 'danger'
    );
    note.classList.toggle('br-danger', warning || !!guide?.danger || priority?.tone === 'danger');
    clock.classList.toggle('lit', starred());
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
    scene.draw(arena, dt, trail, reduced.matches, warnings);
  }
  function pause(kind: 'pause' | 'help' | 'result') {
    previous = 0;
    const s = arena,
      won = s.mode === 'win',
      result = kind === 'result',
      help = kind === 'help';
    const race = s.contest ?? s.relay;
    const weave = s.weave;
    if (s.finale) {
      find('.br-dialog').innerHTML = finaleDialog(s, kind, starred());
      if (!dialog.open) dialog.showModal();
      return;
    }
    const outcome = weave
      ? defend
        ? won
          ? '守住灯台'
          : '灯台失守'
        : won
          ? '三波尽擒'
          : '紫狼突围'
      : race
        ? won
          ? '灯火归台'
          : '紫狼抢先点灯'
        : s.trick
          ? won
            ? '三灯尽灭'
            : '白狐识破了你'
          : won
            ? '反猎成功'
            : '小影被捕';
    const title = result ? outcome : help ? level.name + '玩法' : '已暂停';
    const summary = weave
      ? `第 ${weave.wave} 波　·　${defend ? '剩灯 ' + s.life + ' 盏，至少守住两盏' : '生命 ' + s.life + ' 点'}`
      : race
        ? '小影 ' + race.player + '　·　紫狼 ' + race.wolf
        : '生命剩余 ' + s.life + ' 点';
    const score = weave
      ? defend
        ? starred()
          ? '★ 三灯长明'
          : '☆ 保住三盏灯可摘星'
        : starred()
          ? '★ 一网双擒'
          : '☆ 最后一波一网双擒可摘星'
      : s.relay
        ? starred()
          ? '★ 完美接力'
          : '☆ 零失误且零封可摘星'
        : s.contest
          ? starred()
            ? '★ 零封紫狼'
            : '☆ 零封可摘星'
          : starred()
            ? '★ 无伤通关'
            : '☆ 无伤通关可摘星';
    const retry = weave
      ? defend
        ? weave.wave === 2
          ? '先网狐，再换白燕折返补墙'
          : s.losses.at(-1)?.kind === 'wolfLamp'
            ? '织墙拦狼，撞墙后再收网'
            : '白狐回跳后，折返追狐'
        : weave.wave === 1
          ? '看准紫狼绕向哪端，提前下网'
          : '逼狼回跳，折返扫回落点再收网'
      : s.relay
        ? s.foes[1]
          ? '看红爪落在哪里，再决定是否折返'
          : '金线扫过空中的火才算接住'
        : s.contest
          ? '用金乌取火，送回左台'
          : s.trick
            ? s.losses.at(-1)?.kind === 'underLamp'
              ? '等红眼锁定，拔钉离开灯下'
              : '让虚影引它撞灯，留意佯攻'
            : level.light
              ? s.losses.at(-1)?.kind === 'wolf'
                ? '紫狼抢的是鸟影，锁定后折返'
                : '赤狐锁定小影后，拔钉离开红圈'
              : '等赤狐锁定后，离开红圈';
    const about =
      level.number === 21
        ? '赤狐扑向红圈。它剩一点生命时会开盾，骗它扑空后再反击。'
        : '红圈追小影，紫圈抢鸟影。折返可避开紫狼。钉住后，让任一端碰到青灯，可破盾一次。';
    const next = actions.next ? '下一关' : '返回主菜单';
    find('.br-dialog').innerHTML = `<small>第三章 · 借影　/　${level.number}　${level.name}</small>
   <h2 id="br-title">${title}</h2>
   ${
     result
       ? `<p>${seconds(s)} 秒　·　${won ? score : retry}</p>${race || weave ? '<p>' + summary + '</p>' : ''}`
       : help
         ? weave
           ? weaveHelp(defend)
           : s.relay
             ? `<p>${icon('hit')}白燕的线扫过紫狼时，拔钉击飞灵火。金圈预告接火点。</p>
           <p>${icon('turn')}自动换金乌。让金线扫过空中的火，可折返改变接火点。落地归狼。</p>
           ${s.foes[1] ? '<p>' + icon('ghost') + '白狐扑向红爪，出手后不再改道。连续折返两次，它会预判折返。</p>' : ''}
           <p>${icon('special')}传火前可以换鸟调方向。接住后飞回左台，先送三盏获胜。</p>
           <p>${icon('star')}不落地、不被抢且零封对手可摘星。</p>`
             : s.contest
               ? `<p>${icon('special')}换鸟会钉住小影。实线指向选中的鸟，虚线指向另一只。</p>
          <p>${icon('pin')}让金乌的实线扫过灯火，拔钉取火。跟鸟飞回左台，先送三盏获胜。</p>
          <p>${icon('turn')}白燕飞得更快。折返只改变所选鸟的方向。</p>
          <p>${icon('hit')}击中携火的紫狼，白燕把火弹到金圈，金乌让火就地掉落。反击也会掉自己的火。</p>
          <p>${icon('star')}零封紫狼可摘星。</p>`
               : s.trick
                 ? `<p>${icon('ghost')}飞过亮灯的金弧后放虚影。它会重走你刚才两秒的路线，引白狐撞灯。</p>
          <p>${icon('pin')}紫眼竖耳是佯攻，钉在灯下稳住。红眼冲锋时拔钉，让白狐撞灯。</p>
          <p>${icon('turn')}暗处可以藏身。折返能改变鸟的方向，躲开锁定。</p>
          <p>${icon('star')}三灯尽灭，拔钉反击白狐。无伤通关可摘星。</p>`
                 : `<p>${icon('pin')}你是小黑影。钉住自己，白鸟继续飞。拔钉，沿金线弹回鸟影。</p>
   <p>${icon('hit')}线穿过猎手会变青，拔钉反击。击败所有猎手即可通关。</p>
   <p>${icon('turn')}折返改变白鸟的飞行方向。${about}</p>
   <p>${icon('star')}无伤通关可摘星。轨迹可预览白鸟飞行一秒的路线。</p>`
         : `<p>${s.time.toFixed(1)} 秒　·　${summary}</p>`
   }
   ${help ? '<p class="br-hunt-rules">' + fieldRules(s) + '</p>' : fieldHistory(s)}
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
      if (arena.mode === 'win') recordWin(level.id, seconds(arena), starred() ? 'spark' : undefined);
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
    if (
      key === 'reset' &&
      !dialog.open &&
      arena.mode === 'play' &&
      arena.finale &&
      arena.finale.phase > 1
    ) {
      pause('pause');
      return;
    }
    if (key === 'reset' || key === 'checkpoint') {
      clearTimeout(timer);
      dialog.close();
      if (key === 'checkpoint') retryStage(arena);
      else arena = createDuel(level);
      settled = false;
      previous = 0;
      sound.play('undo');
      sync();
      paint();
      return;
    }
    if (dialog.open && arena.finale?.phase && /^stage-[123]$/.test(key)) {
      const page = Number(key.slice(-1)) as 1 | 2 | 3;
      find('.br-dialog').innerHTML = finaleDialog(arena, 'help', starred(), page);
      find(`dialog [data-b="${key}"]`).focus({ preventScroll: true });
      return;
    }
    if (key === 'guide' && dialog.open && arena.finale?.phase === 0) {
      const panel = find('.br-dialog');
      panel.innerHTML = `<section class="br-walkthrough">
        <video playsinline muted controls aria-label="借刃三波按键演示"></video>
        <aside><h2 id="br-title">借刃 · 按键演示</h2>
        <button data-b="help">返回玩法</button>
        <button data-b="close" class="br-main">${arena.mode === 'ready' ? '去试试' : '继续'}</button></aside>
        </section>`;
      const video = panel.querySelector('video')!;
      video.src = new URL('./level29-guide.mp4', import.meta.url).href;
      video.addEventListener(
        'error',
        () => {
          if (video.isConnected) video.outerHTML = '<p>演示未加载，请检查网络。可返回玩法查看步骤。</p>';
        },
        { once: true }
      );
      void video.play().catch(() => {
        /* Native controls remain available. */
      });
      panel.querySelector('button')!.focus({ preventScroll: true });
      return;
    }
    if (key === 'help') return pause(finished() ? 'result' : 'help');
    if (dialog.open) return;
    if (key === 'pause') {
      if (arena.mode === 'play') pause('pause');
      return;
    }
    if (key === 'turn' || key === 'pin' || key === 'special') {
      if (key === 'special' && (!extra || extra.disabled)) return;
      if ((arena.weave || arena.finale) && btn(key).disabled) return;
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
        if (arena.weave || arena.finale) sync();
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
      dialog.querySelector('video')?.pause();
      dialog.querySelector('.br-walkthrough')?.remove();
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
