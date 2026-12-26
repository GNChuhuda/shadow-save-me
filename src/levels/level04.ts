import { defineLevel } from './schema';

export const level04 = defineLevel({
  id: 'level04-v2',
  number: 4,
  title: '二次回响',
  tagline: '上桥需折返，下桥能直行。你要把哪座桥留给回程？',
  description: '在 K 旁的断板上安排折返，或从另一侧接近 K。再用两次不同的脚步，让影子踩中 B。',
  map: [
    '#############',
    '#...D...*.S.#',
    '#.#.#.#*###.#',
    '#...#*K.*...#',
    '#.#.#.###.#.#',
    '#...#J###.#.#',
    '#.#.#C#F....#',
    '#..*AB.H#####',
    '#.#.#.#######',
    '#...#GI..#E##',
    '########...##',
    '#############',
  ],
  delay: 3,
  theme: 'sunken-maze',
  labelOffsets: {
    K: [1.2, -1.2], J: [-1.3, -0.7], A: [-1.3, 0.9],
    C: [-1.7, -0.7], B: [-0.2, 1.6], F: [1.5, -1.0],
    H: [1.5, 0.4], G: [-1.4, 0.8], I: [1.2, 1.1],
  },
  routes: [
    { id: 'upper', label: '先走上桥', via: { x: 8, y: 1 } },
    { id: 'lower', label: '先走下桥', via: { x: 8, y: 3 } },
  ],
  assistByDefault: false,
  initialFeedback: '影子踩 B、你踩 F，同时开 D。给回程留一座桥。',
  victoryText: '去程借 B 开锁，回程借 B 过门。你把两座桥都用在了恰当的时候。',
  guide: {
    steps: [
      '右上方两座桥，一座去，一座回。影子会在你踏上裂纹的三步后踩塌它。',
      '影子踩 <b class="b-text">B</b>、你踩 <b class="f-text">F</b>，<b>同时到位</b>才能永久打开 <b class="door-text">D</b>。',
      '出口也要等 D 开启。你进 <b class="i-text">I</b> 时，影子得再踩一次 <b class="b-text">B</b>。',
    ],
    detailTitle: '选哪座桥？',
    detail: '观察 K 旁的裂纹。从哪边接近 K，可以只踩一次裂纹？从另一边来，还能在影子赶到前折返吗？',
    goal: '最短 46 步',
  },
  mechanics: {
    allowWait: false,
    instantGates: [
      {
        tile: 'J', ghostSwitch: 'K',
        blockedMessage: '进 J 时影子要踩 K。留意 K 左边的裂纹。',
        passedMessage: '已过 J。接下来，想好影子要依次踩哪两个开关。',
      },
      {
        tile: 'H', ghostSwitch: 'C',
        blockedMessage: '进 H 时，影子要踩在 C 上。',
        passedMessage: '已过 H。影子踩 B、你踩 F，同时开 D。',
      },
      {
        tile: 'G', ghostSwitch: 'A',
        blockedMessage: '进 G 时，影子要踩在 A 上。',
        passedMessage: '已过 G。进 I 时，影子要踩在 B 上。',
      },
      {
        tile: 'I', ghostSwitch: 'B',
        blockedMessage: '进 I 时，影子要踩在 B 上。',
        passedMessage: '已过 I。',
      },
    ],
    persistentDoor: {
      tile: 'D',
      ghostSwitch: 'B',
      playerSwitch: 'F',
      persistent: true,
    },
    exit: { tile: 'E' },
  },
  hints: [
    '提示 1 / 3：上桥通往 K 左边的裂纹，下桥从右边接近 K。哪条路需要在裂纹上走两次？',
    '提示 2 / 3：走上桥时，踏上断板后向右踩 K，立即向左折回，再向下进 J。踩 C、B 后穿 H 到 F。走下桥回去，向上过连接板，穿 D 后从左侧踩 A、B，连过 G、I。',
    '提示 3 / 3：先走上桥的 46 步路线：← ← ← ← ← ↓ ↓ → ← ↓ ↓ ↓ ↓ → → ↑ → → ↑ ↑ ↑ ← ← ↑ ↑ ← ← ← ← ↓ ↓ ↓ ↓ ↓ ↓ → → ↓ ↓ → → → ↓ → → ↑。',
  ],
  verifiedRoute: [
    // Cross the upper bridge and return to the cracked tile two turns after first touching it.
    'left', 'left', 'left', 'left', 'left', 'down', 'down', 'right', 'left',
    // From K, enter J on the third move. Then pair C and B with H and F.
    'down', 'down', 'down', 'down', 'right', 'right', 'up',
    // Cross the saved lower bridge and take its connector back to D.
    'right', 'right', 'up', 'up', 'up', 'left',
    'left', 'up', 'up', 'left', 'left', 'left',
    // Approach B from A this time, so the echo opens G and I.
    'left', 'down', 'down', 'down', 'down', 'down', 'down',
    'right', 'right', 'down', 'down', 'right',
    'right', 'right', 'down', 'right', 'right', 'up',
  ],
});
