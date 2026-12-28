export type Point = readonly [number, number];
export type Kind = 'fox' | 'wolf';

export interface BorrowLevel {
  readonly id: string;
  readonly number: 21 | 22;
  readonly name: string;
  readonly description: string;
  readonly speed: number;
  readonly pack: readonly { kind: Kind; hp: number; delay: number; at: Point }[];
  readonly light?: { start: number; speed: number; width: number };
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
];
