export type CardId = 'moon' | 'firefly' | 'stars' | 'lantern' | 'mist' | 'loom';

export interface MarketCard {
  readonly id: CardId;
  readonly name: string;
  readonly faces: readonly [number, number];
}

export interface MarketLevel {
  readonly id: string;
  readonly number: 31 | 32 | 33 | 34 | 35 | 36 | 37 | 38 | 39 | 40;
  readonly name: string;
  readonly description: string;
  readonly opponent: string;
  readonly portrait: 'dealer' | 'judge' | 'pearl' | 'weaver' | 'crow' | 'regent';
  readonly cards: readonly MarketCard[];
  readonly lots: readonly { price: number; lamps: number; exact?: boolean }[];
  readonly seal?: { threshold: number; raise: number };
  readonly delay?: 2;
  readonly masks?: boolean;
  readonly mimic?: boolean;
  readonly bottle?: boolean;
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

const woven: readonly MarketCard[] = cards.map((c) =>
  c.id === 'lantern' ? { id: 'loom', name: '锦梭', faces: [3, 1] } : c
);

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
  {
    id: 'market33',
    number: 33,
    name: '采珠',
    opponent: '鲛珠客',
    portrait: 'pearl',
    description: '青色珠局须刚好凑够点数，多一点也会震碎珍珠。',
    cards,
    goal: 5,
    lots: [
      { price: 3, lamps: 1 },
      { price: 4, lamps: 1, exact: true },
      { price: 6, lamps: 3, exact: true },
      { price: 5, lamps: 1 },
      { price: 6, lamps: 3, exact: true },
    ],
    star: '一局夺得七盏灯',
    challenge: { minLamps: 7 },
  },
  {
    id: 'market34',
    number: 34,
    name: '藏潮',
    opponent: '鲛珠客',
    portrait: 'pearl',
    description: '潮瓶可暂存一次本轮影牌。等大局再开瓶，和新影牌一起打出。',
    cards,
    goal: 5,
    bottle: true,
    lots: [
      { price: 3, lamps: 1 },
      { price: 4, lamps: 1 },
      { price: 10, lamps: 3 },
      { price: 4, lamps: 2 },
      { price: 8, lamps: 2 },
    ],
    star: '四轮内取胜',
    challenge: { maxRounds: 4 },
  },
  {
    id: 'market35',
    number: 35,
    name: '续梦',
    opponent: '织梦师',
    portrait: 'weaver',
    description: '锦梭上半面可续用本轮影牌。先留大影，再让它替你多出一次。',
    cards: woven,
    goal: 5,
    lots: [
      { price: 4, lamps: 1 },
      { price: 5, lamps: 1 },
      { price: 7, lamps: 3 },
      { price: 5, lamps: 1 },
      { price: 6, lamps: 3 },
    ],
    star: '一局夺得七盏灯',
    challenge: { minLamps: 7 },
  },
  {
    id: 'market36',
    number: 36,
    name: '盗梦',
    opponent: '织梦师',
    portrait: 'weaver',
    description: '织梦师会把你上轮打出的本体牌点加到她的出价里。',
    cards: woven,
    goal: 5,
    mimic: true,
    lots: [
      { price: 4, lamps: 1 },
      { price: 3, lamps: 1 },
      { price: 6, lamps: 3 },
      { price: 3, lamps: 1 },
      { price: 5, lamps: 3 },
    ],
    star: '一局夺得六盏灯',
    challenge: { minLamps: 6 },
  },
  {
    id: 'market37',
    number: 37,
    name: '隔夜',
    opponent: '墨羽侯',
    portrait: 'crow',
    description: '影牌推迟两轮才抵达。第一轮决定第三轮，每张牌的落点都标在桌上。',
    cards,
    goal: 5,
    delay: 2,
    lots: [
      { price: 3, lamps: 1 },
      { price: 4, lamps: 1 },
      { price: 6, lamps: 3 },
      { price: 5, lamps: 1 },
      { price: 6, lamps: 3 },
    ],
    star: '一局夺得六盏灯',
    challenge: { minLamps: 6 },
  },
  {
    id: 'market38',
    number: 38,
    name: '穿梭',
    opponent: '墨羽侯',
    portrait: 'crow',
    description: '墨羽侯用珠局封住尾声。锦梭能让一张影牌在第三、第五轮两次抵达。',
    cards: woven,
    goal: 5,
    delay: 2,
    lots: [
      { price: 3, lamps: 1 },
      { price: 4, lamps: 1, exact: true },
      { price: 7, lamps: 3 },
      { price: 5, lamps: 1, exact: true },
      { price: 8, lamps: 3, exact: true },
    ],
    star: '一局夺得七盏灯',
    challenge: { minLamps: 7 },
  },
  {
    id: 'market39',
    number: 39,
    name: '两相',
    opponent: '夜市之主',
    portrait: 'regent',
    description: '你赢，他借走本体点数。你输，他改摆珠局。试选时可预见下轮。',
    cards,
    goal: 5,
    masks: true,
    lots: [
      { price: 3, lamps: 1 },
      { price: 4, lamps: 1 },
      { price: 7, lamps: 3 },
      { price: 6, lamps: 1 },
      { price: 6, lamps: 3 },
    ],
    star: '一局夺得七盏灯',
    challenge: { minLamps: 7 },
  },
  {
    id: 'market40',
    number: 40,
    name: '长明',
    opponent: '夜市之主',
    portrait: 'regent',
    description: '日月换相，争最后两场三灯局。用锦梭复制强影，再用潮瓶送到需要它的时刻。',
    cards: woven,
    goal: 5,
    masks: true,
    bottle: true,
    lots: [
      { price: 3, lamps: 1 },
      { price: 4, lamps: 1 },
      { price: 8, lamps: 3 },
      { price: 6, lamps: 1 },
      { price: 9, lamps: 3 },
    ],
    star: '一局夺得七盏灯',
    challenge: { minLamps: 7 },
  },
];
