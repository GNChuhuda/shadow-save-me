import './market.css';
import type { Sound } from '../audio/sound';
import { recordWin } from '../ui/settings';
import { icon, print } from './art';
import {
  available,
  bottleAction,
  type Bottle,
  commit,
  deal,
  earnedStar,
  offer,
  preview,
  suggest,
  type Bid,
  type Play,
  type Table,
} from './engine';
import type { MarketLevel } from './levels';
import { reveal } from './motion';
import { portrait } from './portraits';
import { felt, nightMarket } from './scenery';

type Actions = { menu: () => void; levels: () => void; next?: () => void };

function button(action: Parameters<typeof icon>[0], title: string, label = false) {
  return `<button type="button" data-m="${action}" title="${title}" aria-label="${title}">${icon(action)}${label ? '<span>' + title + '</span>' : ''}</button>`;
}

function layout(l: MarketLevel) {
  return `<main class="mk${l.number === 40 ? ' mk-finale' : ''}">
    <div class="mk-town">${nightMarket()}</div>
    <section class="mk-stage" aria-label="第四章影市，${l.name}">
      <header>
        <nav>${button('levels', '选关')}${button('menu', '主菜单')}</nav>
        <h1><small>第四章 · 影市</small><span>${l.number}</span> ${l.name}</h1>
        <nav>${button('sound', '音效')}${button('music', '音乐')}${button('help', '玩法')}</nav>
      </header>
      <div class="mk-board">
        <div class="mk-felt">${felt()}</div>
        <section class="mk-duel">
          <div class="mk-seat keeper"><div class="mk-portrait">${portrait('keeper')}</div>
            <div class="mk-who">引灯人</div><strong class="mk-score">${icon('lamp')}<b data-score="player">0</b></strong>
          </div>
          <div class="mk-center">
            <div class="mk-target">先得 ${l.goal} 盏胜</div>
            <div class="mk-round"></div>
            <div class="mk-conflict"></div>
            <div class="mk-outcome"></div>
          </div>
          <div class="mk-seat rival"><div class="mk-portrait">${portrait(l.portrait)}</div>
            <div class="mk-who">${l.opponent}</div><strong class="mk-score">${icon('lamp')}<b data-score="rival">0</b></strong>
          </div>
        </section>
        <section class="mk-ribbon" aria-label="五轮灯数与对手出价"></section>
        <div class="mk-rule"></div>
        <div class="mk-holding">
          <div class="mk-spirit" aria-hidden="true">${portrait('echo')}</div>
          <div class="mk-memory"></div>
          ${l.bottle ? '<button class="mk-bottle" data-m="bottle"></button>' : ''}
          <div class="mk-reserve"></div>
        </div>
        <div class="mk-hand" role="group" aria-label="点选要出的半张牌"></div>
      </div>
      <div class="mk-read" role="status"></div>
      <footer>
        ${button('undo', '悔牌', true)}${button('hint', '提示', true)}
        <button type="button" data-m="play">出牌</button>
        ${button('history', '牌谱', true)}${button('reset', '重来', true)}
      </footer>
      <div class="mk-effects" aria-hidden="true"></div>
      <dialog aria-labelledby="mk-title"></dialog>
    </section>
  </main>`;
}

function hands(t: Table) {
  return t.level.cards
    .map((c, i) => {
      const turn = t.bids.findIndex((b) => b.card === c);
      if (turn >= 0) {
        const b = t.bids[turn];
        return `<div class="mk-card mk-used" aria-label="${c.name}，第 ${turn + 1} 轮已用">
        <small>第 ${turn + 1} 轮</small><strong>${c.name}</strong>
        <span>${b.body} <i>→</i> ${b.reserve}</span>
      </div>`;
      }
      function half(side: 0 | 1) {
        const label = `${c.name}，本轮 ${c.faces[side]}，留影 ${c.id === 'loom' && !side ? '复制本轮影牌' : c.faces[1 - side]}`;
        return `<button type="button" data-face="${2 * i + side}" aria-pressed="false" aria-label="${label}">
        ${!side && c.id === 'loom' ? '<small>续</small>' : icon(side ? 'moon' : 'sun')}<b>${c.faces[side]}</b></button>`;
      }
      return `<div class="mk-card" data-card="${i}">${half(0)}<div class="mk-image">${print(c.id)}<span>${c.name}</span></div>${half(1)}</div>`;
    })
    .join('');
}

function ribbon(t: Table, next?: Table) {
  const i = t.bids.length;
  return t.level.lots
    .map((lot, j) => {
      const past = t.bids[j],
        active = t.result === 'play' && j === i;
      const predicted = active
        ? offer(t)
        : j === i + 1 && next?.result === 'play'
          ? offer(next)
          : undefined;
      const raise = past?.raise ?? predicted?.raise ?? 0;
      const exact = predicted?.exact ?? lot.exact;
      const sender =
        t.level.delay && j >= t.level.delay && j >= i ? (next ?? t).bids[j - t.level.delay] : undefined;
      const title = sender
        ? '影 +' + sender.reserve
        : past
          ? past.won
            ? '你得'
            : '对手得'
          : active
            ? '本轮'
            : '第 ' + (j + 1) + ' 轮';
      const bottom = past
        ? past.body + past.echo + ' ∶ ' + (lot.price + past.raise)
        : (exact
            ? '＝ '
            : t.level.masks && !predicted
              ? '底 '
              : t.level.mimic || raise || lot.price >= 10
                ? '底 '
                : '出价 ') +
          lot.price +
          (raise ? '<em>+' + raise + '</em>' : '');
      return `<div class="mk-lot ${sender ? 'incoming' : ''} ${exact && !past ? 'pearl' : ''} ${past ? (past.won ? 'yours' : 'theirs') : active ? 'now' : ''} ${lot.lamps > 1 ? 'rich' : ''}" ${active ? 'aria-current="step"' : ''}>
      <small>${title}</small><strong>${icon('lamp')}${lot.lamps} 盏</strong><span>${bottom}</span>
    </div>`;
    })
    .join('');
}

const historyRows = (bids: readonly Bid[]) =>
  bids
    .map((b, i) => {
      const draw = !b.exact && b.body + b.echo === b.price + b.raise;
      return `<tr><td>${i + 1}</td><td>${b.bottle === 'store' ? '存·' : b.bottle ? '放·' : ''}${b.card.name}</td><td>${b.body} + ${b.echo}</td><td>${b.exact ? '＝' : ''}${b.price}${b.raise ? '<em> +' + b.raise + '</em>' : ''}</td><td class="${b.won ? 'mk-green' : 'mk-red'}">${draw ? '平 · ' : ''}${b.won ? '你' : '对手'} +${b.lamps}</td></tr>`;
    })
    .join('');

function ledger(t: Table) {
  return `<table><thead><tr><th>轮</th><th>牌</th><th>你 + 影</th><th>出价</th><th>得灯</th></tr></thead><tbody>${historyRows(t.bids)}</tbody></table>`;
}

function rules(l: MarketLevel) {
  return `<div class="mk-learn">
    <div><span>本轮</span><b>${icon('moon')}0</b><small>满月 · 出 0</small></div>
    <strong>→</strong>
    <div><span>${l.delay ? '隔两轮' : '下轮留影'}</span><b>${icon('sun')}5</b><small>影子自动出 5</small></div>
  </div>
  <p>点上半或下半，再点「出牌」。一张牌只能用一次，另一面留给${l.delay ? '两轮后' : '下一轮'}的影子。</p>
  <p>本轮牌点加上影子点数，<b>超过对手出价</b>便拿走本轮所有灯。平手归对手。先得 <b>${l.goal} 盏</b>就赢。</p>
  ${l.cards.some((c) => c.id === 'loom') ? `<p class="mk-green">锦梭上半面「续 3」打出 3 点，${l.delay ? '两轮后' : '下一轮'}影子继续打出本轮影点。没有影牌时续 0。下半面打出 1 点，照常留 3 点。</p>` : ''}
  ${l.delay ? '<p class="mk-green">影子晚两轮出牌。前两轮没有影子。选牌时紫色数字标出影牌何时抵达。第四、第五轮无需再留。</p>' : ''}
  ${l.masks ? '<p class="mk-red">双面 · 首轮比大小。你赢一轮，下一轮日相会把你的本体牌点加到出价上。你输一轮，下一轮月相要求合计恰好等于底价。试选时看下一格的变化。</p>' : ''}
  ${l.mimic ? '<p class="mk-red">盗梦 · 对手每轮额外加上你上轮的本体牌点，不含影子。试选时下一格的红字显示加价。</p>' : ''}
  ${l.bottle ? '<p class="mk-green">潮瓶只能用一次。存影会把本轮影牌放进瓶中，本轮影子出 0。以后点放影，将瓶中点数和当轮影牌相加。出牌前可以取消，也可按 B 操作。</p>' : ''}
  ${l.lots.some((lot) => lot.exact) ? '<p class="mk-green">青色「＝」是珠局，只有合计恰好等于目标才赢，过高也输。</p>' : ''}
  ${l.seal ? `<p class="mk-red">影子第一次打出 ≥ ${l.seal.threshold} 点时，判官本轮加 ${l.seal.raise} 点。试着让他在一灯局用掉判印。</p>` : '<p>可以先让一盏，把大点数留给影子。</p>'}
  <p class="mk-goal">★ ${l.star}可摘星</p>
  <small class="mk-keys">数字 1–5 选牌 · ↑ ↓ 选面 · 空格出牌 · Z 悔牌</small>`;
}

export function mountMarket(root: HTMLElement, level: MarketLevel, sound: Sound, actions: Actions) {
  root.innerHTML = layout(level);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector)!;
  const stage = find('.mk-stage'),
    dialog = find<HTMLDialogElement>('dialog');
  const key = (id: string) => find<HTMLButtonElement>(`[data-m="${id}"]`);
  const controller = new AbortController(),
    { signal } = controller;
  const states = [deal(level)];
  const current = () => states[states.length - 1];
  let pick: Play | undefined;
  let bottle: Bottle | undefined;
  let busy = false,
    tip = '';
  const opponent = level.seal ? '判官' : level.opponent;
  const preference = () => {
    key('sound').setAttribute('aria-pressed', String(!sound.isMuted));
    key('music').setAttribute('aria-pressed', String(!sound.music.isMuted));
  };
  function render(refresh = false) {
    const t = current(),
      i = t.bids.length;
    if (t.result !== 'play') return;
    const { echo, price, raise, spent, lamps, exact, held } = offer(t, bottle),
      last = t.bids.at(-1),
      incoming = t.bids.at(-(level.delay ?? 1));
    const next = pick ? commit(t, pick) : undefined,
      bid = next?.bids.at(-1);
    const rival = price + raise,
      sum = bid ? bid.body + echo : undefined;
    const nextRaise = next?.result === 'play' && offer(next).raise;
    find('[data-score=player]').textContent = String(t.player);
    find('[data-score=rival]').textContent = String(t.rival);
    find('.mk-round').innerHTML = '第 ' + (i + 1) + ' 轮 <i>·</i> 争 ' + lamps + ' 盏';
    find('.mk-conflict').innerHTML = `<div class="mk-bid">
      <strong>${sum ?? '?'}</strong>
      <span><b data-slot="body">${bid?.body ?? '牌'}</b> + <b data-slot="echo">影 ${echo}</b></span>
    </div><i>对</i><div class="mk-bid">
      <strong>${rival}</strong><span>${raise ? (level.mimic ? '借 ' : '出价 ') + price + ' +' + raise : exact ? '珠局目标' : '对手出价'}</span>
    </div>`;
    const result = bid
      ? (exact ? '' : sum === rival ? '平手 · ' : '') +
        (bid.won ? '你得 ' : opponent + '得 ') +
        lamps +
        ' 盏'
      : '点选一面试算';
    find('.mk-outcome').innerHTML = bid
      ? '<b class="' + (bid.won ? 'mk-green' : 'mk-red') + '">' + result + '</b>'
      : result;
    find('.mk-ribbon').innerHTML = ribbon(t, next);
    const seal = level.seal;
    if (level.bottle) {
      const action = bottleAction(t),
        btn = key('bottle');
      btn.disabled = !action;
      btn.setAttribute('aria-pressed', String(!!bottle));
      btn.textContent = bottle
        ? bottle === 'store'
          ? '撤存 ' + held
          : '撤放 ' + last?.held
        : action === 'store'
          ? '存影 ' + echo
          : action === 'pour'
            ? '放影 +' + held
            : !i
              ? '潮瓶'
              : t.bids.some((b) => b.bottle)
                ? '已用'
                : '无影可存';
    }
    if (level.masks) stage.dataset.mask = exact ? 'moon' : 'sun';
    function ruleText() {
      if (level.masks) {
        const jar =
          bottle === 'store'
            ? '存影 ' + held + ' · '
            : bottle === 'pour'
              ? '放影 +' + last?.held + ' · '
              : '';
        const phase = exact ? '月相 · 刚好 ' + rival : '日相 · 超过 ' + rival;
        if (next?.result === 'play')
          return (
            jar +
            phase +
            (bid?.won ? ' → 下轮借你 +' + nextRaise : ' → 下轮珠局 ＝' + level.lots[i + 1].price)
          );
        return jar + phase + (i === 4 ? ' · 终局' : ' · 赢转日，输转月');
      }
      if (level.delay) {
        const later = i === 4 ? ' · 终局' : ' · 下轮' + (last ? '影 +' + last.reserve : '无影');
        if (exact) return '珠局 · 刚好 ' + rival + ' 点' + later;
        if (i < 3 && pick?.card.id === 'loom' && pick.side === 0)
          return '锦梭续影 · 隔轮再出 ' + echo + ' 点';
        return '隔两轮出影' + later;
      }
      if (level.mimic)
        return (
          '盗梦 · 本轮借你 +' +
          raise +
          (i === 4
            ? ' · 终局'
            : next?.result === 'play'
              ? ' · 下轮借你 +' + nextRaise
              : ' · 下轮借本体点数')
        );
      if (level.bottle) {
        if (bottle === 'store') return '存入 ' + held + ' 点 · 本轮影子出 0';
        if (bottle === 'pour') return '双影合流 · ' + last!.reserve + ' + ' + last!.held + ' ＝ ' + echo;
        if (held) return '瓶中 ' + held + ' 点 · 放影可与本轮影牌相加';
        return t.bids.some((b) => b.bottle)
          ? '潮瓶已用尽 · 合计须超过出价'
          : '潮瓶可存一次影牌 · 在后面的轮次放出';
      }
      if (level.cards.some((c) => c.id === 'loom'))
        return '锦梭 · 续 3 留本轮影点 ' + echo + '，出 1 留 3';
      if (exact) return '珠局 · 合计必须恰好等于 ' + rival + ' 点';
      if (seal) {
        if (spent) return '判印已用尽 · 判官不再加价';
        if (raise) return '判印生效 · 本轮出价 ' + price + ' + ' + raise + ' = ' + rival;
        if (nextRaise) return '下轮触发判印 · 对手加价 +' + nextRaise;
        return '判印 · 影子首次 ≥ ' + seal.threshold + ' 点，对手 +' + seal.raise;
      }
      return level.lots.some((lot) => lot.exact)
        ? '本轮须超过出价 · 青色＝须刚好相等'
        : '你与影子的合计须超过出价，平手归对手';
    }
    const rule = ruleText();
    find('.mk-rule').innerHTML = raise || nextRaise ? '<b class="mk-red">' + rule + '</b>' : rule;
    find('.mk-memory').innerHTML = incoming
      ? `<small>本轮影牌</small><b>${bottle === 'pour' ? '双影' : incoming.card.name} +${echo}</b>`
      : '<small>本轮影牌</small><b>尚无留影</b>';
    find('.mk-reserve').innerHTML =
      next && next.result !== 'play'
        ? '<small>本轮决胜</small><b>无需留影</b>'
        : i + (level.delay ?? 1) >= level.lots.length
          ? '<small>尾局</small><b>无需留影</b>'
          : `<small>${level.delay ? '第 ' + (i + 3) + ' 轮' : '下轮留影'}</small><b>${bid ? bid.card.name + ' +' + bid.reserve : '另一面'}</b>`;
    if (refresh) find('.mk-hand').innerHTML = hands(t);
    for (const b of stage.querySelectorAll<HTMLButtonElement>('[data-face]')) {
      const n = Number(b.dataset.face);
      b.setAttribute('aria-pressed', String(pick?.card === level.cards[n >> 1] && pick.side === n % 2));
    }
    const hint =
      level.number === 40 && !last
        ? '终局 · 锦梭续影，潮瓶可存放一次'
        : last
          ? `第 ${i} 轮　${last.body} + ${last.echo} 对 ${last.price + last.raise}　·　${last.won ? '你' : opponent}得 ${last.lamps} 盏`
          : level.number === 38
            ? '锦梭可续影 · 青色＝必须刚好合点'
            : level.number >= 33
              ? '点选牌面试算 · 右上角 ？ 查看本关玩法'
              : '点击牌的上半或下半，另一面留给影子';
    find('.mk-read').textContent =
      tip ||
      (bid
        ? `${bid.card.name}出 ${bid.body}　·　${result}${next?.result === 'play' ? (level.delay ? (i < 3 ? ' · 隔轮 +' + bid.reserve : '') : '　·　下轮影 +' + bid.reserve) : ''}`
        : hint);
    key('undo').disabled = !i;
    key('history').disabled = !i;
    key('play').disabled = !pick;
    key('play').textContent = bid ? '出牌 · ' + bid.card.name + ' ' + bid.body : '选择牌面';
  }
  function select(n: number) {
    const card = level.cards[n >> 1];
    if (!card || !available(current(), card)) return;
    pick = { card, bottle, side: n % 2 === 0 ? 0 : 1 };
    tip = '';
    sound.play('tap');
    render();
  }
  function modal(kind: 'help' | 'history' | 'result' | 'reset') {
    const t = current(),
      won = t.result === 'won';
    const title = {
      help: '影市玩法',
      history: '本局牌谱',
      result: won ? (level.number === 40 ? '长明不熄 · 影市终章' : '灯火归你') : level.opponent + '胜',
      reset: '重新开局？',
    }[kind];
    const content =
      kind === 'help'
        ? rules(level)
        : kind === 'reset'
          ? '<p>本局出牌和留影会清空。</p>'
          : `<div class="mk-totals"><span>引灯人</span><b>${t.player} ∶ ${t.rival}</b><span>${level.opponent}</span></div>
       ${ledger(t)}
       <p class="mk-goal">${earnedStar(t) ? '★ ' + level.star : '☆ ' + level.star + '可摘星'}</p>
       ${t.result === 'lost' ? '<p>' + (level.number >= 33 ? level.description : level.seal ? '一灯局可以让。判印用过后，影子再出大牌。' : '留意下一轮的出价。让影子接手高点，可以省下一张大牌。') + '</p>' : ''}`;
    const primary = (id: string, text: string) =>
      '<button class="mk-main" data-m="' + id + '">' + text + '</button>';
    const ending =
      won && level.number === 40
        ? '<p class="mk-green">夜市之主收起面具。最后一盏灯里，亮着你和影子两道身影。</p>'
        : '';
    const controls =
      kind === 'result'
        ? '<button data-m="levels">选关</button><button data-m="again">再来一局</button>' +
          (won
            ? actions.next
              ? primary('next', '下一关')
              : primary('menu', '主菜单')
            : primary('undo', '悔牌'))
        : kind === 'reset'
          ? '<button data-m="close">取消</button>' + primary('again', '重来')
          : primary('close', kind === 'help' ? '知道了' : '继续');
    dialog.dataset.panel = kind;
    dialog.innerHTML = `<small>第四章 · 影市　/　${level.number} ${level.name}</small><h2 id="mk-title">${title}</h2>${content}${ending}<div class="mk-options">${controls}</div>`;
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  async function submit() {
    if (!pick || busy) return;
    const t = current(),
      next = commit(t, pick),
      bid = next.bids.at(-1)!;
    busy = true;
    stage.classList.add('dealing');
    stage.setAttribute('aria-busy', 'true');
    key('play').textContent = '出牌中';
    find('.mk-read').textContent =
      bid.card.name +
      ' ' +
      bid.body +
      ' + 影子 ' +
      bid.echo +
      '　·　' +
      (bid.won ? '你' : opponent) +
      '得 ' +
      bid.lamps +
      ' 盏';
    sound.play('step');
    await reveal(stage, t, bid, signal, () => sound.play('echo'));
    if (signal.aborted) return;
    states.push(next);
    pick = undefined;
    bottle = undefined;
    tip = '';
    stage.classList.remove('dealing');
    stage.removeAttribute('aria-busy');
    busy = false;
    if (next.result !== 'play') {
      find('[data-score=player]').textContent = String(next.player);
      find('[data-score=rival]').textContent = String(next.rival);
      find('.mk-ribbon').innerHTML = ribbon(next);
      if (next.result === 'won')
        recordWin(level.id, next.bids.length, earnedStar(next) ? 'spark' : undefined);
      sound.play(next.result === 'won' ? 'win' : 'collapse');
      modal('result');
      return;
    }
    sound.play(bid.won ? 'gate' : 'tap');
    render(true);
    const score = find(bid.won ? '[data-score=player]' : '[data-score=rival]');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      score.animate?.([{ transform: 'scale(1.65)' }, { transform: 'scale(1)' }], 360);
  }
  function act(action: string) {
    if (action === 'menu' || action === 'levels' || action === 'next') {
      dialog.close();
      actions[action]?.();
      return;
    }
    if (busy) return;
    if (action === 'bottle') {
      bottle = bottle ? undefined : bottleAction(current());
      if (pick) pick = { ...pick, bottle };
      tip = '';
      sound.play('tap');
      render();
      return;
    }
    if (action === 'play') {
      void submit();
      return;
    }
    if (action === 'sound' || action === 'music') {
      if (action === 'music') sound.music.setMuted(!sound.music.isMuted);
      else sound.setMuted(!sound.isMuted);
      preference();
      sound.play('tap');
      return;
    }
    if (action === 'help' || action === 'history') {
      modal(action);
      return;
    }
    if (action === 'close') {
      dialog.close();
      return;
    }
    if (action === 'reset' && current().bids.length) {
      modal('reset');
      return;
    }
    if (action === 'hint') {
      const best = suggest(current());
      if (best) {
        bottle = best.bottle;
        select(level.cards.indexOf(best.card) * 2 + best.side);
        const b = preview(current(), best);
        tip =
          (bottle === 'store' ? '存影 · ' : bottle ? '放影 · ' : '试试') +
          b.card.name +
          ' ' +
          b.body +
          '　·　' +
          (b.won ? '拿下本轮' : '先让这一轮') +
          (commit(current(), b).result === 'play' &&
          current().bids.length + (level.delay ?? 1) < level.lots.length
            ? '，留影 ' + b.reserve
            : '');
      } else tip = '这手牌已无法取胜，悔一手再试';
      render();
      return;
    }
    if (action === 'undo' || action === 'again' || action === 'reset') {
      dialog.close();
      sound.play('undo');
      tip = '';
      if (action === 'undo') {
        if (states.length === 1) return;
        pick = states.pop()!.bids.at(-1);
        bottle = pick?.bottle;
      } else {
        states.length = 1;
        bottle = undefined;
        pick = undefined;
      }
      render(true);
    }
  }
  stage.addEventListener(
    'click',
    (e) => {
      const image = e.target instanceof Element ? e.target.closest<HTMLElement>('.mk-image') : null;
      if (image && !busy && !dialog.open) {
        const bounds = image.getBoundingClientRect();
        select(
          Number(image.parentElement!.dataset.card) * 2 +
            Number(e.clientY > bounds.top + bounds.height / 2)
        );
        return;
      }
      const b = e.target instanceof Element ? e.target.closest<HTMLButtonElement>('button') : null;
      if (!b || b.disabled || (dialog.open && !dialog.contains(b))) return;
      if (e.detail) b.blur();
      if (b.dataset.face !== undefined) {
        if (!busy) select(Number(b.dataset.face));
        return;
      }
      if (b.dataset.m) act(b.dataset.m);
    },
    { signal }
  );
  dialog.addEventListener(
    'cancel',
    (e) => {
      if (current().result !== 'play') e.preventDefault();
    },
    { signal }
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (busy || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.isComposing || dialog.open) return;
      if (
        e.code === 'Space' &&
        e.target instanceof HTMLButtonElement &&
        e.target.dataset.face === undefined
      )
        return;
      const index = pick
        ? level.cards.indexOf(pick.card)
        : level.cards.findIndex((c) => available(current(), c));
      if (/^[1-5]$/.test(e.key)) select((Number(e.key) - 1) * 2);
      else if (e.code === 'ArrowDown' || e.code === 'ArrowUp')
        select(index * 2 + Number(e.code === 'ArrowDown'));
      else {
        const k: Record<string, string> = {
          ...(level.bottle ? { KeyB: 'bottle' } : {}),
          KeyR: 'reset',
          KeyZ: 'undo',
          KeyH: 'help',
          KeyI: 'hint',
          Space: 'play',
          KeyP: 'history',
        };
        const a = k[e.code];
        if (!a || key(a).disabled) return;
        act(a);
      }
      e.preventDefault();
    },
    { signal }
  );
  preference();
  render(true);
  return () => {
    controller.abort();
    dialog.close();
  };
}
