import type { MarketCard, MarketLevel } from './levels';

export type Bottle = 'store' | 'pour';
export interface Play {
  readonly bottle?: Bottle;
  readonly card: MarketCard;
  readonly side: 0 | 1;
}

export interface Bid extends Play {
  readonly body: number;
  readonly echo: number;
  readonly reserve: number;
  readonly price: number;
  readonly raise: number;
  readonly lamps: number;
  readonly won: boolean;
  readonly exact: boolean;
  readonly held: number;
}

export interface Table {
  readonly level: MarketLevel;
  readonly bids: readonly Bid[];
  readonly player: number;
  readonly rival: number;
  readonly result: 'play' | 'won' | 'lost';
}

export function deal(level: MarketLevel): Table {
  return { level, bids: [], player: 0, rival: 0, result: 'play' };
}

export function available(t: Table, card: MarketCard) {
  return t.result === 'play' && t.level.cards.includes(card) && !t.bids.some((b) => b.card === card);
}

// A prediction reads the previous card only. The seal is consumed by a
// committed bid, including a losing bid, never by turning a card over.
export function bottleAction(t: Table): Bottle | undefined {
  if (!t.level.bottle || t.result !== 'play') return;
  const last = t.bids.at(-1);
  if (last?.held) return 'pour';
  if (last?.reserve && !t.bids.some((b) => b.bottle) && t.bids.length + 1 < t.level.lots.length)
    return 'store';
}

export function offer(t: Table, bottle?: Bottle) {
  if (bottle && bottle !== bottleAction(t)) throw Error('潮瓶不可用');
  const { lots, seal } = t.level;
  const index = t.bids.length;
  const last = t.bids.at(-(t.level.delay ?? 1));
  const raw = last?.reserve ?? 0;
  const saved = last?.held ?? 0;
  const echo = bottle === 'store' ? 0 : raw + (bottle === 'pour' ? saved : 0);
  const held = bottle === 'store' ? raw : bottle === 'pour' ? 0 : saved;
  const spent = !!seal && t.bids.some((b) => b.raise > 0);
  const previous = t.bids.at(-1);
  const exact = t.level.masks ? !!previous && !previous.won : !!lots[index].exact;
  const raise =
    t.level.mimic || (t.level.masks && previous?.won)
      ? (previous?.body ?? 0)
      : !spent && seal && echo >= seal.threshold
        ? seal.raise
        : 0;
  return { ...lots[index], exact, echo, held, raise, spent };
}

export function preview(t: Table, play: Play): Bid {
  if (!available(t, play.card) || (play.side !== 0 && play.side !== 1)) throw new Error('这张牌无法出场');
  const { price, lamps, echo, raise, exact = false, held } = offer(t, play.bottle);
  const body = play.card.faces[play.side];
  const reserve = play.card.id === 'loom' && play.side === 0 ? echo : play.card.faces[1 - play.side];
  const sum = body + echo;
  const target = price + raise;
  return {
    ...play,
    body,
    echo,
    reserve,
    price,
    raise,
    lamps,
    exact,
    held,
    won: exact ? sum === target : sum > target,
  };
}

export function commit(t: Table, play: Play): Table {
  const bid = preview(t, play);
  const player = t.player + (bid.won ? bid.lamps : 0);
  const rival = t.rival + (bid.won ? 0 : bid.lamps);
  const { goal } = t.level;
  return {
    level: t.level,
    bids: [...t.bids, bid],
    player,
    rival,
    result: player >= goal ? 'won' : rival >= goal ? 'lost' : 'play',
  };
}

export function earnedStar(t: Table) {
  const goal = t.level.challenge;
  return (
    t.result === 'won' &&
    ('maxRounds' in goal ? t.bids.length <= goal.maxRounds : t.player >= goal.minLamps)
  );
}

// Include both states of the optional bottle. Only run on explicit
// requests for a hint. Prefer lines requiring the fewest further bids.
export function suggest(t: Table): Play | undefined {
  if (t.result !== 'play') return;
  let shortest = Infinity;
  let choice: Play | undefined;
  function search(current: Table, first?: Play) {
    if (current.bids.length >= shortest || current.result === 'lost') return;
    if (current.result === 'won') {
      shortest = current.bids.length;
      choice = first;
      return;
    }
    for (const card of current.level.cards) {
      if (!available(current, card)) continue;
      for (const side of [0, 1] as const) {
        const extra = bottleAction(current);
        for (const bottle of extra ? [undefined, extra] : [undefined]) {
          const play = { card, side, bottle };
          search(commit(current, play), first ?? play);
        }
      }
    }
  }
  search(t);
  return choice;
}
