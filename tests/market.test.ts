import { describe, expect, it } from 'vitest';
import {
  available,
  commit,
  deal,
  earnedStar,
  offer,
  preview,
  suggest,
  type Play,
  type Table,
} from '../src/market/engine';
import { marketLevels, type CardId, type MarketLevel } from '../src/market/levels';

const first = marketLevels.find((level) => level.number === 31)!;
const second = marketLevels.find((level) => level.number === 32)!;

function pick(level: MarketLevel, id: CardId, side: 0 | 1 = 0): Play {
  return { card: level.cards.find((card) => card.id === id)!, side };
}

describe('第四章 · 双面牌与留影', () => {
  it('打出 0 点也会消耗手牌，另一面只参与下一轮', () => {
    const start = deal(first);
    const moon = pick(first, 'moon', 1);
    const bid = preview(start, moon);
    expect(bid).toMatchObject({ body: 0, echo: 0, reserve: 5, won: false });
    const next = commit(start, moon);
    expect(next.bids).toEqual([bid]);
    expect(next).toMatchObject({ player: 0, rival: 1 });
    expect(available(next, moon.card)).toBe(false);
    const third = commit(next, pick(first, 'firefly'));
    expect(third.bids[1]).toMatchObject({ body: 4, echo: 5, reserve: 1, price: 5, raise: 0, won: true });
    expect(offer(third).echo).toBe(1);
  });

  it('同点归对手，预览和结算一致，胜负确定后不能继续出牌', () => {
    const a = commit(deal(first), pick(first, 'mist'));
    const b = commit(a, pick(first, 'firefly'));
    const play = pick(first, 'stars', 1);
    const tie = preview(b, play);
    expect(tie).toMatchObject({ body: 2, echo: 1, price: 3, won: false });
    const lost = commit(b, play);
    expect(lost.bids.at(-1)).toEqual(tie);
    expect(lost).toMatchObject({ result: 'lost', rival: 3, player: 0 });
    const unused = pick(first, 'moon');
    expect(available(lost, unused.card)).toBe(false);
    expect(() => commit(lost, unused)).toThrow();
    expect(suggest(lost)).toBeUndefined();
    expect(earnedStar(lost)).toBe(false);
  });

  it('翻面不能重复出同一张牌，拒绝伪造牌和无效面', () => {
    const moon = pick(first, 'moon');
    const t = commit(deal(first), moon);
    expect(() => commit(t, { ...moon, side: 1 })).toThrow();
    const stars = pick(first, 'stars');
    expect(() => preview(t, { ...stars, card: { ...stars.card } })).toThrow();
    expect(() => preview(t, { ...stars, side: 2 } as unknown as Play)).toThrow();
    expect(t.bids).toHaveLength(1);
  });

  it('判印在影牌达到 3 点时生效，试选和求提示均不消耗。撤回可分支重打', () => {
    const start = deal(second);
    const before = commit(start, pick(second, 'lantern', 1));
    const moon = pick(second, 'moon');
    expect(offer(before)).toMatchObject({ echo: 3, raise: 3, spent: false });
    expect(preview(before, moon).won).toBe(true);
    expect(preview(before, { ...moon, side: 1 }).won).toBe(false);
    expect(suggest(before)).toBeDefined();
    const after = commit(before, moon);
    expect(offer(after)).toMatchObject({ echo: 0, spent: true, raise: 0 });
    expect(before).toMatchObject({ player: 0, rival: 1, result: 'play' });
    expect(before.bids).toHaveLength(1);
    expect(available(before, moon.card)).toBe(true);
    expect(offer(before)).toMatchObject({ echo: 3, raise: 3, spent: false });
    expect(start).toEqual(deal(second));
    const alt = commit(before, { ...moon, side: 1 });
    expect(offer(alt)).toMatchObject({ echo: 5, spent: true, raise: 0 });
    expect(offer(after).echo).toBe(0);
  });

  it('先让出两轮并诱出判印，随后两次拿下三灯局，超过五盏也不截断', () => {
    const route = [
      pick(second, 'lantern', 1),
      pick(second, 'moon', 1),
      pick(second, 'mist', 1),
      pick(second, 'stars'),
      pick(second, 'firefly'),
    ];
    const won = route.reduce(commit, deal(second));
    expect(won.bids.map((b) => b.raise)).toEqual([0, 3, 0, 0, 0]);
    expect(won.bids.map((b) => b.won)).toEqual([false, false, true, true, true]);
    expect(won.bids[2]).toMatchObject({ body: 1, echo: 5, price: 5, lamps: 3 });
    expect(won).toMatchObject({ result: 'won', player: 7, rival: 2 });
    expect(earnedStar(won)).toBe(true);
  });

  it('影牌只有 2 点时保留判印，下轮再触发，加价后的平手仍归对手', () => {
    const a = commit(deal(second), pick(second, 'stars'));
    expect(offer(a)).toMatchObject({ echo: 2, raise: 0, spent: false });
    const b = commit(a, pick(second, 'moon', 1));
    expect(offer(b)).toMatchObject({ echo: 5, price: 5, raise: 3, spent: false });
    expect(commit(b, pick(second, 'lantern'))).toMatchObject({ result: 'lost', rival: 5, player: 0 });
  });

  it('有牌可出但已经不能取胜时不给虚假提示，回到上一手仍有解', () => {
    const before = commit(deal(second), pick(second, 'moon'));
    const trapped = commit(before, pick(second, 'firefly'));
    expect(trapped.result).toBe('play');
    expect(available(trapped, pick(second, 'mist').card)).toBe(true);
    expect(suggest(trapped)).toBeUndefined();
    expect(suggest(before)).toBeDefined();
  });
});

describe.each([
  { level: first, shortest: 3 },
  { level: second, shortest: 4 },
])('第四章 · $level.name', ({ level, shortest }) => {
  it('穷举两面与出牌顺序，所有分支均有胜负，存在多种开局和摘星路线', () => {
    const totals = { wins: 0, losses: 0, stars: 0, invalid: 0, best: Infinity };
    const openings = new Set<CardId>();
    function explore(t: Table) {
      const count = t.bids.length;
      const total = level.lots.slice(0, count).reduce((sum, lot) => sum + lot.lamps, 0);
      const result = t.player >= level.goal ? 'won' : t.rival >= level.goal ? 'lost' : 'play';
      if (t.result !== result || total !== t.player + t.rival) totals.invalid++;
      if (t.result === 'play') {
        const remaining = level.cards.filter((card) => available(t, card));
        if (!remaining.length || remaining.length + count !== level.cards.length) totals.invalid++;
        for (const card of remaining) {
          explore(commit(t, { card, side: 0 }));
          explore(commit(t, { card, side: 1 }));
        }
        return;
      }
      const star = result === 'won' && (level.number === 31 ? count === 3 : t.player >= 7);
      if (earnedStar(t) !== star) totals.invalid++;
      if (star) totals.stars++;
      if (result === 'lost') totals.losses++;
      else {
        totals.wins++;
        totals.best = Math.min(totals.best, count);
        openings.add(t.bids[0].card.id);
      }
    }
    explore(deal(level));
    expect(totals.invalid).toBe(0);
    expect(totals.best).toBe(shortest);
    expect(totals.losses).toBeGreaterThan(0);
    expect(totals.stars).toBeGreaterThan(0);
    expect(totals.wins).toBeGreaterThan(totals.stars);
    expect(openings.size).toBeGreaterThan(1);
  });

  it('连续使用提示能以最少回合取胜，胜利后停止提示', () => {
    let t = deal(level);
    for (let round = 0; round < shortest; round++) {
      const play = suggest(t);
      expect(play).toBeDefined();
      t = commit(t, play!);
    }
    expect(t.result).toBe('won');
    expect(earnedStar(t)).toBe(level.number === 31);
    expect(suggest(t)).toBeUndefined();
    expect(() => commit(t, pick(level, 'mist'))).toThrow();
  });
});
