import { defineLevel } from './schema';

export const level09 = defineLevel({
  id: 'level09',
  number: 9,
  title: '六步之前',
  tagline: '两次走进同一座门厅，给下一次的自己留一条路。',
  description: '过 G 前后各选一座碎桥，让两道影子合力开门。绕回门厅，换路点亮第二颗星。',
  map: [
    '################',
    '##...###....####',
    '##.#.....##F####',
    '##.#####.H.N..W#',
    '#..####C*LI###.#',
    '#.###X*GB*##...#',
    '#..##KY*####.###',
    '##.A..##ED...###',
    '##.##.#####.####',
    '##S...##....####',
    '####.....#######',
    '################',
  ],
  delay: 3,
  theme: 'twin-echoes',
  echoTrail: true,
  labelOffsets: {
    A: [-0.6, -1.3], K: [-1.4, 0.1], X: [-0.7, -1.4], Y: [0.5, 1.5],
    G: [0.7, 0], B: [0.6, 1.5], C: [-1.3, -1.3], L: [1.1, 1.4],
    H: [-0.8, -0.8], I: [1.1, -0.1], N: [0.8, 1.3], F: [1.5, -0.4],
    W: [0, -1.5], D: [0.4, -0.9],
  },
  routes: [
    { id: 'north', label: '北星 F 先亮', via: 'F' },
    { id: 'east', label: '东星 W 先亮', via: 'W' },
  ],
  assistByDefault: false,
  initialFeedback: '先从 A 经 K 去 G。记住过桥前走的是 X 还是 Y。',
  victoryText: '两次经过同一个路口，两段不同的过去为你点亮了双星。',
  guide: {
    steps: [
      '紫影晚<b>三步</b>，蓝影晚<b>六步</b>。顶部开关的数字表示对应影子还有几步到。',
      '进 G 前给蓝影选路，出 G 后给紫影选路。两只影子踩中同色开关，就能进对应的门。',
      '蓝影踩 L、紫影踩 N 时，你踩 F 或 W。两颗星都亮起，D 就会打开。',
    ],
    detailTitle: '可以从一颗星直接走到另一颗吗？',
    detail: '每颗星都需要两只影子同时到位。紫影走过的桥会塌，记得给第二趟留路。',
    goal: '最短 64 步',
  },
  mechanics: {
    allowWait: false,
    dualEcho: true,
    instantGates: [
      {
        tile: 'G', ghostSwitch: 'K', farSwitch: 'A',
        blockedMessage: '进 G 时，蓝影要在 A，紫影要在 K。',
        passedMessage: '看顶部开关的倒数。蓝影已经选好路，轮到紫影了。',
      },
      {
        tile: 'H', ghostSwitch: 'B', farSwitch: 'X',
        blockedMessage: 'H 需要蓝影踩 X、紫影踩 B。回想进 G 前走的那座桥。',
        passedMessage: 'H 已通过。看蓝影何时到 L，紫影何时到 N。',
      },
      {
        tile: 'I', ghostSwitch: 'C', farSwitch: 'Y',
        blockedMessage: 'I 需要蓝影踩 Y、紫影踩 C。回想进 G 前走的那座桥。',
        passedMessage: 'I 已通过。看蓝影何时到 L，紫影何时到 N。',
      },
    ],
    persistentDoor: {
      tile: 'D', ghostSwitch: 'N', farSwitch: 'L', playerSwitch: 'F', secondPlayerSwitch: 'W', persistent: true,
    },
    exit: { tile: 'E' },
  },
  hints: [
    '提示 1 / 3：两趟都要进 G。先想好要过 H 还是 I，再从门口往回数三步、六步。别让两趟抢同一座桥。',
    '提示 2 / 3：从 K 先向上走 X，过 G 向右走 B，从 L 进 H。到 N 后往北多走一格再退回 F。沿外圈回到 A，下一趟改走 Y、C 和 I，从 N 直奔 W。',
    '提示 3 / 3：北星先亮的 64 步路线：↑ ↑ → → → ↑ ↑ → → → → ↑ ↑ → → ↑ ↑ ↓ ↑ ← ← ← ↓ ← ← ← ← ↑ ← ← ↓ ↓ ↓ ← ↓ ↓ → ↓ → → → ↑ → → ↑ ↑ → → → ↑ → → → → ↓ ↓ ← ← ↓ ↓ ← ← ← ←。',
  ],
  verifiedRoute: [
    'up', 'up', 'right', 'right', 'right', 'up', 'up', 'right', 'right', 'right',
    'right', 'up', 'up', 'right', 'right', 'up', 'up', 'down', 'up', 'left',
    'left', 'left', 'down', 'left', 'left', 'left', 'left', 'up', 'left', 'left',
    'down', 'down', 'down', 'left', 'down', 'down', 'right', 'down', 'right', 'right',
    'right', 'up', 'right', 'right', 'up', 'up', 'right', 'right', 'right', 'up',
    'right', 'right', 'right', 'right', 'down', 'down', 'left', 'left', 'down', 'down',
    'left', 'left', 'left', 'left',
  ],
});
