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
  motion?: 'lift' | 'rail';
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
  {
    id: 'theater13',
    number: 13,
    name: '凌空',
    description: '抢先起跳，借影子腾空的一瞬越过高墙。',
    slots: 1,
    motion: 'lift',
    platforms: [
      { left: 0, right: 628, top: 504 },
      { left: 628, right: 886, top: 176 },
      { left: 1024, right: 1200, top: 214 },
    ],
    goal: 1112,
    spark: { x: 952, y: 49 },
  },
  {
    id: 'theater14',
    number: 14,
    name: '双轨',
    description: '录下折返跑，换乘两辆反向行驶的缆车。',
    slots: 1,
    motion: 'rail',
    platforms: [
      { left: 0, right: 180, top: 425 },
      { left: 180, right: 1050, top: 512 },
      { left: 1050, right: 1200, top: 166 },
    ],
    goal: 1130,
    spark: { x: 636, y: 204 },
  },
];
