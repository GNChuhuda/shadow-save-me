import { defineLevel } from './schema';

export const level07 = defineLevel({
  id: 'level07',
  number: 7,
  title: '潮镜岔口',
  tagline: '同一扇门，去程要赶一拍，回程却要赶另一拍。',
  description: '从 G 后面的两条路倒推入门节拍。借右岸的 B 开 D，绕过 H，再从 G 回到出口。',
  map: [
    '#######################',
    '#........#####........#',
    '#.######2#####.######.#',
    '#......1H.2#..........#',
    '#.#.#####1.#C.#####.#.#',
    '#.#.1#####.#.#####.A#.#',
    '#.#2.G1.F1.#.....B..#.#',
    '#.#.#2###########.#.#.#',
    '#..1#D##..E#...##.#...#',
    '###.#I.2.#.#.#....#.###',
    '#S..#2##1#.#.#.##.#...#',
    '#...#......#......#...#',
    '#######################',
  ],
  delay: 3,
  theme: 'tidal-mirror',
  labelOffsets: {
    A: [1.2, -1.6], C: [1.4, -1.4], B: [0.5, 1.6],
    G: [0.7, -1.1], H: [1.5, -1.3], I: [-1.3, 0.7],
    F: [0.2, -1.4], D: [1.65, -0.3],
  },
  routes: [
    { id: 'inner', label: '① 内湾', via: { x: 7, y: 3 }, afterUnlock: true },
    { id: 'outer', label: '② 外湾', via: { x: 8, y: 2 }, afterUnlock: true },
  ],
  assistByDefault: false,
  initialFeedback: 'G 门外有两道光闸。先想好出门要走几号，再选进门的路。',
  victoryText: '同一扇 G，两次不同的潮汐。对岸的 B 先帮你开了 D，后来又送你穿过 I。',
  guide: {
    steps: [
      '影子晚三步出现在镜面右侧，左右相反，上下相同。',
      '光闸按 <b>① ② ③</b> 循环。数字对应下一步的节拍，③ 时都不能进入。',
      '影子踩 <b class="b-text">B</b> 时，你可以踩 <b class="f-text">F</b> 永久开 D，也可以进 I。',
    ],
    detailTitle: '怎样从门后往前推？',
    detail: '相隔三步的两格总落在同一拍。先看门后的闸号，再往回数三步。',
    goal: '最短 53 步',
  },
  mechanics: {
    allowWait: false,
    mirror: true,
    pulse: true,
    instantGates: [
      {
        tile: 'G',
        ghostSwitch: 'A',
        blockedMessage: '进 G 的三步前，你要站在 A 的正对面。',
        passedMessage: '过了 G，三步后影子会踩 B。看准下一拍。',
      },
      {
        tile: 'H',
        ghostSwitch: 'C',
        blockedMessage: '从 C 的对面出发，三步后进 H。',
        passedMessage: '已过 H。回到 G 时，这次要赶上另一个闸号。',
      },
      {
        tile: 'I',
        ghostSwitch: 'B',
        blockedMessage: '从 G 穿过 D 到 I，恰好三步。',
        passedMessage: '已过 I。两条路都有光闸，先看下一拍。',
      },
    ],
    persistentDoor: { tile: 'D', ghostSwitch: 'B', playerSwitch: 'F', persistent: true },
    exit: { tile: 'E' },
  },
  hints: [
    '提示 1 / 3：B 正对 G。第一次进 G 后三步到 F，第二次进 G 后三步到 I。两次出门要走的光闸各是几号？',
    '提示 2 / 3：从左侧长路绕到 A 的对面，走①过 G 到 F。到 C 的对面后，直接走②可过 H 去外湾，先上再下换拍就能走①去内湾。回来走②过 G、D、I，再向下。',
    '提示 3 / 3：① 内湾的 53 步路线：→ → ↑ ↑ ← ← ↑ ↑ ↑ ↑ ↑ → → ↓ ↓ → ↓ → → → → → → ↑ ↑ ↑ ↓ ← ↑ ← ← ← ← ← ← ↓ ↓ ↓ → → ↓ ↓ ↓ ↓ ↓ → → → ↑ ↑ ↑ → →。',
  ],
  verifiedRoute: [
    // Walk around the western loop to arrive opposite A on beat 3.
    'right', 'right', 'up', 'up', 'left', 'left',
    'up', 'up', 'up', 'up', 'up', 'right', 'right', 'down', 'down',
    // Enter and leave G via ①. Three moves later F and B unlock D.
    'right', 'down', 'right', 'right', 'right', 'right',
    // Double back opposite C to take ① on both sides of H.
    'right', 'right', 'up', 'up', 'up', 'down', 'left', 'up', 'left',
    'left', 'left', 'left', 'left', 'left', 'down', 'down',
    // Arrive opposite A on beat 1 this time, then use ② through G towards I.
    'down', 'right', 'right', 'down', 'down', 'down',
    'down', 'down', 'right', 'right', 'right', 'up', 'up', 'up', 'right', 'right',
  ],
});
