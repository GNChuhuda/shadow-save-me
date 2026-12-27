import type { OrbitLevel } from './engine';

export const orbitLevels: readonly OrbitLevel[] = [
  {
    id: 'level11',
    number: 11,
    title: '初弦',
    start: 0,
    targets: [{ ray: 2, goal: 11 }],
    par: 4,
  },
  {
    id: 'level12',
    number: 12,
    title: '昨日之角',
    start: 0,
    targets: [
      { ray: 6.5, goal: 4 },
      { ray: 10.5, goal: 1 },
    ],
    par: 7,
  },
];
