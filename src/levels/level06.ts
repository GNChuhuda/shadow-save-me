import { defineLevel } from './schema';

export const level06 = defineLevel({
  id: 'level06',
  number: 6,
  title: '镜中回廊',
  tagline: '去时向右，归时向左。哪一格能让影子帮你两次？',
  description: '找到对岸开关的镜像位置。开锁后从南廊或北廊绕回，换一组脚步通过西侧两扇门。',
  map: [
    '#####################',
    '#....#....#....#....#',
    '#.##...##.#.##...##.#',
    '#S#.....#.#.#...A.#.#',
    '#.#..##.#.#.#.##..#.#',
    '#....G..#.#.#..C....#',
    '##IDJ..HF.#....B...##',
    '#..#...##.#.##K..#..#',
    '#.###...#.#.#...###.#',
    '#...#.#.#.#.#.#.#...#',
    '#.#.#.#.#.#.#.#.#.#.#',
    '#..E#.....#.....#...#',
    '#####################',
  ],
  delay: 3,
  theme: 'mirror-lake',
  echoTrail: true,
  labelOffsets: {
    A: [0.6, -1.4], C: [1.5, -0.8], B: [1.6, 0.8], K: [-1.4, 0.9],
    G: [0.2, -1.4], H: [-0.6, -1.2], F: [0.3, 1.4],
    J: [0.4, 1.3], D: [0, -1.1], I: [-0.8, 1.1],
  },
  routes: [
    { id: 'inner', label: '南廊回程', via: { x: 9, y: 9 }, afterUnlock: true },
    { id: 'outer', label: '北廊回程', via: { x: 9, y: 3 }, afterUnlock: true },
  ],
  assistByDefault: false,
  initialFeedback: '你向左，影子向右。右岸的数字表示影子还差几步到达。',
  victoryText: '去程开锁，回程穿门。两次经过同一格，影子都准时踩到了 B。',
  guide: {
    steps: [
      '影子在右岸重走你<b>三步前</b>的镜像路线。你向左，它向右。',
      '右岸虚线是影子走过的路。沿亮线看 <b>1、2、3</b>，就能预知它接下来的落点。',
      '影子踩 <b class="b-text">B</b> 时，你踩 <b class="f-text">F</b> 可永久打开 <b class="door-text">D</b>，你也可以在它踩 B 时穿过 I。',
    ],
    detailTitle: '怎么认准镜中的位置？',
    detail: '你每走一步，右岸的 3 就是你现在的镜像。开关上显示 1 时，再走一步影子就会踩上去。',
    goal: '最短 40 步',
  },
  mechanics: {
    allowWait: false,
    mirror: true,
    instantGates: [
      {
        tile: 'G', ghostSwitch: 'A',
        blockedMessage: '进 G 时，右岸的影子要踩在 A 上。',
        passedMessage: '已过 G。看看影子接下来会走到哪一格。',
      },
      {
        tile: 'H', ghostSwitch: 'C',
        blockedMessage: '进 H 时，右岸的影子要踩在 C 上。',
        passedMessage: '已过 H。下一步能同时到位吗？',
      },
      {
        tile: 'J', ghostSwitch: 'K',
        blockedMessage: '进 J 时，右岸的影子要踩在 K 上。',
        passedMessage: '已过 J。留意另一扇门。',
      },
      {
        tile: 'I', ghostSwitch: 'B',
        blockedMessage: '进 I 时，右岸的影子要踩在 B 上。',
        passedMessage: '已过 I，沿左岸走向 ✦。',
      },
    ],
    persistentDoor: { tile: 'D', ghostSwitch: 'B', playerSwitch: 'F', persistent: true },
    exit: { tile: 'E' },
  },
  hints: [
    '提示 1 / 3：A 离镜面六格。找找 C、B、K 的对称格。哪一格既能帮你到 F，又能帮你进 I？',
    '提示 2 / 3：从 A 的对面走 ↓↓→ 进 G，再走 ↓→→→ 经 H 到 F。绕回 K 的对面，走 ↑←← 进 J，再向左穿 D、I。',
    '提示 3 / 3：南廊回程的 40 步路线：↑ ↑ → → → ↓ ↓ ↓ ↓ → ↓ → → → → ↓ ↓ ↓ ↓ ↓ ← ← ↑ ↑ ↑ ← ↑ ↑ ← ← ← ← ↓ ← ↓ ↓ ↓ ↓ → →。',
  ],
  verifiedRoute: [
    // Approach the reflection of A and enter G, opposite C.
    'up', 'up', 'right', 'right', 'right', 'down', 'down', 'down', 'down', 'right',
    // Step opposite B immediately after G, then cross H and synchronise at F.
    'down', 'right', 'right', 'right',
    // Take the southern corridor to the reflection of K.
    'right', 'down', 'down', 'down', 'down', 'down', 'left', 'left',
    'up', 'up', 'up', 'left', 'up',
    // Visit the reflection of B again on the way through J, D and I.
    'up', 'left', 'left', 'left', 'left',
    'down', 'left', 'down', 'down', 'down', 'down', 'right', 'right',
  ],
});
