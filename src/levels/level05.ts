import { defineLevel } from './schema';

export const level05 = defineLevel({
  id: 'level05',
  number: 5,
  title: '潮汐回廊',
  tagline: '两次走到同一扇门。拐弯的先后，会让影子走向哪里？',
  description: '从 A 走三步到 G。借影子开锁，绕回路口，再换个转向走向出口。',
  map: [
    '##################',
    '#.....#.....2....#',
    '#.###.#2#.######.#',
    '#..2..#.#...#..1.#',
    '#.###2#1###.#.##.#',
    '#1..1..AC##2#.##.#',
    '#.###.#KBGHF1....#',
    '#.###.###J########',
    '#...#1###I#..2...#',
    '#S#...###2#.####.#',
    '#.###.###D#...1.E#',
    '#.....###...######',
    '##################',
  ],
  delay: 3,
  theme: 'tidal-clock',
  labelOffsets: {
    A: [-1.6, -0.9], C: [-0.1, -1.6], K: [-1.6, 0.9], B: [-0.1, 1.6],
    G: [0, -1.5], H: [0.3, -0.8], F: [0.8, 1.3],
    J: [1.3, 0.3], I: [1.3, 0.8], D: [-1.4, 0.3],
  },
  routes: [
    { id: 'first', label: '① 外廊', via: { x: 12, y: 6 }, afterUnlock: true },
    { id: 'second', label: '② 内廊', via: { x: 11, y: 5 }, afterUnlock: true },
  ],
  assistByDefault: false,
  initialFeedback: '光闸按 ① ② ③ 循环。先让影子踩 B、你踩 F，同时开 D。',
  victoryText: '同一个路口，你让影子先为你开锁，再带你走向出口。',
  guide: {
    steps: [
      '每走一步推进一拍，按 <b>① ② ③</b> 循环。只能在同号拍进入光闸。第 ③ 拍两种闸都关。',
      '影子晚三步重走你的路。你进 G 时它踩 A，下一步它会踩哪一格？',
      '影子踩 B 时，你踩 F 可永久打开 D，走进 I 则能去出口。',
    ],
    detailTitle: '怎么预判门后的路？',
    detail: '从 A 到 G 有两种拐法。把你走过的三格和接下来要走的三格配成对。撞门或撞闸不计步，站在闸上随时可以离开。',
    goal: '最短 48 步',
  },
  mechanics: {
    allowWait: false,
    pulse: true,
    instantGates: [
      {
        tile: 'G', ghostSwitch: 'A',
        blockedMessage: '从 A 走三步到 G。留意经过的第二个开关。',
        passedMessage: '影子踩到了 A。接下来它会踩 C 还是 K？',
      },
      {
        tile: 'H', ghostSwitch: 'C',
        blockedMessage: '进 H 时影子要踩 C。回想离开 A 的第一步。',
        passedMessage: '已过 H。看好 F 两侧的光闸。',
      },
      {
        tile: 'J', ghostSwitch: 'K',
        blockedMessage: '进 J 时影子要踩 K。回想离开 A 的第一步。',
        passedMessage: '已过 J。进 I 时还要让影子踩 B。',
      },
      {
        tile: 'I', ghostSwitch: 'B',
        blockedMessage: '进 I 时影子要踩 B。',
        passedMessage: '已过 I，看准下一拍再进光闸。',
      },
    ],
    persistentDoor: { tile: 'D', ghostSwitch: 'B', playerSwitch: 'F', persistent: true },
    exit: { tile: 'E' },
  },
  hints: [
    '提示 1 / 3：把 G 当成 A。想从 G 向右或向下，三步前离开 A 时该往哪边拐？',
    '提示 2 / 3：先走 A、C、B 连过 G、H 到 F。开锁后绕回 A，改走 A、K、B 连过 G、J、I。想走内廊，开局先往上走，穿过两道②。',
    '提示 3 / 3：② 内廊的 48 步路线：↑ ↑ ↑ ↑ ↑ ↑ → → → → ↓ ↓ → → → ↓ → → → ↑ ↑ ↑ ← ← ↑ ↑ ← ← ↓ ↓ ↓ ↓ ↓ → → ↓ ↓ ↓ ↓ ↓ → → ↑ → → → → →。',
  ],
  verifiedRoute: [
    // Approach A via the upper shutters. The extra four moves buy the short return.
    'up', 'up', 'up', 'up', 'up', 'up', 'right', 'right',
    'right', 'right', 'down', 'down', 'right', 'right',
    // A, C, B are replayed at G, H, F.
    'right', 'down', 'right', 'right', 'right', 'up',
    'up', 'up', 'left', 'left', 'up', 'up', 'left', 'left',
    'down', 'down', 'down', 'down',
    // Reverse the two moves between A and B. K now opens J while B opens I.
    'down', 'right', 'right', 'down', 'down', 'down', 'down', 'down',
    'right', 'right', 'up', 'right', 'right', 'right', 'right', 'right',
  ],
});
