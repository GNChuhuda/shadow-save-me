import { defineLevel } from './schema';

export const level01 = defineLevel({
  id: 'level01',
  number: 1,
  title: '回声狭门',
  tagline: '一条看似笔直的路，却被过去的自己挡住。',
  description:
    '只有绕一小段路，才能让三步前的影子替你打开回声门。',
  map: [
    '###########',
    '#S.#..#...#',
    '#..#..#...#',
    '#.AG.BD.E.#',
    '#..#..#...#',
    '#..#..#...#',
    '###########',
  ],
  delay: 3,
  theme: 'dusk-corridor',
  assistByDefault: true,
  initialFeedback: '影子比你慢三步。进 G 的那一步，让影子踩上 A。',
  victoryText: '你主动绕了一个小圈，才让过去的自己赶上正确时机。',
  guide: {
    steps: [
      '你走一步，影子跟着走到你<b>三步前</b>的位置。',
      '你进 <b class="echo-text">G</b> 的那一步，影子要踩在 <b class="a-text">A</b> 上。',
      '影子踩 <b class="a-text">A</b>、你踩 <b class="door-text">B</b>，<b>同时到位</b>就能永久打开 D。走到 ✦ 即可通关。',
    ],
    detailTitle: '看影子的落点',
    detail: '光圈标出下一步，开启轨迹后数字标出未来三步。不能原地等待，撞墙和撞门都不计步。',
    goal: '最短 11 步',
  },
  mechanics: {
    allowWait: false,
    instantGates: [
      {
        tile: 'G',
        ghostSwitch: 'A',
        blockedMessage: '进 G 时，影子要踩在 A 上。这步不计数。',
        passedMessage: '已过 G。影子踩 A、你踩 B，同时开 D。',
      },
    ],
    persistentDoor: {
      tile: 'D',
      ghostSwitch: 'A',
      playerSwitch: 'B',
      persistent: true,
    },
    exit: {
      tile: 'E',
    },
  },
  hints: [
    '提示 1 / 3：要进 G，影子必须刚好在那一回合踩住 A。直接从 A 向右走，时间对不上。',
    '提示 2 / 3：本关不能原地等待。到达 A 后，不妨先走到旁边一格，再回到 A，然后尝试进 G。',
    '提示 3 / 3：一条 11 步的完整路线：↓ ↓ → ↑ ↓ → → → → → →。其中到 A 之后的“↑ ↓”就是关键空间绕路。',
  ],
  verifiedRoute: [
    'down',
    'down',
    'right',
    'up',
    'down',
    'right',
    'right',
    'right',
    'right',
    'right',
    'right',
  ],
});
