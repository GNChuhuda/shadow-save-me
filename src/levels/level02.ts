import { defineLevel } from './schema';

export const level02 = defineLevel({
  id: 'level02-v3',
  number: 2,
  title: '交错的脚步',
  tagline: '同一扇门，两条出路。你能把它们都走通吗？',
  description: '在进入 G 前，先决定如何通过 H 或 I。两条路线都通向终点。',
  map: [
    '#############',
    '#......#...E#',
    '#.#.##.#..#.#',
    '#.#.A.B#..#.#',
    '#S##C.GH..#.#',
    '#.##...####.#',
    '#....#I.....#',
    '#############',
  ],
  delay: 3,
  theme: 'twin-belfry',
  labelOffsets: {
    A: [-0.6, -1.6], C: [-1.8, -0.3], B: [0.8, -2.1],
    G: [-1.4, 0.6], H: [1.1, 0.6], I: [0.6, 1.4],
  },
  routes: [
    { id: 'inner', label: '内圈 H', via: 'H' },
    { id: 'outer', label: '外圈 I', via: 'I' },
  ],
  assistByDefault: false,
  initialFeedback: '过 G 后，走 H 或 I 都能到出口。',
  victoryText: '走到同一扇门前，影子留下的脚步决定了你能走哪条路。',
  guide: {
    steps: [
      '你进入 <b class="echo-text">G</b> 时，影子要踩在 <b class="a-text">A</b> 上。',
      '往右走 <b class="h-text">H</b>，或往下走 <b class="i-text">I</b>。两条路都能抵达 ✦。',
    ],
    detailTitle: '回看三步',
    detail: '每扇门都检查进入那一步的影子位置。撞门不计步，可以退回去换条路。',
    goal: '最短 19 步',
  },
  mechanics: {
    allowWait: false,
    instantGates: [
      {
        tile: 'G',
        ghostSwitch: 'A',
        blockedMessage: '进 G 时，影子要踩在 A 上。这步不计数。',
        passedMessage: '已过 G。向右去 H，向下去 I。',
      },
      {
        tile: 'H',
        ghostSwitch: 'C',
        blockedMessage: '进 H 时，影子要踩在 C 上。可撤销或退回。',
        passedMessage: '已过 H，向上走到出口。',
      },
      {
        tile: 'I',
        ghostSwitch: 'B',
        blockedMessage: '进 I 时，影子要踩在 B 上。可撤销或退回。',
        passedMessage: '已过 I，沿外圈走到出口。',
      },
    ],
    exit: { tile: 'E' },
  },
  hints: [
    '提示 1 / 3：H 紧挨 G，I 离 G 两步。影子踩完 A 后，应该隔几步踩下一个开关？',
    '提示 2 / 3：走 H，踩 A 后立即向下踩 C。走 I，从 A 向右两步踩 B。接下来都要在离开 A 的第三步进 G。',
    '提示 3 / 3：走 H 的 19 步路线：↑ ↑ ↑ → → ↓ ↓ → ↓ → → → → ↑ ↑ ↑ → → →。',
  ],
  verifiedRoute: [
    'up', 'up', 'up', 'right', 'right', 'down', 'down', 'right',
    'down', 'right', 'right', 'right', 'right',
    'up', 'up', 'up', 'right', 'right', 'right',
  ],
});
