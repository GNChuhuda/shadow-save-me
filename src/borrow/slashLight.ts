import { line, spark, type C } from './art';
import { clamp, ease } from './engine';
import type { Blade } from './finale';
import type { Arena } from './scenery';

const red = { ink: '#250819', edge: '#ff354b', light: '#ffb27b', core: '#fff6d7' };
const violet = { ink: '#0d0622', edge: '#ae56ff', light: '#e5acff', core: '#fcf1ff' };
type Palette = typeof red;

// Local x runs along the actual cut. The three seals burn down near its
// origin so crossing blades leave the middle of the arena readable.
function warning(c: C, length: number, left: number, color: Palette, t: number, reduced: boolean) {
  const hot = 1 - clamp(left);
  const pulse = reduced ? 0 : hot * (1 + Math.cos(t * 10)) * 0.5;
  const alpha = c.globalAlpha;
  const end = [length, 0] as const;
  line(c, [0, 0], end, color.ink + 'e0', 5 + hot);
  line(c, [0, 0], end, color.edge, 2.8 + pulse);
  c.globalAlpha = alpha * (0.36 + hot * 0.5);
  line(c, [0, 0], end, color.edge + '60', 10 + 4 * pulse);
  c.globalAlpha = alpha;
  // The leading glint reaches the far end at the exact instant of impact.
  const tip = length * clamp(1 - left / 3);
  line(c, [0, 0], [tip, 0], color.core, 1.4);
  if (!reduced) spark(c, [tip, 0], 4 + 2 * pulse, color.core);

  const spacing = Math.min(16, length / 5);
  const origin = Math.max(spacing * 2, length * 0.25);
  for (let i = 0; i < 3; i++) {
    const life = clamp(left - (2 - i));
    if (!life) continue;
    const x = origin + (i - 1) * spacing;
    const r = Math.min(10, spacing * 0.85);
    c.globalAlpha = alpha * clamp(life * 5);
    spark(c, [x, 0], r + 2, color.ink);
    spark(c, [x, 0], r, color.light);
    spark(c, [x, 0], r * 0.8, color.ink);
    spark(c, [x, 0], r * 0.64 * (reduced ? 1 : Math.sqrt(life)), color.core);
  }
}

function strike(c: C, length: number, k: number, color: Palette, reduced: boolean) {
  const fade = 1 - ease(k);
  const flash = reduced ? 0 : (1 - clamp(k * 2.4)) ** 2;
  const w = Math.min(7, length * 0.075) * (0.55 + fade * 0.45 + flash * 0.85);
  c.globalAlpha *= fade;
  const alpha = c.globalAlpha;
  // Narrow double bevel with a dark centre, even over a bright sky.
  line(c, [0, 0], [length, 0], color.edge + '52', 3 * w);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(length * 0.3, -w * 2, length, 0);
  c.quadraticCurveTo(length * 0.72, w * 2, 0, 0);
  c.fillStyle = color.ink;
  c.fill();
  c.strokeStyle = color.edge;
  c.lineWidth = 2.3;
  c.stroke();
  c.strokeStyle = color.light;
  c.lineWidth = 1;
  c.stroke();
  if (reduced) return;
  if (flash > 0) {
    c.globalAlpha = alpha * flash;
    line(c, [0, 0], [length, 0], color.core, 3);
  }

  // Static fracture sites keep their shape between frames. Batch the shards
  // into a single path and cap their count for multiple simultaneous cuts.
  const count = Math.min(11, Math.ceil(length / 31));
  const spread = 1 - (1 - k) ** 3;
  c.globalAlpha = alpha;
  c.beginPath();
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.25 + ((i * 7) % 13) * 0.04) * length) / count;
    const y = (i % 2 ? 1 : -1) * (9 + (i * 13) % 23) * (0.6 + spread * 0.4);
    const dx = (i % 3 ? 1 : -1) * (6 + (i * 7) % 17);
    c.moveTo(x, 0);
    c.lineTo(x + dx * 0.64, y * 0.34);
    c.lineTo(x + dx * 0.36, y * 0.48);
    c.lineTo(x + dx, y);
  }
  c.strokeStyle = color.ink;
  c.lineWidth = 3;
  c.stroke();
  c.strokeStyle = color.edge;
  c.lineWidth = 1.2;
  c.stroke();
  c.beginPath();
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.35) * length) / count + spread * ((i * 13) % 19);
    const side = i % 2 ? -1 : 1;
    const y = side * spread * (21 + (i * 17) % 32);
    const size = (4 + (i * 5) % 8) * fade;
    c.moveTo(x, y);
    c.lineTo(x + size, y + side * size * 1.35);
    c.lineTo(x + size * 0.7, y + side * size * 0.35);
    c.closePath();
  }
  c.fillStyle = color.ink;
  c.fill();
  c.strokeStyle = color.light;
  c.lineWidth = 1.25;
  c.stroke();
}

export function slashLight(c: C, a: Arena, blades: Blade[], t: number, reduced: boolean) {
  for (const blade of blades) {
    const { a: from, b: to, left } = blade;
    if (left <= -0.48) continue;
    const dx = (to[0] - from[0]) * a.rx;
    const dy = (to[1] - from[1]) * a.ry;
    const length = Math.hypot(dx, dy) / a.z;
    if (length < 1) continue;
    const color = blade.black ? violet : red;
    c.save();
    // Render the player's danger radius on the arena plane. The projected
    // end caps must be elliptical, especially in landscape on a phone.
    if (left > 0 && left < 1) {
      c.save();
      c.translate(a.x, a.y);
      c.scale(a.rx, a.ry);
      c.lineCap = 'round';
      c.globalAlpha *= 0.16 * ease(1 - left);
      line(c, from, to, color.edge, 2 * 0.145);
      c.restore();
    }
    c.translate(a.x + from[0] * a.rx, a.y + from[1] * a.ry);
    c.rotate(Math.atan2(dy, dx));
    c.scale(a.z, a.z);
    if (left > 0) warning(c, length, left, color, t, reduced);
    else strike(c, length, -left / 0.48, color, reduced);
    c.restore();
  }
}
