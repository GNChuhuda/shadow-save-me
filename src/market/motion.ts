import type { Bid, Table } from './engine';
import { icon } from './art';

// Travel between the measured card, the keeper's shadow and the bid slots.
// The table stays put until both faces settle, even on narrow touch screens.
export function reveal(stage: HTMLElement, t: Table, bid: Bid, signal: AbortSignal, chime: () => void) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !stage.animate) return Promise.resolve();
  const find = (sel: string) => stage.querySelector<HTMLElement>(sel)!;
  const source = find('[aria-pressed="true"][data-face]');
  const reverse = source.parentElement!.querySelector<HTMLElement>('button[aria-pressed="false"]')!;
  const shadow = find('.mk-spirit');
  const parent = find('.mk-effects');
  const layer = parent.getBoundingClientRect();
  const span = Math.min(1, layer.width / 620);
  const animations: Animation[] = [];
  function point(target: HTMLElement) {
    const rect = target.getBoundingClientRect();
    return { x: rect.x + rect.width / 2 - layer.x, y: rect.y + rect.height / 2 - layer.y };
  }
  const play = (el: HTMLElement, frames: Keyframe[], duration: number, delay = 0) => {
    const animation = el.animate(frames, {
      duration,
      delay,
      easing: 'cubic-bezier(.25,.72,.3,1)',
      fill: 'both',
    });
    animations.push(animation);
  };
  function fly(
    from: HTMLElement,
    to: HTMLElement,
    suit: 'body' | 'echo' | 'reserve',
    value: number,
    delay: number,
    name: string
  ) {
    const a = point(from),
      b = point(to);
    if (suit === 'body') b.x -= 17;
    if (suit === 'echo') b.x += 17;
    const mini = document.createElement('div');
    mini.className = 'mk-flight ' + suit;
    const side = suit === 'echo' ? 1 - last!.side : suit === 'body' ? bid.side : 1 - bid.side;
    mini.innerHTML = icon(side ? 'moon' : 'sun') + '<b>' + value + '</b><span>' + name + '</span>';
    parent.append(mini);
    const at = (x: number, y: number, scale: number, rotate: number, flip = 0) =>
      'translate(' +
      x +
      'px,' +
      y +
      'px) translate(-50%,-50%) perspective(360px) rotate(' +
      rotate +
      'deg) rotateY(' +
      flip +
      'deg) scale(' +
      scale +
      ')';
    const curve = suit === 'echo' ? 1 : -1;
    play(
      mini,
      [
        { transform: at(a.x, a.y, 0.56, curve * 17, suit === 'reserve' ? 155 : 0), opacity: 0 },
        {
          transform: at(a.x, a.y - 12, 1, curve * 10, suit === 'reserve' ? 94 : 0),
          opacity: 1,
          offset: 0.14,
        },
        {
          transform: at(
            (a.x + b.x) / 2 + curve * 41 * span,
            (a.y + b.y) / 2 - 57 * span,
            1.08,
            -curve * 9
          ),
          opacity: 1,
          offset: 0.54,
        },
        { transform: at(b.x, b.y, 0.85, 0), opacity: 1, offset: 0.86 },
        { transform: at(b.x, b.y, 0.5, 0), opacity: 0 },
      ],
      suit === 'reserve' ? 550 : 680,
      delay
    );
    for (let i = 0; i < 10; i++) {
      const mote = document.createElement('i');
      parent.append(mote);
      const angle = i * 2.4,
        r = span * (32 + i * 4);
      play(
        mote,
        [
          { transform: at(b.x, b.y, 0.2, 0), opacity: 0 },
          { opacity: 1, offset: 0.16 },
          { transform: at(b.x + Math.cos(angle) * r, b.y + Math.sin(angle) * r, 1.2, 135), opacity: 0 },
        ],
        320,
        delay + (suit === 'reserve' ? 365 : 470) + i * 5
      );
    }
  }
  const last = t.bids.at(-(t.level.delay ?? 1));
  fly(source, find('[data-slot="body"]'), 'body', bid.body, 0, bid.card.name);
  if (last) {
    const jar = bid.bottle ? find('.mk-bottle') : shadow;
    const slot = find('[data-slot="echo"]');
    fly(shadow, bid.bottle === 'store' ? jar : slot, 'echo', last.reserve, 150, last.card.name);
    if (bid.bottle === 'pour') fly(jar, slot, 'echo', last.held, 315, '潮瓶');
  }
  const next =
    t.player + (bid.won ? bid.lamps : 0) < t.level.goal &&
    t.rival + (bid.won ? 0 : bid.lamps) < t.level.goal;
  const copy = bid.card.id === 'loom' && !bid.side;
  const arrival = t.bids.length + (t.level.delay ?? 1);
  const target = t.level.delay ? stage.querySelectorAll<HTMLElement>('.mk-lot')[arrival] : shadow;
  if (next && target)
    fly(copy ? find('[data-slot="echo"]') : reverse, target, 'reserve', bid.reserve, 535, bid.card.name);
  // The shadow reaches out first. Its palm closes as the unused half arrives.
  const hand = document.createElement('div');
  hand.className = 'mk-palm';
  const p = point(shadow);
  hand.style.left = p.x + 'px';
  hand.style.top = p.y + 'px';
  hand.innerHTML = `<svg viewBox="0 0 140 128" aria-hidden="true">
    <path d="M3 124Q-6 86 30 65L62 52 74 33 92 9Q96 6 98 10L86 37 105 6Q110 3 110 8L98 40 120 17Q125 15 124 22L107 51 130 39Q134 39 132 46L98 79Q91 88 72 90Q35 102 22 127Z" fill="#321956" stroke="#c4a2ff" stroke-width="2.3"/>
    <path d="M47 65Q81 24 87 37L75 56 95 66 73 70" fill="#48286a" stroke="#ae8aff" stroke-width="2"/>
    <path d="M17 121Q16 92 63 77M27 121Q28 97 57 88" fill="none" stroke="#835bce" stroke-width="3"/>
    <path fill="#ffe8ff" d="m82 51 4 9 10 4-10 3-4 10-4-10-10-3 10-4Z"/>
  </svg>`;
  parent.prepend(hand);
  const pose = (s: number, r: number) => 'translate(-10%,-94%) rotate(' + r + 'deg) scale(' + s + ')';
  play(
    hand,
    [
      { transform: pose(0.15, 22), opacity: 0 },
      { transform: pose(1, -6), opacity: 0.95, offset: 0.27 },
      { transform: pose(0.86, 6), opacity: 0.92, offset: 0.72 },
      { transform: pose(0.2, 17), opacity: 0 },
    ],
    next ? 1040 : 800
  );
  const side = point(shadow).x < layer.width / 2 ? 1 : -1;
  play(
    shadow,
    [
      { transform: 'translateY(0)', filter: 'none' },
      {
        transform: 'translate(' + side * 14 + 'px,-15%) scale(1.22)',
        filter: 'drop-shadow(0 0 12px #bc8bff) brightness(1.45)',
        offset: 0.36,
      },
      { transform: 'translateY(0)', filter: 'none' },
    ],
    820
  );
  play(
    find('.mk-conflict'),
    [
      { filter: 'none' },
      { filter: 'drop-shadow(0 0 13px ' + (bid.won ? '#74fae4' : '#ff8268') + ')', offset: 0.46 },
      { filter: 'none' },
    ],
    490,
    350
  );
  if (t.level.mimic && next && bid.body) {
    fly(source, find('.rival .mk-portrait'), 'body', bid.body, 420, '盗梦');
  }
  if (bid.raise)
    play(
      find('.mk-rule'),
      [
        { transform: 'scale(1.08)', opacity: 0.4 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      300,
      180
    );
  return new Promise<void>((resolve) => {
    const audio = window.setTimeout(chime, 365);
    const finish = () => {
      clearTimeout(audio);
      clearTimeout(timeout);
      signal.removeEventListener('abort', finish);
      animations.forEach((a) => a.cancel());
      parent.replaceChildren();
      resolve();
    };
    const timeout = window.setTimeout(finish, next ? 1170 : 930);
    signal.addEventListener('abort', finish, { once: true });
  });
}
