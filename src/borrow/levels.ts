export type Point = readonly [number, number];
export type Kind = 'fox' | 'wolf';
type Receiver = readonly [angle: number, direction: 1 | -1];

export interface BorrowLevel {
  readonly id: string;
  readonly number: 21 | 22 | 23 | 24 | 25 | 26;
  readonly name: string;
  readonly description: string;
  readonly speed: number;
  readonly pack: readonly { kind: Kind; hp: number; delay: number; at: Point }[];
  readonly light?: { start: number; speed: number; width: number };
  readonly relay?: {
    readonly gold: number;
    readonly wolfSpeed: number;
    readonly flight: number;
    readonly receivers: readonly [Receiver, Receiver, Receiver, Receiver];
  };
}

export const borrowLevels: readonly BorrowLevel[] = [
  {
    id: 'hunt21',
    number: 21,
    name: '反猎',
    description: '借白鸟的影子弹向赤狐。诱它扑空，击破最后一层狐盾。',
    speed: 0.84,
    pack: [{ kind: 'fox', hp: 3, delay: 1.62, at: [0.07, -0.08] }],
  },
  {
    id: 'hunt22',
    number: 22,
    name: '围猎',
    description: '赤狐追你，紫狼抢鸟影。在青灯下钉影，借光破盾。',
    speed: 0.93,
    pack: [
      { kind: 'fox', hp: 2, delay: 1.68, at: [-0.18, 0.29] },
      { kind: 'wolf', hp: 2, delay: 3.85, at: [0.48, -0.33] },
    ],
    light: { start: 1.91, speed: 0.32, width: 0.44 },
  },
  {
    id: 'hunt23',
    number: 23,
    name: '夺影',
    description: '白燕击飞紫狼的火，金乌回弹取火。先送三盏到左台获胜。',
    speed: 1.06,
    pack: [{ kind: 'wolf', hp: 3, at: [0.39, -0.14], delay: 1 }],
  },
  {
    id: 'hunt24',
    number: 24,
    name: '诈影',
    description: '虚影重演你的足迹。诱白狐撞碎三盏镇影灯，识破佯攻再反击。',
    speed: 0.85,
    pack: [{ kind: 'fox', hp: 1, at: [0.19, -0.08], delay: 2.1 }],
  },
  {
    id: 'hunt25',
    number: 25,
    name: '传影',
    description: '白燕击飞灵火，金乌用影线凌空接住。抢先送回左台三盏。',
    speed: 1.04,
    relay: {
      gold: -1.98, wolfSpeed: 0.102, flight: 2.3,
      receivers: [[0.12, 1], [1.43, 1], [0.34, 1], [-1.67, 1]],
    },
    pack: [{ kind: 'wolf', hp: 3, at: [0.16, 0.28], delay: 0.9 }],
  },
  {
    id: 'hunt26',
    number: 26,
    name: '截影',
    description: '白狐会预判接火点。诱它扑向红爪，再用金乌折返接火。',
    speed: 1.12,
    relay: {
      gold: -1.33, wolfSpeed: 0.118, flight: 2.1,
      receivers: [[1.42, -1], [-1.48, 1], [0.24, -1], [-0.51, 1]],
    },
    pack: [
      { kind: 'wolf', hp: 3, at: [0.16, 0.3], delay: 0.65 },
      { kind: 'fox', hp: 3, at: [-0.33, -0.48], delay: 0 },
    ],
  },
];
