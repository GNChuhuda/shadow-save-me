import type { Duel } from './engine';
import { eyeRemaining, type Finale, type HuntDamage } from './finale';

const causes = {
  wolf: '紫狼冲出右门',
  slash: '红线斩中小影',
  eye: '巨眼超时攻击',
} satisfies Record<HuntDamage['kind'], string>;

export function huntTip(s: Duel, f: Finale) {
  if (s.life) return '灯灭不扣血，但必须保住至少一盏灯。';
  switch (f.wounds.at(-1)?.kind) {
    case 'wolf':
      return '提前织墙拦住紫狼，别让它冲出右门。';
    case 'slash':
      return '红线落下时，两个端点也会伤到小影。随鸟飞离红线。';
    case 'eye':
      return '巨眼倒数归零就会攻击。尽快打完这一波，倒数就会重置。';
  }
  return '';
}

export function huntHistory(f: Finale) {
  if (!f.wounds.length) return '';
  const rows = f.wounds.map(
    ({ kind, wave, at }) =>
      `<li><time>${at.toFixed(1)} 秒</time><span>第 ${wave} 波</span><strong>${causes[kind]}</strong><b>−1</b></li>`
  );
  return `<section class="br-wounds"><h3>扣血记录</h3><ol>${rows.join('')}</ol></section>`;
}

export function huntHud() {
  return `<div class="br-eye-clock" hidden>巨眼倒数 <b></b> 秒</div>
  <div class="br-wound" role="status"></div>
  <div class="br-lamp-out" role="status"></div>`;
}

export function mountHuntHud(frame: HTMLElement) {
  const countdown = frame.querySelector<HTMLElement>('.br-eye-clock')!;
  const seconds = countdown.querySelector('b')!;
  const damage = frame.querySelector<HTMLElement>('.br-wound')!;
  const lamps = frame.querySelector<HTMLElement>('.br-lamp-out')!;
  const life = frame.querySelector<HTMLElement>('.br-dial')!;
  return (s: Duel, f: Finale) => {
    countdown.hidden = s.mode !== 'play' || f.intro < 1 || !!f.rest || !!f.ending;
    if (!countdown.hidden) {
      const left = eyeRemaining(f);
      const value = (Math.ceil(left * 10) / 10).toFixed(1);
      if (seconds.textContent !== value) seconds.textContent = value;
      countdown.classList.toggle('urgent', left <= 3);
    }
    const hit = f.wounds.at(-1);
    const recent = hit && s.time - hit.at < 2.35;
    const message = recent ? '−1　' + causes[hit.kind] : '';
    if (damage.textContent !== message) damage.textContent = message;
    life.classList.toggle('hit', !!recent);
    const left = f.lights.filter((l) => l.out === null).length;
    const out = f.lights.some((l) => l.out !== null && l.out < 0.95);
    const status = out ? (left ? '灯灭 · 还剩 ' + left + ' 盏' : '灯火尽灭') : '';
    if (lamps.textContent !== status) lamps.textContent = status;
  };
}
