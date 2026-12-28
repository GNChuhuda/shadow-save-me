import { SEA, cueIndex, onCrest, tuned, type Concert } from './concert';
import type { Theater } from './engine';

const standBy: Record<Concert['kind'], string> = {
  tide: '右岸取月光，再乘浪板返回左岸',
  prism: '跃过三道光幕，抵达右岸',
  loom: '随琴弦前进，借弦峰摘音符',
  ice: '倒放启航，先左再右，最后返回左岸',
  finale: '借弦峰按顺序奏响三枚音符',
};
export function concertHint(game: Theater) {
  const { level, frame: f, takes, tick } = game;
  const s = level.concert!,
    p = f.performance!;
  const { kind } = s;
  const { actor: a } = f;
  if (p.reason === 'beam') return '撞上光幕了，倒带调整过幕时间';
  if (p.reason === 'spike') return '碰到红刺了，倒带到起跳前';
  if (p.reason === 'fall') return '踏空了，倒带调整落点或改录';
  if (p.practice) {
    if (p.take) {
      if (!tick) return s.reverse ? '点「跟录」，跟随倒放的蓝影' : '点「跟录」，在光带里跟着蓝影跳';
      if (!p.deck?.solid) return '弦断了，倒带让紫影留在光带里';
      if (tick >= takes[0].length - 1) return '站稳后留影，准备登台';
      const index = cueIndex(s, p);
      if (kind === 'loom' && Math.abs(p.deck.x - s.notes[index].x) < 110 && !tuned(s, index, p.deck))
        return index ? '放慢紫影，拉长弦' : '紫影跟紧，缩短弦';
      if (p.deck.top < SEA - 40) return '琴弦已升起，留出落地时间';
      return '蓝影起跳时，紫影也要跳';
    }
    switch (kind) {
      case 'prism':
        if (!tick) return '跳过棱镜，观察上方哪道光幕熄灭';
        if (p.open[1]) return '粉光左右镜像，留意远处的蓝光';
        if (p.open[0]) return '两端蓝光相连，熄灭只持续片刻';
        return '安排三次过幕时机，站稳后留影';
      case 'tide':
        if (!tick) return '试着跑和跳，浪板会跟随你';
        if (a.x > 870) return '右岸取月光，记得留出折返时间';
        if (a.facing < 0) return '左岸也要登高，完成往返后留影';
        return '高处要借浪峰，两岸都要去';
      case 'loom':
        return tick ? '在音符下跳，给台上的自己留出时间' : '先短弦后长弦，蓝影在前拉弦';
      case 'ice':
        return game.rehearsed ? '右端留影，冰舟将倒放' : '往返取音符，穿冰幕要跳，右端留影';
      case 'finale':
        return game.rehearsed ? '左端留影，蓝影将倒放' : '蓝影倒放，先排练尾声，左端留影';
    }
  }
  if (!tick) return standBy[kind] + ' · 点「开演」';
  const exit = level.platforms.at(-1)!;
  if (
    p.note === s.notes.length &&
    a.grounded &&
    a.x >= exit.left - 16 &&
    a.x <= exit.right + 16 &&
    a.y === exit.top
  ) {
    return level.goal > 600 ? '进入右侧时空环' : '进入左侧时空环';
  }
  if (p.deck && !p.deck.solid) return '琴弦断开，点「改录」调整间距';
  if (takes.every((t) => tick >= t.length - 1)) return '影子已停，倒带重试或点「改录」';
  if (kind === 'prism') return '光幕缩回时，跳过缺口';
  if (kind === 'loom' && p.note < 2 && Math.abs(a.x - s.notes[p.note].x) < 120 && !tuned(s, p.note, p.deck))
    return p.note ? '第二枚要长弦，紫影需要落后更多' : '第一枚要短弦，紫影需要靠近';
  if (onCrest(f)) return '借力起跳';
  if (kind === 'tide')
    return p.note ? '回到左岸的时空环' : a.x < 850 ? '过红刺只按跳跃，登岸再加方向' : '去右岸取月光';
  const next = s.notes[p.note];
  if (!next) return level.goal > 600 ? '借弦峰登上右岸' : '借冰舟跃上左岸';
  const dir = next.x < a.x - 45 ? '←' : next.x > a.x + 45 ? '→' : '↑';
  return (
    dir +
    '  音符 ' +
    (p.note + 1) +
    ' / ' +
    s.notes.length +
    '　·　' +
    (kind === 'ice' ? '冰舟跃起后再跳' : '双影合跳后再跳')
  );
}
