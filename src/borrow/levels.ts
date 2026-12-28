export type Point = readonly [x: number, y: number];

export interface BorrowLevel {
  readonly id: string;
  readonly number: 21 | 22;
  readonly name: string;
  readonly description: string;
  /** Shadow centers on a 1000 × 600 plane, one stop per beat. */
  readonly paths: readonly (readonly Point[])[];
  readonly goal: Point;
  readonly star: Point;
  readonly radius: Point;
}

export const borrowLevels: readonly BorrowLevel[] = [
  {
    id: 'borrow21',
    number: 21,
    name: '末班渡船',
    description: '钉住船影，等青船靠近，换船回到旅人脚下。',
    paths: [
      [[139,465],[282,493],[438,463],[283,482],[121,450],[172,406],[307,398],[259,428],[157,412]],
      [[615,367],[690,399],[710,434],[601,440],[499,437],[595,340],[711,324],[824,369],[728,355]],
    ],
    goal: [912,360],
    star: [644,407],
    radius: [79,31],
  },
  {
    id: 'borrow22',
    number: 22,
    name: '候鸟',
    description: '拔钉时掠过另一只鸟的影子，借它飞向屋顶。',
    paths: [
      [[129,430],[228,511],[365,510],[205,400],[216,320],[365,289],[199,340],[111,402],[188,484],[208,434],[159,336],[102,376]],
      [[537,407],[590,343],[656,318],[616,387],[543,424],[372,395],[452,457],[559,488],[562,403],[618,352],[596,407],[517,461]],
      [[795,414],[784,369],[825,305],[780,367],[816,424],[768,461],[812,512],[784,451],[773,509],[718,479],[629,506],[745,505]],
    ],
    goal: [916,300],
    star: [727,405],
    radius: [62,27],
  },
];
