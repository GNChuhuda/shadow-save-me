import { defineLevel } from './schema';

export const level03 = defineLevel({
  id: 'level03',
  number: 3,
  title: '易碎的来路',
  tagline: '影子走过的地方会塌陷，走过的路不一定还在。',
  description: '三道回声门分散在岔路之间，带裂纹的地板一旦被影子踩过就永远消失。',
  map: [
    '#############',
    '#S#.######..#',
    '#..AG.*#.*..#',
    '#.####...####',
    '#######.#####',
    '###E.I#*#####',
    '#####.#C.####',
    '####B*.H.####',
    '#############',
  ],
  delay: 3,
  theme: 'crumbling-halls',
  assistByDefault: false,
  initialFeedback:
    '本关有三道回声门。带裂纹的格子是易碎地板：影子踩上去时它会塌陷，之后不能再走。',
  victoryText: '你让影子在身后踩塌了来路，也赶在它到来之前从 B 抽身而退。',
  guide: {
    steps: [
      '易碎地板（带裂纹的格子）被你踩上时不会有事；<b>三步后影子踩上去</b>，它就会塌陷，之后谁也不能再走。',
      '三道回声门各认一个开关：进入 <b class="echo-text">G</b> 时影子要在 <b class="a-text">A</b>，进入 <b class="h-text">H</b> 时影子要在 <b class="c-text">C</b>，进入 <b class="i-text">I</b> 时影子要在 <b class="b-text">B</b>。',
      '在影子到达某块易碎地板之前，你还有两回合的余地可以原路折返。走进岔路前，先想好怎么回来。',
    ],
    legend: [
      { kind: 'player', label: '当前的你' },
      { kind: 'ghost', label: '过去的你' },
      { kind: 'a', label: 'G 对应开关 A' },
      { kind: 'c', label: 'H 对应开关 C' },
      { kind: 'b', label: 'I 对应开关 B' },
      { kind: 'fragile', label: '易碎地板' },
    ],
    detailTitle: '塌陷的时机',
    detail:
      '影子踩上易碎地板的那一回合起，这块地板就不能再进入。所以经过一块易碎地板后，你最多只有两步的余地可以原路返回；再久一些，回去的路就没了。走不通时可以撤销，或者使用死局提示里的回溯按钮。',
    goal: '小目标：求解器验证最短通关路线为 24 步。',
  },
  mechanics: {
    allowWait: false,
    instantGates: [
      {
        tile: 'G',
        ghostSwitch: 'A',
        blockedMessage:
          '⌛ G 门拒绝通行：这一步结束时，影子必须恰好位于 A。此步未计入回合。',
        passedMessage:
          '✦ 已穿过 G！前面带裂纹的地板是易碎地板，先走上去看看会发生什么。',
      },
      {
        tile: 'H',
        ghostSwitch: 'C',
        blockedMessage:
          '⌛ H 门拒绝通行：这一步结束时，影子必须恰好位于 C。此步未计入回合。',
        passedMessage:
          '✦ 已穿过 H！通往 C 的那块易碎地板马上会塌掉，来路已经回不去了。',
      },
      {
        tile: 'I',
        ghostSwitch: 'B',
        blockedMessage:
          '⌛ I 门拒绝通行：这一步结束时，影子必须恰好位于 B。此步未计入回合。',
        passedMessage: '✦ 已穿过 I！出口就在左边。',
      },
    ],
    exit: {
      tile: 'E',
    },
  },
  hints: [
    '提示 1 / 3：带裂纹的地板会在影子踩上去时塌掉。先找一块必须经过的易碎地板走过去，回头看看发生了什么。',
    '提示 2 / 3：C 在一块易碎地板后面，进去之后就不能从原路回来，要从另一侧直接走向 H。B 在另一块易碎地板后面，是一条死路：必须赶在影子到来之前原路退回来。',
    '提示 3 / 3：一条 24 步的完整路线：↓ → → ↑ ↓ → → → ↓ → ↓ ↓ ↓ → ↓ ← ← ← ← → ↑ ↑ ← ←。',
  ],
  verifiedRoute: [
    'down',
    'right',
    'right',
    'up',
    'down',
    'right',
    'right',
    'right',
    'down',
    'right',
    'down',
    'down',
    'down',
    'right',
    'down',
    'left',
    'left',
    'left',
    'left',
    'right',
    'up',
    'up',
    'left',
    'left',
  ],
});
