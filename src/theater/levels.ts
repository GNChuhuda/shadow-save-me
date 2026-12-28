import { LOWER, UPPER } from './pass';
import { glass, high, STREET } from './storm';
import { concerts, type Concert } from './concert';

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
  motion?: 'lift' | 'rail' | 'pass' | 'storm' | 'concert';
  concert?: Concert;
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
    description: '从箱顶借蓝影跃上高墙，再乘紫影的风飞越断桥。',
    slots: 2,
    motion: 'lift',
    platforms: [
      { left: 0, right: 414, top: 548 },
      { left: 414, right: 680, top: 171 },
      { left: 1056, right: 1200, top: 205 },
    ],
    crate: 211,
    goal: 1130,
    spark: { x: 755, y: 48 },
  },
  {
    // Keep the score key for 双轨. The retired 凌空 used theater13.
    id: 'theater14',
    number: 13,
    name: '双轨',
    description: '在下层牵引缆车，留下折返的影子，去上层换乘。',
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
  {
    // The original number-based theater14 key belongs to 双轨.
    id: 'theater-pass',
    number: 14,
    name: '回传',
    description: '空手排练抛球，再与楼上的自己隔窗传球。',
    slots: 1,
    motion: 'pass',
    platforms: [
      { left: 0, right: 1200, top: UPPER },
      { left: 0, right: 1200, top: LOWER },
    ],
    goal: 75,
    spark: { x: 600, y: 292 },
  },
  {
    id: 'theater15',
    number: 15,
    name: '引雷',
    description: '用影子的落点引雷，借吊箱登高，折返跃下碎桥。',
    slots: 1,
    motion: 'storm',
    platforms: [
      { left: 0, right: glass.left, top: glass.top },
      { left: glass.right, right: high.left, top: glass.top },
      high,
      { left: 0, right: 1200, top: STREET },
    ],
    goal: 1110,
    spark: { x: 450, y: 202 },
  },
  ...concerts,
];
