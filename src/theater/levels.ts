export interface Platform {
  left: number;
  right: number;
  top: number;
}

export interface TheaterLevel {
  id: string;
  number: number;
  name: string;
  description: string;
  slots: 1 | 2;
  platforms: Platform[];
  /** Initial center of the wheeled crate on the first platform. */
  crate?: number;
  goal: number;
  spark: { x: number; y: number };
}

export const theaterLevels: readonly TheaterLevel[] = [
  {
    id: 'theater11',
    number: 11,
    name: '借肩',
    description: '留下奔跑的自己，借影子的肩膀跃上钟楼。',
    slots: 1,
    platforms: [
      { left: 0, right: 540, top: 488 },
      { left: 540, right: 812, top: 255 },
      { left: 902, right: 1200, top: 200 },
    ],
    goal: 1100,
    spark: { x: 864, y: 107 },
  },
  {
    id: 'theater12',
    number: 12,
    name: '乘风',
    description: '挪动货箱，让两道影子接力送你飞越断桥。',
    slots: 2,
    platforms: [
      { left: 0, right: 414, top: 495 },
      { left: 414, right: 680, top: 179 },
      { left: 1056, right: 1200, top: 205 },
    ],
    crate: 211,
    goal: 1130,
    spark: { x: 755, y: 48 },
  },
];
