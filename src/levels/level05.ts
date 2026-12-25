import { defineLevel } from './schema';

export const level05 = defineLevel({
  id: 'level05',
  number: 5,
  title: '潮汐回廊',
  tagline: '光闸随脚步起落。穿过第一扇门后，下一道闸会开吗？',
  description: '每三步循环一次。让影子踩开关的同时，还要给下一道光闸留对节拍。',
  map: [
    '###############',
    '#...###.....#E#',
    '#.#.###1###.#.#',
    '#.#.#1.G2.#.#.#',
    '#S#..A2##.#.#I#',
    '#.##.###..#.#2#',
    '#..#.#.2.#..#H#',
    '##.#.#.#.#.#1B#',
    '#....#..1..#C2#',
    '########.....##',
    '###############',
  ],
  delay: 3,
  theme: 'tidal-clock',
  labelOffsets: {
    A: [-1.3, 1.3], G: [1.8, -1.3], C: [-0.7, 1.5],
    H: [-1.6, -0.8], B: [1.6, 0.3], I: [1.4, -0.6],
  },
  routes: [
    { id: 'first', label: '① 号线', via: { x: 7, y: 2 } },
    { id: 'second', label: '② 号线', via: { x: 8, y: 3 } },
  ],
  assistByDefault: false,
  initialFeedback: '下一步是第几拍，就能进几号光闸。',
  victoryText: '影子踩到 C 和 B 的两拍之间，你恰好穿过了最后一道光闸。',
  guide: {
    steps: [
      '每走一步推进一拍，按 <b>① ② ③</b> 循环。只在数字相同的那一拍能进入光闸。',
      '第 ③ 拍两种闸都不能进。站在闸上可以离开，撞闸不计步。',
      '进入回声门时，影子仍要踩在同色开关上。',
    ],
    detailTitle: '怎样换拍？',
    detail: '停下来想多久都行。试试走远一点，或折返两步，再看下一拍。',
    goal: '最短 39 步',
  },
  mechanics: {
    allowWait: false,
    pulse: true,
    instantGates: [
      {
        tile: 'G',
        ghostSwitch: 'A',
        blockedMessage: '进 G 时，影子要踩在 A 上。',
        passedMessage: '已过 G。两条路线都通向 C。',
      },
      {
        tile: 'H',
        ghostSwitch: 'C',
        blockedMessage: '进 H 时，影子要踩在 C 上。',
        passedMessage: '已过 H。下一拍能进光闸吗？',
      },
      {
        tile: 'I',
        ghostSwitch: 'B',
        blockedMessage: '进 I 时，影子要踩在 B 上。',
        passedMessage: '已过 I，出口在上方。',
      },
    ],
    exit: { tile: 'E' },
  },
  hints: [
    '提示 1 / 3：G 两侧的光闸相隔三步。进门前选的数字，和出门后有什么关系？',
    '提示 2 / 3：从 A 走①再出①，或走②再出②。最后从 C 走②踩 B，通过 H 后才能接上②和 I。',
    '提示 3 / 3：② 号线的 39 步路线：↑ ↑ ↑ → → ↓ ↓ ↓ → → → ↑ → → → ↓ ↓ ← ↓ ← ← ↓ ↓ → → → → ↓ → → ↑ → ↑ ↑ ↑ ↑ ↑ ↑ ↑。',
  ],
  verifiedRoute: [
    // Approach A from the north, then enter the second-beat shutters around G.
    'up', 'up', 'up', 'right', 'right', 'down', 'down', 'down', 'right', 'right',
    'right', 'up', 'right', 'right', 'right', 'down', 'down', 'left', 'down',
    // The west loop adds four moves, lining up both shutters around H.
    'left', 'left', 'down', 'down', 'right', 'right', 'right', 'right',
    'down', 'right', 'right', 'up',
    'right', 'up', 'up', 'up', 'up', 'up', 'up', 'up',
  ],
});
