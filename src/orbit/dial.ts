import { GOAL_RADIUS, trace } from './engine';
import type { Beam, Move, OrbitLevel, OrbitState } from './engine';

type Point = { x: number; y: number };
const R = 250;
const origin = { x: 0, y: 0 };
const gold = '#ffcf79';
const mint = '#64ffcb';
const blue = '#67e9ff';
const lilac = '#c4a1ff';
const tau = Math.PI * 2;
const point = (h: number, r = R): Point => ({
  x: Math.sin((h * tau) / 12) * r,
  y: -Math.cos((h * tau) / 12) * r,
});
const xy = ({ x, y }: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`;
const at = (p: Point) => `translate(${xy(p)})`;
const scale = (p: Point) => ({ x: p.x * R, y: p.y * R });
const repeat = (count: number, body: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => body(i)).join('');
const arc = (h: number, half: number, r: number) =>
  `M${xy(point(h - half, r))} A${r} ${r} 0 0 1 ${xy(point(h + half, r))}`;
const ring = (r: number, color: string, width = 1, opacity = 1) =>
  `<circle r="${r}" stroke="${color}" fill="none" stroke-width="${width}" opacity="${opacity}"/>`;
const disc = (r: number, color: string) => `<circle r="${r}" fill="${color}"/>`;
const star = (n: number, outer: number, inner: number, fill: string) =>
  `<polygon fill="${fill}" points="${repeat(n * 2, (i) => xy(point((i * 6) / n, i % 2 ? inner : outer)) + ' ')}"/>`;

const defs = `<defs>
  <linearGradient id="brass" x1="12%" y1="12%" x2="86%" y2="90%">
    <stop stop-color="#ffefc0"/><stop offset=".16" stop-color="#b18351"/>
    <stop offset=".31" stop-color="#704230"/><stop offset=".48" stop-color="#f7cb82"/>
    <stop offset=".63" stop-color="#9c6341"/><stop offset=".8" stop-color="#ffeaac"/>
    <stop offset="1" stop-color="#865131"/>
  </linearGradient>
  <radialGradient id="dial-ink">
    <stop stop-color="#212751" stop-opacity=".56"/><stop offset=".69" stop-color="#0c1938" stop-opacity=".44"/>
    <stop offset=".93" stop-color="#0c1940" stop-opacity=".72"/><stop offset="1" stop-color="#050f24"/>
  </radialGradient>
  <radialGradient id="dial-metal">
    <stop offset=".78" stop-color="#080c1d"/><stop offset=".83" stop-color="#25335a"/>
    <stop offset=".86" stop-color="#111732"/><stop offset=".956" stop-color="#182445"/>
    <stop offset=".986" stop-color="#0b1126"/><stop offset="1" stop-color="#070b1b"/>
  </radialGradient>
  ${[
    ['sun', gold],
    ['aqua', blue],
    ['iris', lilac],
    ['mint', mint],
  ]
    .map(
      ([id, c]) => `
    <radialGradient id="glow-${id}"><stop stop-color="${c}"/><stop offset=".18" stop-color="${c}" stop-opacity=".55"/>
      <stop offset=".5" stop-color="${c}" stop-opacity=".16"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
  `
    )
    .join('')}
  <radialGradient id="sun-glass"><stop stop-color="#fff"/><stop offset=".42" stop-color="#fffeda"/><stop offset=".81" stop-color="#ffcf62"/><stop offset="1" stop-color="#ff9346"/></radialGradient>
  <linearGradient id="chord" gradientUnits="userSpaceOnUse"><stop stop-color="${lilac}"/><stop offset=".4" stop-color="#cec8ff"/><stop offset="1" stop-color="${blue}"/></linearGradient>
  <linearGradient id="brass-face" x2="0" y2="1"><stop stop-color="#fff4cc"/><stop offset=".27" stop-color="#c89955"/><stop offset=".7" stop-color="#73432c"/><stop offset="1" stop-color="#ffd485"/></linearGradient>
</defs>`;

/** Static enamel, brass and engraved celestial grid. The moving pieces sit above it. */
function instrument(): string {
  const metal = 'url(#brass)';
  const face = 'url(#brass-face)';
  return `
  <g class="ast-metal">
    ${ring(297, '#040813', 14, 0.77)}
    ${ring(299, metal, 5)}${ring(303, gold, 0.6, 0.74)}
    ${ring(273, 'url(#dial-metal)', 49)}
    ${disc(250, 'url(#dial-ink)')}
    ${ring(294, metal, 2)}${ring(291, gold, 0.65, 0.76)}
    ${ring(262, metal, 1.7)}${ring(257, '#ffdf9e', 0.85, 0.85)}
    ${ring(250, metal, 2.2)}${ring(243, '#ddc088', 0.7, 0.58)}
    ${repeat(
      12,
      (i) => `<g transform="rotate(${i * 30 + 15})">
      <path d="M-8 -293 L0 -304 L8 -293 L0 -281Z" fill="#10142b" stroke="${face}" stroke-width="1.6"/>
      <path d="M-3 -293 L0 -298 L3 -293 L0 -288Z" fill="#f4d190"/>
      <path d="M-4 -269 L0 -275 L4 -269 L0 -263Z" fill="${face}"/>
      <path d="${arc(0, 0.32, 284)}" fill="none" stroke="${gold}" opacity=".42"/>
    </g>`
    )}
    ${repeat(144, (i) => (i % 12 === 0 ? '' : `<path transform="rotate(${i * 2.5})" d="M0 -${i % 3 ? 254 : 257} V-${i % 3 ? 248 : 240}" stroke="#ffdc9e" opacity="${i % 3 ? 0.52 : 0.85}" stroke-width="${i % 3 ? 0.9 : 1.4}"/>`))}
    <g fill="none" stroke="#b0cfff" opacity=".2" stroke-width=".85">
      ${repeat(6, (i) => `<path d="M${xy(point(i, 231))} L${xy(point(i + 6, 231))}" stroke-dasharray="2 8"/>`)}
      <circle r="207"/><circle r="204" stroke-dasharray="1 9"/>
      <circle r="133" stroke-dasharray="3 8"/><circle r="79"/>
      <ellipse rx="222" ry="108" transform="rotate(-34)"/>
      <ellipse rx="222" ry="108" transform="rotate(34)"/>
    </g>
    <g fill="none" stroke="#e7c891" opacity=".42">
      ${repeat(
        12,
        (i) => `<g transform="rotate(${i * 30})">
        <path d="M-16 -241 Q-14 -224 0 -216 Q14 -224 16 -241 M-6 -232 L0 -222 L6 -232"/>
        <path d="M0 -211 l3 4 -3 4 -3 -4Z" fill="#edcd90"/>
      </g>`
      )}
      ${ring(73, gold, 0.75, 0.9)}
      ${repeat(8, (i) => `<path transform="rotate(${i * 45})" d="M-6 -53 L0 -${i % 2 ? 69 : 95} L6 -53" opacity=".7"/>`)}
    </g>
    ${repeat(
      4,
      (i) => `<g transform="rotate(${90 * i})">
      <path d="M-42 -299 Q-23 -300 -12 -310 L0 -318 L12 -310 Q23 -300 42 -299 L23 -293 H-23Z" fill="#17203b" stroke="${face}" stroke-width="2"/>
      <path d="M-8 -304 L0 -315 L8 -304 L0 -294Z" fill="${face}"/>
      <path d="M0 -311 L4 -304 L0 -298 L-4 -304Z" fill="#0c1b36"/>
    </g>`
    )}
  </g>
  <g class="ast-stars">
    ${repeat(
      132,
      (
        i
      ) => `<g transform="${at(point(i * 7.41641, 52 + (178 * ((i * 43) % 137)) / 137))}" opacity="${0.2 + (i % 7) * 0.09}">
      ${i % 11 === 0 ? star(4, 3.6, 1, '#cce3ff') : disc(i % 4 === 0 ? 1.24 : 0.76, '#d2e4ff')}</g>`
    )}
  </g>
  <g class="ast-numbers" fill="#eedcba" text-anchor="middle" font-family="Georgia,serif" font-size="23">
    ${repeat(
      12,
      (
        i
      ) => `<g transform="${at(point(i))}">${disc(7, '#08152e')}${ring(7, face, 1.75)}${disc(2.4, '#c7b586')}</g>
      <text transform="${at(point(i, 277))}" y="7.6">${i || 12}</text>`
    )}
  </g>`;
}

function sun(): string {
  return `<g class="ast-sun">
    ${disc(82, 'url(#glow-sun)')}
    <g class="ast-rotor" fill="none">
      ${repeat(24, (i) => `<path transform="rotate(${i * 15})" d="M0 -22 V-${i % 3 === 0 ? 46 : i % 2 ? 31 : 35}" stroke="#ffd893" opacity=".72" stroke-width="${i % 3 ? 1 : 1.7}"/>`)}
      ${ring(26, gold, 0.9)}${ring(30, gold, 0.7, 0.75)}
      ${repeat(8, (i) => `<g transform="${at(point(i * 1.5, 42))}">${disc(2.3, '#ffecb4')}</g>`)}
    </g>
    ${star(8, 39, 11, '#ffd88c')}${ring(18, '#ffecb6', 1.5)}
    ${disc(14, 'url(#sun-glass)')}${star(4, 61, 4, '#fff7ba')}${disc(7, '#ffffef')}
  </g>`;
}

function target(h: number, index: number, active: boolean, done: boolean): string {
  const angular = arc(h, GOAL_RADIUS, R);
  const color = done ? gold : mint;
  return `<g opacity="${active || done ? 1 : 0.44}" color="${color}">
    <path d="${angular}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="20" opacity=".17"/>
    <path d="${angular}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="6"/>
    <path d="${angular}" fill="none" stroke="#edfff6" stroke-width="1.5"/>
    ${[-1, 1].map((s) => `<path d="M${xy(point(h + s * GOAL_RADIUS, R - 8))} L${xy(point(h + s * GOAL_RADIUS, R + 8))}" stroke="currentColor" stroke-width="3"/>`).join('')}
    <g transform="${at(point(h, 212))}">
      ${active ? disc(42, 'url(#glow-mint)') : ''}
      <g class="${active ? 'ast-pulse' : ''}">${ring(20, color, 1.2)}</g>
      ${disc(15, '#092932')}${ring(15, color, 2.5)}
      <text fill="currentColor" text-anchor="middle" y="6" font-size="18" font-weight="bold">${done ? '✓' : index + 1}</text>
    </g>
  </g>`;
}

function rays(beam: Beam, preview: boolean, flowing = false): string {
  const end = scale(beam.end);
  const bend = beam.bounce && scale(beam.bounce);
  const positions = bend ? [origin, bend, end] : [origin, end];
  const d = 'M' + positions.map(xy).join(' L');
  const color = beam.hit ? mint : '#ffc04f';
  if (preview) {
    return `<path d="${d}" fill="none" stroke="${beam.hit ? mint : '#ffdf8a'}" opacity=".94" stroke-width="3" stroke-dasharray="8 7"/>
      <g transform="${at(end)}">${ring(10, color, 2.2)}${disc(4, color)}</g>`;
  }
  return `<g stroke-linecap="round" stroke-linejoin="round" fill="none">
    ${[20, 10, 5, 2.5].map((width, i) => `<path d="${d}" stroke="${i === 3 ? '#fffce0' : color}" stroke-width="${width}" opacity="${[0.09, 0.27, 1, 1][i]}"/>`).join('')}
    <path d="${d}" class="ast-stream" stroke="#fff" stroke-width="4" stroke-dasharray="6 52"/>
    <path d="${d}" class="ast-flares" stroke="${color}" stroke-width="11" opacity=".5" stroke-dasharray="1 134"/>
    ${
      flowing
        ? `<g>
      <animateMotion dur="${bend ? '2.1' : '1.45'}s" path="${d}" rotate="auto" repeatCount="indefinite"/>
      <ellipse rx="25" ry="12" fill="url(#glow-${beam.hit ? 'mint' : 'sun'})"/>
      <ellipse rx="6" ry="3" fill="#fffef2"/>
    </g>`
        : ''
    }
    ${bend ? `<g transform="${at(bend)}">${disc(30, 'url(#glow-sun)')}${star(4, 18, 4, '#fff4ce')}${disc(5, '#fff')}</g>` : ''}
    <g transform="${at(end)}">${disc(22, 'url(#glow-' + (beam.hit ? 'mint' : 'sun') + ')')}${star(4, 10, 3, '#fffbd5')}</g>
    ${positions
      .slice(1)
      .map((p, i) => {
        const a = positions[i];
        if (Math.hypot(p.x - a.x, p.y - a.y) < 48) return '';
        return `<path d="M-5 -5 L2 0 -5 5" stroke="#ffffe3" stroke-width="2.6" transform="${at({ x: a.x * 0.34 + p.x * 0.66, y: a.y * 0.34 + p.y * 0.66 })} rotate(${(Math.atan2(p.y - a.y, p.x - a.x) * 180) / Math.PI})"/>`;
      })
      .join('')}
  </g>`;
}

function actor(hour: number, shade: boolean, offset = false): string {
  const color = shade ? lilac : blue;
  const face = shade ? '#472c89' : '#0b688a';
  return `<g transform="${at(point(hour, offset ? R - 31 : R))}">
    ${disc(39, 'url(#glow-' + (shade ? 'iris' : 'aqua') + ')')}
    <g transform="rotate(${shade ? 45 : 0})">
      ${
        shade
          ? `<rect x="-12" y="-12" width="24" height="24" rx="4" fill="${face}" stroke="${color}" stroke-width="3"/>`
          : disc(15, face) + ring(15, color, 3) + ring(19, color, 1, 0.8)
      }
      ${disc(8, color)}${star(4, 11, 3, 'white')}
    </g></g>`;
}

function chord(shadow: number, player: number, preview: boolean): string {
  const a = point(shadow),
    b = point(player);
  const d = 'M' + xy(a) + 'L' + xy(b);
  if (preview)
    return `<path d="${d}" fill="none" stroke="#cfbaff" stroke-width="2.6" stroke-dasharray="6 5"/>`;
  return `<path d="${d}" stroke="url(#chord)" stroke-width="14" opacity=".13"/>
    <path d="${d}" stroke="url(#chord)" stroke-width="4.5"/>
    <path d="${d}" stroke="#fff" stroke-width="1.25" opacity=".8"/>`;
}

const actors = (path: readonly number[]) => ({
  player: path.at(-1)!,
  shadow: path.at(-4) ?? null,
});
export interface DialFrame {
  state: OrbitState;
  /** Keep a completed shot visible briefly while the next target arms. */
  targetIndex: number;
  preview: Move | null;
  trail: boolean;
}

export function createDial(container: HTMLElement, level: OrbitLevel) {
  container.innerHTML = `
    <svg viewBox="-325 -325 650 650" class="ast-instrument" role="img" aria-label="星盘">
      ${defs}${instrument()}
      <g class="ast-targets"></g>
      <g class="ast-sight"></g>
      <g class="ast-optics"></g>
      ${sun()}
      <g class="ast-figures"></g>
      <g class="ast-prediction"></g>
      <g class="ast-sparks"></g>
    </svg>
    ${repeat(12, (i) => `<button class="ast-stop" data-stop="${i}" style="left:${50 + point(i).x / 6.5}%;top:${50 + point(i).y / 6.5}%"></button>`)}`;
  const get = (name: string) => container.querySelector<SVGElement>('.ast-' + name)!;
  const gradient = container.querySelector('#chord')!;
  const stops = container.querySelectorAll<HTMLButtonElement>('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let last: OrbitState | null = null;

  function paint(player: number, shadow: number | null, index: number, angle?: number) {
    const { ray, goal } = level.targets[index];
    const beam = trace(angle ?? ray, goal, player, shadow);
    if (shadow !== null) {
      const a = point(shadow),
        b = point(player);
      for (const [key, n] of Object.entries({ x1: a.x, y1: a.y, x2: b.x, y2: b.y }))
        gradient.setAttribute(key, String(n));
    }
    get('optics').innerHTML =
      (shadow === null ? '' : chord(shadow, player, false)) +
      rays(beam, false, angle === undefined && !reduced.matches);
    get('figures').innerHTML =
      actor(player, false) + (shadow === null ? '' : actor(shadow, true, shadow === player));
    if (angle === undefined) {
      get('instrument').setAttribute(
        'aria-label',
        `我在 ${player || 12} 点，${shadow === null ? '尚未成弦' : '影在 ' + (shadow || 12) + ' 点'}，目标 ${goal} 点，${beam.hit ? '命中' : beam.bounce ? '已反射' : '直射'}`
      );
    }
  }

  function render(
    { state, targetIndex, preview, trail }: DialFrame,
    animate = false,
    previousTarget?: number
  ) {
    cancelAnimationFrame(frame);
    const { player, shadow } = actors(state.path);
    const { ray, goal } = level.targets[targetIndex];
    const future = state.path.at(-3);
    container.classList.toggle('ast-preview', preview !== null);
    get('targets').innerHTML = level.targets
      .map(({ goal }, i) => target(goal, i, i === targetIndex, i < state.streak))
      .join('');
    if (!state.won) get('sparks').replaceChildren();
    const path = state.path.slice(-4);
    get('sight').innerHTML = trail
      ? path
          .slice(1)
          .map((b, i) => {
            const d = ((b - path[i] + 18) % 12) - 6;
            return `<path d="${arc(path[i] + d / 2, Math.abs(d) / 2, 234 - 7 * i)}" stroke="${lilac}" stroke-width="2" stroke-dasharray="4 6" opacity=".76" fill="none"/>`;
          })
          .join('')
      : '';
    for (const button of stops) {
      const h = Number(button.dataset.stop);
      const move = ((h - player + 18) % 12) - 6;
      const canMove = !state.won && Math.abs(move) <= 2 && move !== 0;
      button.disabled = !canMove;
      button.dataset.delta = String(move);
      button.setAttribute(
        'aria-label',
        `到 ${h || 12} 点，${move > 0 ? '顺' : '逆'}时针 ${Math.abs(move)} 格`
      );
      button.classList.toggle('aimed', move === preview);
    }
    let ghost = '';
    if (preview !== null && !state.won) {
      const next = (player + preview + 12) % 12;
      const beam = trace(ray, goal, next, future ?? null);
      ghost =
        (future === undefined ? '' : chord(future, next, true)) +
        rays(beam, true) +
        `<g transform="${at(point(next))}">${ring(17, blue, 2.8)}${disc(6, blue)}</g>` +
        (beam.bounce ? `<g transform="${at(scale(beam.bounce))}">${star(4, 14, 4, '#fff6d8')}</g>` : '');
    }
    if (future !== undefined && !state.won && (preview !== null || trail)) {
      ghost += `<g transform="${at(point(future, 232))}" opacity=".88">
        <path d="M0 -9 L8 0 0 9 -8 0Z" fill="#37274c" stroke="${lilac}" stroke-width="2.4"/></g>`;
    }
    get('prediction').innerHTML = ghost;
    const before = last && actors(last.path);
    last = state;
    if ((!animate && previousTarget === undefined) || !before || reduced.matches) {
      paint(player, shadow, targetIndex);
      return;
    }
    const start = performance.now();
    const glide = (a: number, b: number, t: number) => a + (((b - a + 18) % 12) - 6) * t;
    const update = (time: number) => {
      const t = Math.min(1, Math.max(0, (time - start) / 295));
      if (t === 1) {
        paint(player, shadow, targetIndex);
        return;
      }
      const u = t * t * (3 - 2 * t);
      const angle = previousTarget === undefined ? ray : glide(level.targets[previousTarget].ray, ray, u);
      paint(
        glide(before.player, player, u),
        shadow === null || before.shadow === null ? shadow : glide(before.shadow, shadow, u),
        targetIndex,
        angle
      );
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
  }

  function flash(index: number) {
    const { goal } = level.targets[index];
    const p = point(goal);
    if (reduced.matches) return;
    const group = get('sparks');
    group.innerHTML =
      `<g transform="${at(p)}">
      ${disc(82, 'url(#glow-mint)')}${ring(29, mint, 2)}${star(8, 42, 6, '#ffffda')}
    </g>` +
      repeat(
        22,
        (i) =>
          `<g transform="${at(p)} rotate(${i * 137.51})"><path stroke="${i % 2 ? mint : gold}" stroke-width="2.5" d="M0 15v${6 + (i % 7)}"/></g>`
      );
    Array.from(group.children).forEach((g, i) => {
      g.animate(
        [
          { opacity: 1, translate: '0 0' },
          {
            opacity: 0,
            translate: i
              ? `${point((i * 137.51) / 30, 40 + i * 3).x}px ${point((i * 137.51) / 30, 40 + i * 3).y}px`
              : '0 0',
          },
        ],
        { duration: i ? 860 : 650, easing: 'ease-out', fill: 'forwards' }
      );
    });
  }
  return { render, flash, destroy: () => cancelAnimationFrame(frame) };
}
