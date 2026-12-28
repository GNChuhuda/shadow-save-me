import { beamSource, type Concert } from './concert';
import type { Recording } from './engine';

const stages = ['初始', '① 对调', '② 复原'];

// The same left-to-right order drives the diagram, the map, and collisions.
export function prismPattern(s: Concert, note: number) {
  return s.beams.map((_, i) => (beamSource(s, { note }, i) === 1 ? 'pink' : 'blue'));
}
export function prismGuide(s: Concert) {
  const options = stages.map((name, note) => {
    const pattern = prismPattern(s, note);
    const voice = pattern.map((v) => (v === 'blue' ? '蓝菱' : '粉环')).join('、');
    return `<button type="button" data-prism="${note}" aria-label="${name}，从左到右为${voice}">
      <span>${name}</span><span class="th-sequence" aria-hidden="true">${pattern.map((v) => `<i class="${v}"></i>`).join('')}</span>
    </button>`;
  });
  return (
    '<div class="th-prism" role="group" aria-label="三道光幕，起步前可预览">' +
    options.join('<b aria-hidden="true">›</b>') +
    '</div>'
  );
}

export function previewHint(note: number) {
  return note === 1 ? '预览 ① · 中间变蓝菱，两侧变粉环' : '预览 ② · 中间回到粉环，两侧回到蓝菱';
}

// Read the transition from the recording so slow motion, rewind and replay stay in sync.
export function prismChangeProgress(history: Recording, tick: number) {
  const note = history[tick].performance?.note;
  if (!note) return undefined;
  const duration = 48;
  for (let k = tick; k > Math.max(0, tick - duration); k--) {
    if (history[k - 1].performance?.note !== note) return (tick - k) / duration;
  }
  return undefined;
}
