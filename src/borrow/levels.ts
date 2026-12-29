export type Point = readonly [number, number];
export type Kind = 'fox' | 'wolf';
type Receiver = readonly [angle: number, direction: 1 | -1];

export interface BorrowLevel {
  readonly id: string;
  readonly number: 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30;
  readonly name: string;
  readonly description: string;
  readonly speed: number;
  readonly pack: readonly { kind: Kind; hp: number; delay: number; at: Point }[];
  readonly light?: { start: number; speed: number; width: number };
  readonly weave?: { readonly gold: number; readonly defend: boolean };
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
  {
    id: 'hunt27',
    number: 27,
    name: '织影',
    description: '白燕织墙，逼紫狼绕行。等狼回跳，金乌折返收网。末波试试一网双擒。',
    speed: 1.04,
    weave: { gold: -3.04, defend: false },
    pack: [
      { kind: 'wolf', hp: 2, at: [-0.85, 0.06], delay: 0.85 },
      { kind: 'wolf', hp: 2, at: [0.82, -0.34], delay: 1.16 },
    ],
  },
  {
    id: 'hunt28',
    number: 28,
    name: '弃影',
    description: '白狐越墙诱你收网，紫狼趁隙冲灯。撑过三波，至少保住两盏灯。',
    speed: 1.09,
    weave: { gold: -3.22, defend: true },
    pack: [
      { kind: 'wolf', hp: 2, at: [-0.82, 0.26], delay: 2.35 },
      { kind: 'fox', hp: 2, at: [-0.8, -0.45], delay: 0.92 },
    ],
  },
  {
    id: 'hunt29',
    number: 29,
    name: '借刃',
    description: '织墙只能拦路。三秒后，巨眼会沿红线斩下。把敌人留在线上，自己躲开。',
    speed: 1.03,
    pack: [
      { kind: 'wolf', hp: 2, at: [-0.84, 0.1], delay: 0.78 },
      { kind: 'fox', hp: 2, at: [0.71, -0.37], delay: 1.2 },
    ],
  },
  {
    id: 'hunt30',
    number: 30,
    name: '蚀日',
    description: '迎战无相。诱爪破甲、传火封印，最后借三秒前的对称分身反击。',
    speed: 1.04,
    pack: [
      { kind: 'wolf', hp: 2, at: [0.16, 0.3], delay: 0 },
      { kind: 'fox', hp: 2, at: [-0.33, -0.48], delay: 0 },
      { kind: 'wolf', hp: 2, at: [0.6, 0.28], delay: 0 },
    ],
  },
];
