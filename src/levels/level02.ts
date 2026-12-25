import { defineLevel } from './schema';

export const level02 = defineLevel({
  id: 'level02',
  number: 2,
  title: '交错的脚步',
  tagline: '两道门紧挨在一起，真正要对齐的是一串脚步。',
  description: '当你连续跨过 G → H，影子也必须同步连续重演 A → C。',
  map: [
    '###########',
    '#S..###...#',
    '#..C.##...#',
    '#..AGH..E.#',
    '#....##...#',
    '#...###...#',
    '###########',
  ],
  delay: 3,
  theme: 'twin-belfry',
  assistByDefault: false,
  initialFeedback: '你连续进 G、H，影子也要连续踩 A、C。',
  victoryText: '你让现在的 G → H 与过去的 A → C 同步重叠，完成了一次连续轨迹对齐。',
  guide: {
    steps: [
      '你进 <b class="echo-text">G</b> 时，影子踩 <b class="a-text">A</b>。',
      '下一步你进 <b class="h-text">H</b> 时，影子踩 <b class="c-text">C</b>。',
      '两扇门都只在进入的那一步检查影子的位置。',
    ],
    detailTitle: '提前想两步',
    detail: '影子会重复你三步前的脚步。撞门不计步，也不会让影子前进。',
    goal: '最短 11 步',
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
        blockedMessage: '进 H 时影子要踩 C。这步不计数，可撤销或重新开始。',
        passedMessage: '影子踩中了 C，已过 H！',
      },
    ],
    exit: {
      tile: 'E',
    },
  },
  hints: [
    '提示 1 / 3：G 和 H 紧挨着。你连续进入它们时，影子也需要连续站在两个对应开关上。',
    '提示 2 / 3：把现在的 G → H 与三步前的 A → C 看成两段需要重合的轨迹；哪条岔路能写下 A → C？',
    '提示 3 / 3：先到 A，下一步立刻经过 C，再绕到 G 并连续进入 H。完整操作：↓ ↓ → → ↑ → ↓ → → → →。',
  ],
  verifiedRoute: [
    'down',
    'down',
    'right',
    'right',
    'up',
    'right',
    'down',
    'right',
    'right',
    'right',
    'right',
  ],
});
