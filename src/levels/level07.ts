import { defineLevel } from './schema';

export const level07 = defineLevel({
  id: 'level07',
  number: 7,
  title: '折光双镜',
  tagline: '切换镜面，让相邻的脚印落在对岸的不同角落。',
  description: '踩 ◈ 切换镜面。怎样让影子连续踩到相隔很远的两个开关？',
  map: [
    '###########################',
    '#.....#....2.#......#.....#',
    '#.#.#2#..#.#.#.#.#..#.#.#.#',
    '#.#.#.#......#......#.#.#.#',
    '#.#12M###2#.###.#.###.A.#.#',
    '#.#...GHF.M1###........K#.#',
    '#S.########..#..########..#',
    '#..########2.#..########..#',
    '#..########..#..########..#',
    '##..1IDJ.M.#.#.#..B......##',
    '##.#2###..1#.#.#..C###.#.##',
    '#.2....#.#.#.#.#.#.#......#',
    '#.#.#..#.#.#.#.#.#.#..#.#.#',
    '#E.....#.M...#.....#......#',
    '###########################',
  ],
  delay: 3,
  theme: 'tidal-mirror',
  echoTrail: true,
  labelOffsets: {
    A: [-1.1, -1.3], K: [0.8, 1.4], B: [1.4, -1.2], C: [1.5, 0.9],
    G: [-0.1, -1.4], H: [0.1, -0.4], F: [0.5, 1.3],
    I: [0.1, 1.7], D: [0.1, -0.8], J: [0.4, 1.6],
  },
  routes: [
    { id: 'inner', label: '直穿换镜', via: { x: 10, y: 5 }, afterUnlock: true },
    { id: 'outer', label: '北廊绕行', via: { x: 9, y: 4 }, afterUnlock: true },
  ],
  assistByDefault: false,
  initialFeedback: '踩 ◈ 换镜。影子按 1、2、3 走，遇到菱形就跳过去。',
  victoryText: '你把两面镜子里的脚步接在了一起。影子先打开了 D，最后又带你走过 I。',
  guide: {
    steps: [
      '青色 ↔ 左右相反。金色 ↕ 上下相反，左右同向。两种镜像都把你映到右岸。',
      '每次踏上 ◈ 就切换镜面。踏上去的这一步用新镜面，之前的脚步保持不变。',
      '右岸的 <b>1、2、3</b> 对应上方的三个箭头。亮线断开时，影子会直接跳到菱形标记。',
    ],
    detailTitle: '怎样从上下镜找回落脚点？',
    detail: '从右岸左边数到开关所在的列，在左岸找同一列。开关离上边几格，你就离下边几格。影子突然换位置时，不会踩到中间的格子。',
    goal: '最短 53 步',
  },
  mechanics: {
    allowWait: false,
    mirror: true,
    switchableMirror: true,
    pulse: true,
    instantGates: [
      {
        tile: 'G', ghostSwitch: 'A',
        blockedMessage: '进 G 的这一步，影子要踩在 A 上。',
        passedMessage: '影子已踩 A。下一步它用的是哪面镜子？',
      },
      {
        tile: 'H', ghostSwitch: 'C',
        blockedMessage: '进 H 时影子要踩 C。留意离开 A 对应格后的第一步。',
        passedMessage: '已过 H。影子踩 B 时，你要站在 F。',
      },
      {
        tile: 'J', ghostSwitch: 'K',
        blockedMessage: '进 J 时影子要踩 K。看看哪面镜子能把它送到右上方。',
        passedMessage: '已过 J。穿过 D 后，影子还要踩到 B。',
      },
      {
        tile: 'I', ghostSwitch: 'B',
        blockedMessage: '进 I 的那一步，影子要再次踩中 B。',
        passedMessage: '已过 I。留意出口前的光闸。',
      },
    ],
    persistentDoor: { tile: 'D', ghostSwitch: 'B', playerSwitch: 'F', persistent: true },
    exit: { tile: 'E' },
  },
  hints: [
    '提示 1 / 3：A 和 C 离得很远，影子却要连续踩中它们。试着把两格分别映回不同的镜面。',
    '提示 2 / 3：先走左上①②，向右踩 ◈ 后下、右、右、右到 F。直走换镜，在中段②绕一小圈换拍。最后从下方①往上，左、右、左踩两次 ◈，再往左进 J。',
    '提示 3 / 3：直穿换镜的 53 步路线：↑ ↑ ↑ ↑ ↑ → → ↓ ↓ ↓ → → ↓ → → → → → → ↓ → ↓ ← ↑ → ↓ ↓ ↓ ↓ ↓ ↓ ↓ ← ← ↑ ↑ ↑ ↑ ← → ← ← ← ← ← ← ↓ ↓ ← ↓ ↓ ← ←。',
  ],
  verifiedRoute: [
    // Record A in the first mirror, then C and B in the other.
    'up', 'up', 'up', 'up', 'up', 'right', 'right',
    'down', 'down', 'down', 'right', 'right', 'down', 'right', 'right', 'right',
    // Take the direct switch and loop around the small central shutter.
    'right', 'right', 'right', 'down', 'right', 'down', 'left', 'up', 'right',
    'down', 'down', 'down', 'down', 'down', 'down', 'down', 'left', 'left',
    // Approach K in the top-bottom mirror and record B after switching back.
    'up', 'up', 'up', 'up', 'left', 'right', 'left',
    'left', 'left', 'left', 'left', 'left', 'down',
    'down', 'left', 'down', 'down', 'left', 'left',
  ],
});
