import { describe, expect, it } from 'vitest';
import {
  available,
  bottleAction,
  commit,
  deal,
  earnedStar,
  preview,
  suggest,
  type Table,
} from '../src/market/engine';
import { marketLevels } from '../src/market/levels';

const routes: [number, string][] = [
  [33, '03856'],
  [34, '1s3r46'],
  [35, '81634'],
  [36, '41836'],
  [37, '16582'],
  [38, '12684'],
  [39, '21856'],
  [40, '216s4r8'],
];

function play(t: Table, face: number) {
  return { card: t.level.cards[face >> 1], side: (face % 2) as 0 | 1 };
}
function replay(n: number, route: string) {
  return route.match(/[sr]?\d/g)!.reduce(
    (t, f) =>
      commit(t, {
        ...play(t, Number(f.at(-1))),
        bottle: f.startsWith('s') ? 'store' : f.startsWith('r') ? 'pour' : undefined,
      }),
    deal(marketLevels[n - 31])
  );
}

describe.each(routes)('影市 %i', (number, route) => {
  const level = marketLevels[number - 31];
  it('摘星路线与关卡编号匹配，提示能独立通关', () => {
    expect(level.number).toBe(number);
    expect(earnedStar(replay(number, route))).toBe(true);
    let t = deal(level);
    while (t.result === 'play') {
      const choice = suggest(t);
      expect(choice).toBeDefined();
      t = commit(t, choice!);
    }
    expect(t.result).toBe('won');
  });
  it('穷举合法路线，预览与结算一致，必须保留多条胜路和额外摘星挑战', () => {
    let wins = 0,
      stars = 0,
      losses = 0;
    const openings = new Set<string>();
    function walk(t: Table) {
      if (t.result !== 'play') {
        if (t.result === 'lost') losses++;
        else {
          wins++;
          openings.add(t.bids[0].card.id);
          if (earnedStar(t)) stars++;
        }
        return;
      }
      if (t.bids.length >= level.lots.length) throw Error('耗尽手牌仍未决胜');
      for (const card of level.cards)
        if (available(t, card)) {
          for (const side of [0, 1] as const) {
            const extra = bottleAction(t);
            for (const bottle of extra ? [undefined, extra] : [undefined]) {
              const choice = { card, side, bottle };
              const bid = preview(t, choice);
              const next = commit(t, choice);
              if (
                JSON.stringify(bid) !== JSON.stringify(next.bids.at(-1)) ||
                next.player !== t.player + (bid.won ? bid.lamps : 0) ||
                next.rival !== t.rival + (bid.won ? 0 : bid.lamps)
              )
                throw Error('预览不一致');
              walk(next);
            }
          }
        }
    }
    walk(deal(level));
    expect(openings.size).toBeGreaterThan(1);
    expect(stars).toBeGreaterThan(0);
    expect(wins).toBeGreaterThan(stars);
    expect(losses).toBeGreaterThan(wins);
  });
});

it('珠局点数过高也输，刚好合点才赢', () => {
  expect(replay(33, '02').bids[1]).toMatchObject({ exact: true, won: true });
  expect(replay(33, '20').bids[1]).toMatchObject({ exact: true, won: false });
});

it('存影不计本轮，放影只能用一次，回退后仍能使用', () => {
  const saved = replay(34, '1s3');
  expect(saved.bids[1]).toMatchObject({ echo: 0, held: 5 });
  const released = replay(34, '1s3r4');
  expect(released.bids[2]).toMatchObject({ echo: 9, held: 0, won: true });
  expect(bottleAction(saved)).toBe('pour');
  expect(bottleAction(released)).toBeUndefined();
  expect(() => commit(released, { ...play(released, 6), bottle: 'pour' })).toThrow();
});

it('锦梭上面复制入场影子，下面照常留三点', () => {
  expect(replay(35, '16').bids[1]).toMatchObject({ body: 3, echo: 5, reserve: 5 });
  expect(replay(35, '17').bids[1]).toMatchObject({ body: 1, echo: 5, reserve: 3 });
  expect(replay(35, '6').bids[0].reserve).toBe(0);
});

it('盗梦每次只偷上轮本体，不叠加影点或更早的牌', () => {
  const t = replay(36, '418');
  expect(t.bids.map((b) => b.raise)).toEqual([0, 3, 0]);
  expect(t.bids[2].echo).toBe(5);
});

it('隔夜的前两轮没有影子，第三轮起按队列抵达', () => {
  expect(replay(37, '16582').bids.map((b) => b.echo)).toEqual([0, 0, 5, 0, 3]);
});

it('隔轮续影让首轮满月在第三、第五轮两次贡献 5 点', () => {
  const t = replay(38, '12684');
  expect(t.bids.map((b) => b.echo)).toEqual([0, 0, 5, 1, 5]);
  expect(t.bids[4]).toMatchObject({ exact: true, body: 3, won: true });
});

it('双面根据胜负改出价，输转珠局，赢则借走本体', () => {
  const t = replay(39, '21856');
  expect(t.bids.map((b) => b.exact)).toEqual([false, false, true, false, true]);
  expect(t.bids.map((b) => b.raise)).toEqual([0, 4, 0, 2, 0]);
});

it('终局须有潮瓶，锦梭复制的影牌能够入瓶并在终轮放出', () => {
  const t = replay(40, '216s4r8');
  expect(t.bids[2]).toMatchObject({ exact: true, reserve: 5, won: true });
  expect(t.bids[3]).toMatchObject({ held: 5, echo: 0 });
  expect(t.bids[4]).toMatchObject({ echo: 7, body: 2, won: true, exact: true });
  expect(suggest(deal({ ...t.level, bottle: false }))).toBeUndefined();
  expect(marketLevels.map((l) => l.number)).toEqual([31, 32, 33, 34, 35, 36, 37, 38, 39, 40]);
});
