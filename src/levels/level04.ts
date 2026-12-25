import { defineLevel } from './schema';

export const level04 = defineLevel({
  id: 'level04-v2',
  number: 4,
  title: '二次回响',
  tagline: '同一个十字路口，两次从不同方向赶来的影子。',
  description: '两座桥各能走一次。影子踩 B、你踩 F，打开回程的 D 门，再想办法通过 G 和 I。',
  map: [
    '###############',
    '#...D....*..S.#',
    '#.#.#.#.###.#.#',
    '#.#.#....*....#',
    '#.#.###*###.#.#',
    '#...###C#F....#',
    '#.#..*AB.H#####',
    '#.#..##.#######',
    '#....##GI..#E##',
    '##########...##',
    '###############',
  ],
  delay: 3,
  theme: 'sunken-maze',
  labelOffsets: {
    A: [-1.1, 0.8], C: [-0.6, -2.1], B: [-1.8, -2.2],
    F: [1.7, -0.8], H: [1.4, 0.5], G: [-1.5, 0.6], I: [0.9, 1.3],
  },
  routes: [
    { id: 'lower', label: '先走下桥', via: { x: 9, y: 3 } },
    { id: 'upper', label: '先走上桥', via: { x: 9, y: 1 } },
  ],
  assistByDefault: false,
  initialFeedback: '影子踩 B、你踩 F，同时开 D。别忘了给回程留座桥。',
  victoryText: '第一次，你借影子打开回程的门。再次回到路口，同一块 B 把你送过了 I。',
  guide: {
    steps: [
      '影子踩 <b class="b-text">B</b>、你踩 <b class="f-text">F</b>，<b>同时到位</b>就能永久打开 <b class="door-text">D</b>。',
      '出口也要等 D 开启。你进 <b class="i-text">I</b> 时，影子得再踩一次 <b class="b-text">B</b>。',
      '影子踩上裂纹时，地板就会塌陷。',
    ],
    detailTitle: '从哪边进入路口？',
    detail: '你走到 B 之前的那一步，决定了接下来影子能替你开哪扇门。',
    goal: '最短 45 步',
  },
  mechanics: {
    allowWait: false,
    instantGates: [
      {
        tile: 'G',
        ghostSwitch: 'A',
        blockedMessage: '进 G 时，影子要踩在 A 上。这步不计数。',
        passedMessage: '已过 G。进 I 时，影子要踩在 B 上。',
      },
      {
        tile: 'H',
        ghostSwitch: 'C',
        blockedMessage: '进 H 时，影子要踩在 C 上。这步不计数。',
        passedMessage: '已过 H。影子踩 B、你踩 F，同时开 D。',
      },
      {
        tile: 'I',
        ghostSwitch: 'B',
        blockedMessage: '进 I 时，影子要踩在 B 上。这步不计数。',
        passedMessage: '已过 I。',
      },
    ],
    persistentDoor: {
      tile: 'D',
      ghostSwitch: 'B',
      playerSwitch: 'F',
      persistent: true,
    },
    exit: {
      tile: 'E',
    },
  },
  hints: [
    '提示 1 / 3：上方的两座桥，一座去，一座回。试着把 B 前的一步和 B 配成一组。',
    '提示 2 / 3：先踩 C、B，穿 H 后立刻去 F。再走另一座桥穿过 D，从左侧踩 A、B，连过 G、I。',
    '提示 3 / 3：一条 45 步的完整路线：← ↓ ↓ ← ← ← ← ↓ ↓ ↓ → → ↑ → → ↑ ↑ ↑ ↑ ← ← ← ← ← ← ← ← ↓ ↓ ↓ ↓ ↓ → → → → ↓ ↓ → → → ↓ → → ↑。',
  ],
  verifiedRoute: [
    // Take the lower bridge. Record C then B, turn through H and reach F.
    'left', 'down', 'down', 'left', 'left', 'left', 'left',
    'down', 'down', 'down', 'right', 'right', 'up',
    // Return via the other bridge, then cross the permanently open D.
    'right', 'right', 'up', 'up', 'up', 'up',
    'left', 'left', 'left', 'left', 'left', 'left', 'left',
    // Approach the same junction from the west. Record A then B for G and I.
    'left', 'down', 'down', 'down', 'down', 'down',
    'right', 'right', 'right', 'right', 'down', 'down', 'right',
    'right', 'right', 'down', 'right', 'right', 'up',
  ],
});
