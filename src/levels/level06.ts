import { defineLevel } from './schema';

export const level06 = defineLevel({
  id: 'level06',
  number: 6,
  title: '镜中回廊',
  tagline: '隔着一道镜面，你的脚步会落在对岸的哪一格？',
  description: '你走左岸，影子走右岸。镜中的一扇门，可能正对着下一扇门的开关。',
  map: [
    '###################',
    '#...#....#....#...#',
    '#.#.#.##.#.##.#.#.#',
    '#S#....#.#.#...A#.#',
    '#.#..#...#...#..#.#',
    '#...G.#..#..#.C...#',
    '###...#.###.#...###',
    '#E#..H..F#...B..#.#',
    '#.###D#######.###.#',
    '#...I.#######.....#',
    '###################',
  ],
  delay: 3,
  theme: 'mirror-lake',
  labelOffsets: {
    A: [0.5, -1.7], C: [1.8, 0.2], B: [1.8, 0.4],
    G: [-1.5, -0.9], H: [-1.6, -0.2], F: [0, -1.7],
    D: [1.5, 0.5], I: [0.2, 1.4],
  },
  routes: [
    { id: 'inner', label: '内廊回程', via: { x: 6, y: 3 }, afterUnlock: true },
    { id: 'outer', label: '外廊回程', via: { x: 8, y: 1 }, afterUnlock: true },
  ],
  assistByDefault: false,
  initialFeedback: '你在左岸，影子晚三步出现在右岸。左右相反，上下相同。',
  victoryText: '你两次穿过同一扇门，让对岸的影子先打开回廊，再送你抵达出口。',
  guide: {
    steps: [
      '影子在右岸重走你<b>三步前</b>的镜像路线。你向左，它向右。',
      '先看开关离镜面几格，再在左岸同一行找出对称位置。',
      '影子踩 <b class="b-text">B</b>、你踩 <b class="f-text">F</b>，同时到位就能永久打开 <b class="door-text">D</b>。',
    ],
    detailTitle: '怎么认准镜中的位置？',
    detail: '贴着镜面的格子算第一格。地上的光圈是影子下一步的位置。',
    goal: '最短 38 步',
  },
  mechanics: {
    allowWait: false,
    mirror: true,
    instantGates: [
      {
        tile: 'G',
        ghostSwitch: 'A',
        blockedMessage: '进 G 时，右岸的影子要踩在 A 上。',
        passedMessage: '已过 G。三步后，影子会踩中对岸的 C。',
      },
      {
        tile: 'H',
        ghostSwitch: 'C',
        blockedMessage: '进 H 时，右岸的影子要踩在 C 上。',
        passedMessage: '已过 H。三步后，影子会踩中对岸的 B。',
      },
      {
        tile: 'I',
        ghostSwitch: 'B',
        blockedMessage: '进 I 时，右岸的影子要踩在 B 上。',
        passedMessage: '已过 I。沿左岸走向 ✦。',
      },
    ],
    persistentDoor: { tile: 'D', ghostSwitch: 'B', playerSwitch: 'F', persistent: true },
    exit: { tile: 'E' },
  },
  hints: [
    '提示 1 / 3：A 在右岸从镜面起第六格。找出左岸同一行的第六格，再看看 C、B 的对面是什么。',
    '提示 2 / 3：G 正对 C，H 正对 B。从 A 的对面出发，每三步到一个目标。先走 G、H、F 开 D，绕回后再走 G、H，穿 D 进 I。',
    '提示 3 / 3：内廊回程的 38 步路线：↑ ↑ → → ↓ ↓ ↓ ↓ → ↓ ↓ → → → → ← ↑ ↑ ↑ ← ↑ ← ← ← ↓ ↓ → ↓ ↓ → ↓ ↓ ← ← ← ← ↑ ↑。',
  ],
  verifiedRoute: [
    // Visit the tile opposite A, then G, H and F at three-turn intervals.
    'up', 'up', 'right', 'right', 'down', 'down',
    'down', 'down', 'right', 'down', 'down', 'right', 'right', 'right', 'right',
    // Return through the inner corridor to the tile opposite A.
    'left', 'up', 'up', 'up', 'left', 'up', 'left', 'left', 'left',
    // Replay the first two gates. This time leave H through D for I.
    'down', 'down', 'right', 'down', 'down', 'right', 'down', 'down', 'left',
    'left', 'left', 'left', 'up', 'up',
  ],
});
