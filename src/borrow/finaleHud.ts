import './finale.css';
import { levels } from '../levels';
import { theaterLevels } from '../theater/levels';
import { loadProgress } from '../ui/settings';
import { borrowLevels } from './levels';
import { titles } from './finale';

const stages = titles.slice(1);

export function bossMeter(): string {
  return `<div class="br-boss" role="meter" aria-valuemin="0" aria-valuemax="9" aria-valuenow="9"
    aria-label="无相 · ${stages[0]}" data-stage="1">
    <strong><span>无相 · </span><b>${stages[0]}</b></strong>
    <div class="br-vital" aria-hidden="true">${'<i></i>'.repeat(9)}</div>
  </div>`;
}

export function updateBossMeter(root: HTMLElement, phase: number, remaining: number): void {
  const meter = root.querySelector<HTMLElement>('.br-boss');
  if (!meter) return;
  const left = (3 - phase) * 3 + remaining;
  if (meter.dataset.stage !== String(phase)) {
    const name = stages[phase - 1];
    meter.dataset.stage = String(phase);
    meter.querySelector('b')!.textContent = name;
    meter.setAttribute('aria-label', '无相 · ' + name);
  }
  if (meter.getAttribute('aria-valuenow') === String(left)) return;
  meter.setAttribute('aria-valuenow', String(left));
  meter.querySelectorAll('i').forEach((segment, i) => {
    segment.classList.toggle('spent', i >= left);
  });
}

export function chapterStats(): string {
  const progress = loadProgress();
  function row(name: string, list: readonly { id: string }[], stars: boolean) {
    const wins = list.filter(({ id }) => progress[id]?.completed).length;
    const count = list.filter(({ id }) => progress[id]?.routeBests?.spark !== undefined).length;
    return `<tr><th scope="row">${name}</th><td>${wins} / ${list.length}</td>
      <td>${stars ? '★ ' + count + ' / ' + list.length : ''}</td></tr>`;
  }
  return `<section class="br-epilogue">
    <blockquote>你一直以为，它在追赶你。<br>直到最后，你才发现。<br><em>它一直在等你回头。</em></blockquote>
    <table aria-label="三章进度">
      <thead><tr><th>篇章</th><th>通关</th><th>摘星</th></tr></thead>
      <tbody>
        ${row('回声迷宫', levels, false)}
        ${row('时间剧场', theaterLevels, true)}
        ${row('借影', borrowLevels, true)}
      </tbody>
    </table>
  </section>`;
}
