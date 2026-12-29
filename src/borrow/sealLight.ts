import { glow, line, map, oval, spark, type C } from './art';
import { clamp, dist, ease, mix, tau, type Duel } from './engine';
import { nearSeal } from './finale';
import type { Point } from './levels';
import { handoff, windup } from './relay';
import { ember, maw } from './relayLight';
import type { Arena } from './scenery';

const ink = '#130f2b',
  ivory = '#fff8dc';
const tones = ['#64ffdf', '#ffce55', '#ff6757'];
const sigils = [
  // Purple wolf, white fox, stolen flame. The marks remain visible on dark glass.
  'M-7 4Q0-8 7 4Q9 10 0 7Q-9 10-7 4ZM-8-6Q-11-4-8 0Q-4 1-6-4ZM-4-9Q-7-6-3-3Q1-4-2-9ZM4-9Q7-6 3-3Q-1-4 2-9ZM8-6Q11-4 8 0Q4 1 6-4Z',
  'M-10-9L-3-5H3L10-9L7-1L9 2L0 8L-9 2L-7-1ZM-7-2L-2 2V0ZM7-2L2 2V0ZM-2 4L0 6L2 4Z',
  'M0 8Q-9 7-6-3L-3 0Q1-4-1-10Q6-6 4-1L7-3Q9 6 0 8ZM0 6Q4 4 1-1Q-4 4 0 6Z',
];
const shapes = new Map<string, Path2D>();
function shape(c: C, d: string, fill: string, edge = '', width = 1.5) {
  let p = shapes.get(d);
  if (!p) {
    p = new Path2D(d);
    shapes.set(d, p);
  }
  c.fillStyle = fill;
  c.fill(p, 'evenodd');
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke(p);
  }
}

function seal(c: C, index: number, lit: boolean, ready: boolean, t: number) {
  const tone = tones[index];
  const pulse = Math.sin(t * 4 + index);
  if (lit || ready) glow(c, [0, -20], 59 + 4 * pulse, tone + 'b0');
  oval(c, [0, 1], 23, 6, '#100d22e6', tone, 1.5);
  shape(c, 'M-18 0L-8-6V-10H8V-6L18 0L0 4Z', '#42234b', tone);
  shape(c, 'M-14-10L-15-33L0-40L15-33L14-10L0-5Z', ink, tone, 2);
  shape(c, 'M-11-12V-31L0-34L11-31V-12L0-9Z', lit ? tone : '#312343');
  shape(c, 'M-21-35Q-8-32 0-44Q8-32 21-35L15-31H-15Z', ink, tone, 2);
  if (lit) {
    glow(c, [0, -21], 22, '#fff9d9b6');
    spark(c, [0, -45], 6 + pulse * 1.2, ivory);
    for (const side of [-1, 1]) {
      line(c, [19 * side, -34], [19 * side, -22], tone, 1);
      spark(c, [19 * side, -22], 4, ivory);
    }
  }
  c.translate(0, -21);
  shape(c, sigils[index], lit ? ink : tone);
  if (ready) {
    // A chevron points to open sockets. A check marks a closed seal.
    c.translate(0, -31 + 2 * pulse);
    shape(c, 'M-10-7L0-2L10-7L0 4Z', tone, ink, 2);
  } else if (lit) {
    c.translate(0, -24);
    shape(c, 'M-7-4L-2 2L7-7L10-4L-2 8L-10-1Z', ivory, ink, 2);
  }
}

function raidWarning(c: C, a: Arena, from: Point, target: Point, raid: number, t: number) {
  const z = a.z,
    inked = '#e1a1ff';
  c.save();
  line(c, from, target, '#250d45ad', 7 * z);
  c.setLineDash([7 * z, 5 * z]);
  c.lineDashOffset = -t * 24 * z;
  line(c, from, target, inked, 2 * z);
  c.setLineDash([]);
  const angle = Math.atan2(target[1] - from[1], target[0] - from[0]);
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(...mix(from, target, 0.25 + 0.19 * i + 0.05 * Math.sin(t * 5)));
    c.rotate(angle);
    c.scale(z, z);
    shape(c, 'M-8-6L5 0L-8 6L-4 0Z', inked, ink, 1.5);
    c.restore();
  }
  c.translate(...target);
  c.scale(z, z);
  oval(c, [0, 0], 29, 11, '#d959ff36', '#fe80fd', 2);
  // Count down the full crossing, even when the raider covers the lamp.
  c.beginPath();
  c.ellipse(0, 0, 33, 15, 0, -tau / 4, tau * (clamp(raid / 3.65) - 0.25));
  c.lineWidth = 3.3;
  c.strokeStyle = ivory;
  c.stroke();
  c.restore();
}

function hunger(c: C, a: Arena, s: Duel, t: number, reduced: boolean) {
  const boss = maw(a);
  const r = s.relay!;
  const fire = r.pass;
  const closing = fire?.result?.kind === 'devoured' ? clamp((fire.age - fire.result.at) / handoff) : 0;
  const k = fire?.result?.kind === 'devoured' ? 0 : clamp(s.finale!.hunger / 2);
  const z = Math.min(a.z, a.ry / 104);
  c.save();
  if (fire && !fire.result && fire.age >= windup) {
    const pos = ember(a, fire, fire.age, reduced);
    line(c, pos, boss, '#ae102f7c', 8 * z);
    c.setLineDash([5 * z, 6 * z]);
    c.lineDashOffset = -40 * z * t;
    line(c, pos, boss, '#ff7c78', 2 * z);
    c.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const v = (i / 4 + 1.24 * t) % 1;
      spark(c, mix(pos, boss, v), 5 * z, '#ffdf96');
    }
  }
  c.translate(...boss);
  c.scale(z, z * (1 - ease(closing) * 0.9));
  glow(c, [0, 0], 39 + Math.sin(t * 6) * 5, '#ff2737b0');
  oval(c, [0, 0], 19, 14, ink, '#ff543e', 2.5);
  shape(c, 'M-17-4L-10-10L-9 0L-5-10L0-5L5-10L9 0L10-10L17-4L10-12H-10Z', ivory);
  shape(c, 'M-16 7L-9 2L-6 8L-2 4L2 9L7 2L16 7L9 12H-10Z', ivory);
  c.beginPath();
  c.arc(0, 0, 22, -tau / 4, tau * (k - 0.25));
  c.lineWidth = 3;
  c.strokeStyle = ivory;
  c.stroke();
  if (!reduced) {
    for (let j = 0; j < 6; j++) {
      const u = (0.76 * t + j / 6) % 1;
      const angle = t + 2.4 * j;
      spark(c, [Math.cos(angle) * u * 44, Math.sin(angle) * u * 27], 3 * u, '#ff8267');
    }
  }
  c.restore();
}

export function sealLight(c: C, a: Arena, s: Duel, t: number, reduced: boolean) {
  const f = s.finale!,
    r = s.relay!;
  const z = Math.min(a.z, a.ry / 104);
  const active = r.carrying ? nearSeal(s, f) : -1;
  if (reduced) t = 0;
  if (f.raidTarget >= 0 && s.foes[2].hp > 0) {
    raidWarning(c, a, map(a, s.foes[2].from), map(a, f.lights[f.raidTarget].p), f.raid, t);
  }
  for (let i = 0; i < f.lights.length; i++) {
    const light = f.lights[i];
    const pos = map(a, light.p);
    const tone = tones[i];
    const lit = light.out === null;
    const waiting = !lit && r.carrying;
    c.save();
    if (waiting) {
      const ready = active === i;
      // Project the normalized delivery range to the same ellipse as the birds.
      oval(c, pos, 0.34 * a.rx, 0.34 * a.ry, tone + (ready ? '60' : '1b'), tone, z * (ready ? 3.5 : 1.6));
    } else if (lit) {
      glow(c, pos, 0.29 * Math.min(a.rx, a.ry), tone + '68');
    }
    // Offset the glass from the pin so the player's silhouette and carried
    // flame can cross a socket without hiding its mark. The ring stays put.
    const dx = i === 0 ? -Math.min(25 * z, pos[0] - 24 * z) : 53 * z;
    const lamp: Point = [pos[0] + dx, pos[1] + (i === 0 ? 24 * z : 0)];
    line(c, pos, lamp, ink, 6 * z);
    line(c, pos, lamp, tone, 2 * z);
    oval(c, pos, 8 * z, 4 * z, ink, tone, z * 2);
    c.translate(...lamp);
    c.scale(z, z);
    if (!lit && !reduced) {
      const event = s.bursts.find((b) => b.effect === 'break' && dist(b.at, light.p) < 0.01);
      if (event) {
        const k = clamp(event.t / 0.74);
        c.save();
        c.globalAlpha = 1 - ease(k);
        oval(c, [0, 0], 23 + 28 * k, 8 + 9 * k, '', tone, 2);
        for (let j = 0; j < 8; j++) {
          const x = Math.cos(j * 2.4) * (9 + 24 * k);
          const y = -22 - k * (12 + 4 * j);
          oval(c, [x, y], 3 + 3 * k, 5 + 6 * k, '#25182fa6');
          spark(c, [x, y], 4 * (1 - k), tone);
        }
        c.restore();
      }
    }
    seal(c, i, lit, waiting, t);
    c.restore();
  }
  if ((f.attack === 'devour' && f.lights[2].out !== null) || r.pass?.result?.kind === 'devoured')
    hunger(c, a, s, t, reduced);
}
