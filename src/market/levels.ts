export type CardId = 'moon' | 'firefly' | 'stars' | 'lantern' | 'mist';

export interface MarketCard {
  readonly id: CardId;
  readonly name: string;
  readonly faces: readonly [number, number];
}

export interface MarketLevel {
  readonly id: string;
  readonly number: 31 | 32;
  readonly name: string;
  readonly description: string;
  readonly opponent: string;
  readonly portrait: 'dealer' | 'judge';
  readonly cards: readonly MarketCard[];
  readonly lots: readonly { price: number; lamps: number }[];
  readonly seal?: { threshold: number; raise: number };
  readonly goal: number;
  readonly star: string;
  readonly challenge: { maxRounds: number } | { minLamps: number };
}

const cards: readonly MarketCard[] = [
  { id: 'moon', name: '满月', faces: [5, 0] },
  { id: 'firefly', name: '流萤', faces: [4, 1] },
  { id: 'stars', name: '双星', faces: [3, 2] },
  { id: 'lantern', name: '残灯', faces: [3, 0] },
  { id: 'mist', name: '薄雾', faces: [2, 1] },
];

export const marketLevels: readonly MarketLevel[] = [
  {
    id: 'market31',
    number: 31,
    name: '初契',
    opponent: '执扇客',
    portrait: 'dealer',
    description: '选一面出牌，另一面由影子在下轮打出。先得三盏灯。',
    cards,
    goal: 3,
    lots: [2, 5, 3, 5, 3].map((price) => ({ price, lamps: 1 })),
    star: '三轮连胜',
    challenge: { maxRounds: 3 },
  },
  {
    id: 'market32',
    number: 32,
    name: '舍得',
    opponent: '绯衣判官',
    portrait: 'judge',
    description: '判官会对强影牌加价一次。看准三灯局，先得五盏灯。',
    cards,
    goal: 5,
    seal: { threshold: 3, raise: 3 },
    lots: [
      { price: 4, lamps: 1 },
      { price: 3, lamps: 1 },
      { price: 5, lamps: 3 },
      { price: 4, lamps: 1 },
      { price: 5, lamps: 3 },
    ],
    star: '一局夺得七盏灯',
    challenge: { minLamps: 7 },
  },
];
