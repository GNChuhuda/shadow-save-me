import type { Duel } from './engine';
import { eyeRemaining, type Finale, type DamageKind } from './finale';
import type { CombatWarning } from './fieldWarnings';
import { fieldNotice } from './fieldHistory';

const causes = {
  wolf: ['紫狼冲出右门', '提前织墙拦住紫狼，别让它冲出右门。'],
  slash: ['红线斩中小影', '红线落下时，两个端点也会伤到小影。随鸟飞离红线。'],
  eye: ['巨眼超时攻击', '巨眼倒数归零就会攻击。尽快打完这一波，倒数就会重置。'],
  claw: ['巨爪击中小影', '等红爪锁定，再织墙带小影飞出红圈。'],
  feather: ['飞羽击中白燕', '看白燕的落点。白燕身边出现红色警告时，及时折返躲开紫圈。'],
  devoured: ['无相吞掉灵火', '等红环收拢后再传火。点亮赤灯可阻止吞火。'],
  block: ['白狐截走灵火', '红爪挡住接火点时，让金乌折返改道。点亮金灯可赶走白狐。'],
  fall: ['灵火落地', '留意接火点。金线够不到火时，试着让金乌折返。'],
  stealTimeout: ['夺火超时', '在夺火倒数结束前，让白燕的线扫过携火狼，拔钉传火。'],
  lightTimeout: ['点灯超时', '金乌接火后，飞到暗灯旁按「点灯」。折返可以抄近路。'],
  mirrorSlash: ['镜斩击中小影', '织墙三秒后，分身会在对面斩下。带小影离开紫线和两端。'],
  mirrorNet: ['小影落入分身网', '分身会复制你的网。紫色菱形变实后，等它消失再经过。'],
  recoil: ['核心反震', '黑墙出现后，先换金乌收网缚住核心，再让白燕穿过核心。'],
  eclipse: ['暗月侵蚀', '暗月倒数归零会扣血。折返诱核心入网，缚住它就能暂停倒数。'],
} satisfies Record<DamageKind, [string, string]>;

export function damageTip(s: Duel, f: Finale) {
  if (!f.phase && s.life) return '灯灭不扣血，但必须保住至少一盏灯。';
  const last = f.wounds.at(-1);
  return last ? causes[last.kind][1] : '';
}

export function damageHistory(f: Finale) {
  if (!f.wounds.length) return '';
  const rows = f.wounds.map(({ kind, phase, wave, at }) => {
    const where = phase ? '第 ' + phase + ' 阶段' : '第 ' + wave + ' 波';
    return `<li><time>${at.toFixed(1)} 秒</time><span>${where}</span><strong>${causes[kind][0]}</strong><b>−1</b></li>`;
  });
  return `<section class="br-wounds"><h3>扣血记录</h3><ol>${rows.join('')}</ol></section>`;
}

export function damageHud(showThreats: boolean) {
  return `<div class="br-wound" role="status"></div>
    <div class="br-lamp-out" role="status"></div>
    ${
      showThreats
        ? '<div class="br-threats"><b></b><b></b></div>'
        : '<div class="br-eye-clock" hidden>巨眼倒数 <b></b> 秒</div>'
    }`;
}

const seconds = (left: number) => (Math.ceil(Math.max(0, left) * 10) / 10).toFixed(1);
const write = (el: HTMLElement, value: string) => {
  if (el.textContent !== value) el.textContent = value;
};

export function mountDamageHud(frame: HTMLElement) {
  const countdown = frame.querySelector<HTMLElement>('.br-eye-clock');
  const value = countdown?.querySelector('b');
  const badges = frame.querySelectorAll<HTMLElement>('.br-threats b');
  const damage = frame.querySelector<HTMLElement>('.br-wound')!;
  const lamps = frame.querySelector<HTMLElement>('.br-lamp-out')!;
  const life = frame.querySelector<HTMLElement>('.br-dial')!;
  const foes = frame.querySelector<HTMLElement>('.br-foes')!;
  return (s: Duel, warnings: CombatWarning[]) => {
    const f = s.finale;
    const wound = f?.wounds.at(-1);
    const loss = s.losses.at(-1);
    const notice =
      wound && s.time - wound.at < 2.35
        ? { delta: '−1', cause: causes[wound.kind][0], tone: 'hit' }
        : loss && s.time - loss.at < 2.35
          ? fieldNotice(loss)
          : null;
    const tone = notice?.tone ?? '';
    if (damage.dataset.tone !== tone) damage.dataset.tone = tone;
    write(damage, notice ? notice.delta + '　' + notice.cause : '');
    life.classList.toggle('hit', tone === 'hit' && !s.weave);
    foes.classList.toggle('hit', (!!s.weave && tone === 'hit') || tone === 'score' || tone === 'lamp');
    if (f && countdown && value) {
      countdown.hidden = s.mode !== 'play' || f.intro < 1 || !!f.rest || !!f.ending;
      if (!countdown.hidden) {
        const left = eyeRemaining(f);
        write(value, seconds(left));
        countdown.classList.toggle('urgent', left <= 3);
      }
      const left = f.lights.filter((l) => l.out === null).length;
      const out = f.lights.some((l) => l.out !== null && l.out < 0.95);
      write(lamps, out ? (left ? '灯灭 · 还剩 ' + left + ' 盏' : '灯火尽灭') : '');
      return;
    }
    const lamp = f?.phase === 2 && f.lampLostAt !== undefined && s.time - f.lampLostAt < 1.8;
    write(lamps, lamp ? '狼袭熄灯 · 未扣血' : '');
    // Keep the stage deadline visible alongside the most urgent of overlapping attacks.
    const visible =
      warnings.length <= 2
        ? warnings
        : [warnings.find((cue) => cue.mark) ?? warnings[0], warnings.at(-1)!];
    badges.forEach((badge, i) => {
      const cue = visible[i];
      if (cue && badge.dataset.tone !== cue.tone) badge.dataset.tone = cue.tone;
      write(
        badge,
        cue ? cue.label + (cue.left === undefined ? '' : ' ' + seconds(cue.left) + ' 秒') : ''
      );
    });
  };
}
