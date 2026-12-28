import { at, here, mix, neighbor, spring, type State } from './engine';
import type { BorrowLevel, Point } from './levels';
import { paintLight, paintScenery } from './scenery';
import { bird, ferry } from './props';
import { anchor, colors, cream, halo, jewel, line, oval, sprite, star, traveler } from './art';

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.max(0, Math.min(1, t));
type C = CanvasRenderingContext2D;

function shadow(c: C, p: Point, level: BorrowLevel, i: number, ready: boolean, t: number, depth: number) {
  const [w, h] = level.radius;
  const color = colors[i];
  c.save();
  c.translate(...p);
  c.scale(1, depth);
  oval(c, 1, 6, w + 3, h, '#2821455c');
  const lake = level.number === 21;
  if (lake) {
    // The hull and the roof both catch the rippling sunset.
    for (let j = 0; j < 3; j++) {
      const dx = Math.cos(t * 3 + i + j * 2) * 12;
      line(c, [-58 + dx, h + 6 + j * 5], [20 + dx * 2, h + 6 + j * 5], '#fff2bd9e', 2);
    }
  }
  if (ready) {
    halo(c, [0, 0], 90, '#ffefa9a6');
    c.setLineDash([10, 7]);
    c.lineDashOffset = -t * 22;
    oval(c, 0, 0, w + 10, h + 10, '', cream, 4);
    c.setLineDash([]);
  }
  oval(c, 0, 0, w, h, '#302954', '#201931', 5);
  oval(c, 0, 0, w - 1, h - 1, '', color, 3);
  // Keep silhouettes clipped to the exact playable contact area.
  c.save();
  c.beginPath();
  c.ellipse(0, 0, w - 3, h - 3, 0, 0, Math.PI * 2);
  c.clip();
  if (lake) {
    const bob = 2 * Math.cos(t * 3 + i);
    c.translate(0, bob);
    c.fillStyle = '#16132e';
    c.fill(new Path2D('M-78 1Q-37 6-34-4L-33-12L-44-12L-28-21H32L48-12H33V0L77-5L49 18H-59Z'));
    for (let j = 0; j < 4; j++)
      line(c, [-62 + j * 16, 17 + j * 4], [27 + j * 10, 17 + j * 4], j % 2 ? '#5b497f' : '#19152d', 1.7);
  } else {
    const f = Math.cos((t + i * 0.94) * 6.8);
    c.fillStyle = '#16132e';
    c.fill(
      new Path2D(
        `M-60 -17L-29-7L-41 ${-29 + f * 7}L9-11L24-15L32-10L59-7L25-3L13 6L-24 ${31 - f * 7}L-11 8L-60 17L-38 0Z`
      )
    );
  }
  c.restore();
  // One, two or three marks also identify the carriers without hue.
  for (let j = 0; j <= i; j++) jewel(c, (j - i / 2) * 14, 0, 5, color);
  c.restore();
}

function wake(c: C, p: Point, v: number, t: number) {
  c.save();
  c.translate(...p);
  c.scale(v, 1);
  oval(c, 0, 10, 75, 9, '#752c555f');
  for (let j = 0; j < 8; j++) {
    const dx = Math.sin(t * 3 + j * 8) * 8;
    line(
      c,
      [-91 + j * 9 + dx, 13 + j * 3],
      [-51 + 6 * j + dx, 13 + j * 3],
      j % 2 ? '#ffe4a9cc' : '#713d6957',
      2.7
    );
  }
  line(c, [-29, 16], [46, 16], '#fff9c3', 2.7);
  line(c, [4, 22], [54, 22], '#ffdc99', 2);
  c.restore();
}

function ray(c: C, a: Point, b: Point, t: number, bright: boolean) {
  const [x, y] = mix(a, b, 0.49);
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  line(c, a, b, '#342243ba', 8);
  line(c, a, b, bright ? '#acffdf' : '#ffe494', 4);
  for (let i = 0; i < 3; i++) {
    const p = mix(a, b, (t * 0.65 + i / 3) % 1);
    jewel(c, ...p, 6);
  }
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  line(c, [-5, -8], [5, 0], cream, 4);
  line(c, [-5, 8], [5, 0], cream, 4);
  c.restore();
}

export function createCanvas(canvas: HTMLCanvasElement, level: BorrowLevel) {
  const c = canvas.getContext('2d', { alpha: false })!;
  const back = document.createElement('canvas');
  const night = level.number === 22;
  const elevation = night ? [104, 145, 168] : [108, 142];
  let height = 600;
  const map = ([x, y]: Point): Point => [x, (y * height) / 600];
  const scale = () => Math.min(1.34, Math.max(0.92, height / 680));
  function resize() {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    if (!w || !h) return;
    const ratio = Math.min(2.6, window.devicePixelRatio || 1, 2048 / Math.max(w, h));
    height = (1000 * h) / w;
    canvas.width = back.width = Math.round(w * ratio);
    canvas.height = back.height = Math.round(h * ratio);
    const b = back.getContext('2d', { alpha: false })!;
    for (const ctx of [c, b]) {
      ctx.setTransform(back.width / 1000, 0, 0, back.height / height, 0, 0);
      ctx.lineJoin = ctx.lineCap = 'round';
    }
    paintScenery(b, level.number, height);
  }
  resize();
  return {
    resize,
    draw(s: State, prev: State, u: number, t: number, trail: boolean) {
      const k = ease(u),
        moving = u < 1;
      const target = neighbor(level, s),
        trace = s.pin ? spring(level, s) : null;
      const rebound =
        prev.pin && !s.pin && moving && prev.turns === s.turns && neighbor(level, prev) !== s.host;
      const intercept = rebound && prev.host !== s.host;
      const home = map(level.goal);
      const pos = (i: number, state: State) => at(level, i, state.turns);
      const origin = (i: number, state: State) => (state.host === i ? here(level, state) : pos(i, state));
      const projected = level.paths.map((_, i) => map(mix(pos(i, prev), pos(i, s), k)));
      const shades = level.paths.map((_, i) => map(mix(origin(i, prev), origin(i, s), k)));
      const objects = projected.map(([x, y], i): Point => [
        x + (night ? (i === 2 ? -41 : 24) : i === 0 ? -21 : 16),
        y - (elevation[i] * height) / 600,
      ]);
      c.drawImage(back, 0, 0, 1000, height);
      paintLight(c, level.number, height, t);
      const depth = height / 600;
      traveler(c, home, night, t, s.won && !moving, depth);
      if (trail && !moving && !s.won) {
        level.paths.forEach((_, i) => {
          let p = projected[i];
          for (let j = 1; j <= 3; j++) {
            const next = map(at(level, i, s.turns + j));
            c.save();
            c.globalAlpha = 0.84 - j * 0.13;
            c.setLineDash([4, 9]);
            line(c, p, next, '#271c48', 5);
            line(c, p, next, colors[i], 3);
            c.setLineDash([]);
            oval(c, ...next, 7 - j, 7 - j, colors[i], '#291f41', 2);
            c.restore();
            p = next;
          }
        });
      }
      for (const [i, p] of objects.entries()) {
        c.save();
        c.setLineDash([3, 9]);
        c.lineDashOffset = -t * 10;
        line(c, p, projected[i], night ? '#393063ae' : '#6f3448bd', 3.2);
        c.restore();
      }
      // Sort the physical props by depth. The interactive ink remains above
      // the moving props so short screens cannot hide a point of contact.
      for (const i of Array.from(objects.keys()).sort((a, b) => objects[a][1] - objects[b][1])) {
        const p = objects[i];
        const turn = Math.max(1, s.turns);
        const facing = Math.sign(at(level, i, turn)[0] - at(level, i, turn - 1)[0]) || 1;
        const tick = t ? t + i * 0.94 : 0;
        c.save();
        c.translate(p[0], p[1] + Math.sin(tick * 2) * (night ? 5 : 2));
        const size = night ? 0.92 + 0.09 * scale() : 0.73 + (0.28 * projected[i][1]) / depth / 500;
        c.scale(size, size);
        if (night) bird(c, colors[i], tick, facing);
        else {
          wake(c, [0, 0], facing, tick);
          ferry(c, colors[i], tick, facing);
        }
        c.restore();
      }
      if (trace && s.pin) {
        const end = projected[s.host];
        oval(c, ...end, level.radius[0], level.radius[1] * depth, '#2b164440', cream, 2.4);
        if (!moving && trace.host !== s.host) {
          c.save();
          c.setLineDash([5, 8]);
          line(c, map(trace.end), end, '#fff9ceac', 3);
          c.restore();
          ray(c, map(s.pin), map(trace.end), t, true);
        } else if (Math.hypot(end[0] - s.pin[0], end[1] - s.pin[1] * depth) > 25) {
          ray(c, map(s.pin), end, t, false);
        }
      }
      for (const i of shades.keys()) {
        const ready = !moving && !s.won && (i === target || (trace?.host === i && i !== s.host));
        shadow(c, shades[i], level, i, ready, t, depth);
      }
      if (!s.star) star(c, map(level.star), t, !!trace?.star);
      else if (!prev.star && moving) {
        const p = map(level.star);
        for (let j = 0; j < 12; j++) {
          const r = 12 + u * 68;
          jewel(c, p[0] + r * Math.sin(j * 2.4), p[1] + r * Math.cos(j * 2.4), 8 * (1 - u));
        }
      }
      if (s.pin) {
        const [x, y] = shades[s.host];
        anchor(c, [x - level.radius[0] * 0.65, y + 5], t);
      }
      let player = mix(map(here(level, prev)), map(here(level, s)), k);
      if (intercept) {
        const contact = map(spring(level, prev).end);
        player =
          u < 0.7
            ? mix(map(here(level, prev)), contact, ease(u / 0.7))
            : mix(contact, map(here(level, s)), ease((u - 0.7) / 0.3));
      }
      if (s.won)
        player = mix(
          player,
          [home[0] + 6, home[1] - 33 - Math.max(0, 32 * (depth - 1))],
          ease(clamp((u - 0.68) / 0.32))
        );
      if (rebound) {
        const a = map(here(level, prev));
        for (let i = 0; i < 6; i++) {
          const f = clamp(1 - 0.08 * i);
          jewel(c, ...mix(a, player, f), 8 - i);
        }
      }
      const air = moving && s.host !== prev.host ? Math.sin(u * Math.PI) : 0;
      sprite(c, [player[0], player[1] - 3 - air * 18], t, air, scale());
      if (s.won || (s.star && !prev.star && moving) || (prev.host !== s.host && moving)) {
        const center = s.won ? home : player;
        const burst = clamp(s.won ? (u - 0.72) / 0.28 : u);
        for (let i = 0; i < 16; i++) {
          const a = i * 2.4,
            r = 10 + burst * (60 + (i % 5) * 9);
          jewel(
            c,
            center[0] + r * Math.cos(a),
            center[1] - 32 + r * Math.sin(a),
            5 * (1 - burst) + (s.won ? 2.5 : 0)
          );
        }
      }
    },
  };
}
