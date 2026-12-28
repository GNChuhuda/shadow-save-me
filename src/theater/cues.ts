import type { Theater } from './engine';
import { atWindow, EAST, WEST, RADIUS, parcel, UP_TICKS, LOWER, DWELL } from './pass';
import { glass, high, DROP, ROPE } from './storm';

/** Directional cues double as off-screen signals in the portrait camera. */
export function postHint(game: Theater) {
  const { actor: a, pass } = game.frame;
  const p = pass!;
  const west = atWindow(a, WEST);
  const east = atWindow(a, EAST);
  const take = game.takes[0];
  switch (p.phase) {
    case 'practice':
      if (p.rehearsed) return '抛球已录下，点「留影」去楼下';
      if (!p.ready) return '上层排练 · 跑到右窗等两秒 →';
      if (east && p.stay < DWELL && a.vx >= 0) return '等表盘变金，给楼下留出时间';
      if (west) return '空手点「抛球」，记下回传时刻';
      return '← 折回左窗，排练回传';
    case 'waiting':
    case 'held': {
      if (p.phase === 'held' && !east) return '先回右窗，带球进暗区会熄灭 →';
      if (!take?.at(-1)?.pass?.rehearsed) return '点「改录」，去右窗等候再回左窗抛球';
      if (game.tick + UP_TICKS > (game.marks.lastCatch ?? -1)) return '错过右窗，倒带或改录多等一会儿';
      if (p.phase === 'waiting')
        return a.x > 400 && a.x < 550 && a.y === LOWER ? '向右跳上邮包箱' : '去右窗取球，途中跳上邮包箱 →';
      return take[game.tick + UP_TICKS]?.pass?.stay ? '现在抛给蓝影！马上往左跑' : '等蓝影到右窗，再向上抛球';
    }
    case 'up':
      return '← 光球在飞，马上向左折返';
    case 'down':
    case 'carried':
      if (west) return '站稳，等蓝影把球抛下来';
      if (a.x < WEST - RADIUS) return '往右一点，回到左窗接球 →';
      if (a.y === parcel.top && !game.frame.spark) return '原地再跳可摘星，别错过左窗';
      if (a.y === LOWER && a.x >= 650 && a.x < 786) return '向左跳上邮包箱';
      return '← 赶到左窗，站稳自动接球';
    case 'caught':
      return '← 接住了！把光球送进左侧时空环';
    case 'lost':
      return p.miss === 'dark'
        ? '光球熄灭了，倒带后隔窗传球'
        : p.miss === 'blue'
          ? '蓝影没接到，倒带调整抛球时间'
          : '没接到回传，倒带后在左窗站稳';
  }
}

export function stormHint(game: Theater) {
  const { actor: a, storm } = game.frame;
  const s = storm!;
  const bridge = a.x >= glass.left && a.x <= glass.right;
  if (s.practice) {
    if (s.aimedGlass) return '落点已锁定，点「留影」';
    if (!s.aimedRope) {
      if (Math.abs(a.x - ROPE) <= 72) return '在黄纹上原地跳，锁定吊索';
      if (a.x > ROPE + 72) return '← 回到吊箱下方的黄纹';
      if (s.warning?.target === 'bridge') return '去程要保住桥面，倒带撤回这次跳跃';
      return '先走过玻璃桥，到吊箱下面 →';
    }
    if (bridge) return '在玻璃上跳起，落地引雷';
    if (a.x < glass.left) return '回到玻璃桥上，跳起再落下 →';
    if (Math.abs(a.x - ROPE) <= 90 && s.warning?.target === 'rope') return '先等一等，给登高留时间';
    return '← 跑回桥上，原地跳一次';
  }
  if (s.hit) return '被击中了，倒带后避开雷区和落箱';
  if (s.warning?.target === 'rope' && a.x > 805 && a.y <= glass.top)
    return a.x > ROPE + 48 ? '靠右墙站稳，等吊箱落下 →' : '← 退到黄纹左侧，避开落箱';
  if (s.warning && Math.abs(a.x - s.warning.x) < 86 && a.y <= glass.top) {
    return a.x <= s.warning.x ? '← 离开橙色雷区！' : '离开橙色雷区！→';
  }
  if (a.y > glass.top) {
    if (!s.core) return '还没拿光核，倒带回到桥面';
    return '带着光核跑进下层出口 →';
  }
  if (s.core) {
    if (s.glassAge >= 0) {
      if (a.x < glass.left) return '右边的缺口通往下层 →';
      return a.x < 720 && !game.frame.spark && s.glassAge < 58
        ? '← 从桥边跃入缺口摘星'
        : '← 回到断桥，从缺口落下';
    }
    return a.x > 690 ? '← 原路折返，等雷劈碎玻璃' : '避开落点，等桥面碎开';
  }
  if (s.glassAge >= 0 && a.x < glass.left) return '桥断得太早，点「改录」调整落点';
  if (s.boxAge < 0) {
    if (a.x > 970) return '留在黄纹右侧，等落箱';
    if (a.x > 805) return '← 退到黄纹左边，避开落箱';
    if (a.x >= 680) return '在这里等影子引雷，避开黄纹';
    return '先过桥，在黄纹左边等落箱 →';
  }
  if (s.boxAge < DROP) return '等吊箱落稳，再往右跳';
  if (a.y <= high.top && a.x >= high.left - 16) return '触碰高台上发光的晶体';
  if (a.y < glass.top) return '从箱顶再跳一次，向右登上高台';
  if (a.x > ROPE) return '先向左跳上箱顶，再向右登高';
  return '向右跳上木箱，再跳上高台';
}
