import { defineLevel } from './schema';

export const level03 = defineLevel({
  id: 'level03-v2',
  number: 3,
  title: '易碎的来路',
  tagline: '影子落脚前，你能在同一块裂纹上走两次吗？',
  description: '先从起点的小环路过桥，再给去 G 的路留一块落脚点。到 C 有两种走法。',
  map: [
    '##############',
    '#####.*S######',
    '#####.#*######',
    '##......######',
    '#..##.###....#',
    '#..##.#...##.#',
    '#.###.#.#..#.#',
    '#..A.*G.#.*#C#',
    '#.#.###.#..B*#',
    '#...###...#H.#',
    '###########.##',
    '########E..I##',
    '##############',
  ],
  delay: 3,
  theme: 'crumbling-halls',
  labelOffsets: {
    G: [1.2, -0.6], B: [0.2, -1.9], C: [0.4, -1.6], H: [-1.3, 0.3], I: [-1.2, 0.6],
  },
  routes: [
    { id: 'lower', label: '下路', via: { x: 12, y: 8 } },
    { id: 'upper', label: '上路', via: { x: 12, y: 6 } },
  ],
  assistByDefault: false,
  initialFeedback: '起点两边都能走。留意三步后，身后的裂纹会怎样。',
  victoryText: '你给回程留了一座桥，还让影子在最后两道门前接连踩中 C 和 B。',
  guide: {
    steps: [
      '踏上裂纹，三个光点会逐步熄灭。<b>三步后</b>影子踩上去，地板就会塌陷。',
      '要原路折返，得在影子到达前的<b>两步内</b>返回。',
      '你进门的那一步，影子要踩在<b>同色开关</b>上。',
    ],
    detailTitle: '来路塌了怎么办？',
    detail: '撤销能恢复地板。遇到死局，可以直接回溯到还能通关的那一步。',
    goal: '最短 35 步',
  },
  mechanics: {
    allowWait: false,
    instantGates: [
      {
        tile: 'G',
        ghostSwitch: 'A',
        blockedMessage: '进 G 时，影子要踩在 A 上。这步不计数。',
        passedMessage: '已过 G。进 H 时，影子要踩在 C 上。',
      },
      {
        tile: 'H',
        ghostSwitch: 'C',
        blockedMessage: '进 H 时，影子要踩在 C 上。这步不计数。',
        passedMessage: '已过 H。进 I 时，影子要踩在 B 上。',
      },
      {
        tile: 'I',
        ghostSwitch: 'B',
        blockedMessage: '进 I 时，影子要踩在 B 上。这步不计数。',
        passedMessage: '已过 I，出口在左边。',
      },
    ],
    exit: {
      tile: 'E',
    },
  },
  hints: [
    '提示 1 / 3：从 A 到 G 必须经过哪块裂纹？去 A 时把这块地板留给回程。',
    '提示 2 / 3：过 G 后，从上方绕到 C，或从 B 跨过裂纹摸到 C 再立刻退回。H 和 I 相隔两步，让影子踩 C 后隔两步再踩 B。',
    '提示 3 / 3：下路的 35 步路线：↓ ↓ ← ← ← ← ← ↓ ↓ ← ↓ ↓ → → → → → → ↓ ↓ → → ↑ → → → ↑ ↓ ← ↓ ↓ ↓ ← ← ←。',
  ],
  verifiedRoute: [
    // Either opening bridge falls as the player reaches the junction.
    'down', 'down', 'left', 'left',
    // Go around to A, preserving the fragile approach to G.
    'left', 'left', 'left', 'down', 'down', 'left', 'down', 'down',
    'right', 'right', 'right', 'right', 'right', 'right',
    // Reach B, visit C, cross the same bridge back before the echo lands.
    'down', 'down', 'right', 'right', 'up', 'right', 'right',
    'right', 'up', 'down', 'left',
    'down', 'down', 'down', 'left', 'left', 'left',
  ],
});
