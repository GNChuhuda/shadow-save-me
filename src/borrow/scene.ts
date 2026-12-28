import {
  avatar,
  circle,
  clamp,
  ease,
  flyTime,
  mix,
  radius,
  shield,
  targets,
  type Duel,
  type Hunter,
} from './engine';
import { paintLight, paintScenery, type Arena } from './scenery';
import { anchor, bird, hunter, sprite } from './props';
import {
  bursts,
  cast,
  glow,
  gold,
  lightZone,
  line,
  map,
  mint,
  oval,
  spark,
  telegraph,
  track,
  type C,
} from './art';
import type { Point } from './levels';

function drawHunter(c: C, a: Arena, s: Duel, h: Hunter, hot: boolean, t: number) {
  const p = map(a, h.p),
    z = a.z;
  const wolf = h.kind === 'wolf',
    tone = wolf ? '#dfb0ff' : '#ff9c82';
  const shielded = shield(h) && !s.light && !s.flight?.light;
  c.save();
  if (h.phase === 'dash') {
    for (let i = 1; i < 7; i++) {
      const tail = mix(p, map(a, h.from), i / 8);
      oval(c, tail, 19 * z, 7 * z, tone + '6b');
    }
  }
  const rim = hot ? mint : shielded ? '#e6d4ff' : tone;
  if (hot || h.phase === 'aim') glow(c, p, radius * a.rx, hot ? '#66ffd586' : tone + '70');
  if (!hot) c.setLineDash([4 * z, 5 * z]);
  oval(c, p, radius * a.rx, radius * a.ry, rim + (hot ? '42' : '20'), rim, hot ? 3 * z : 1.65 * z);
  c.setLineDash([]);
  c.translate(...p);
  const face =
    (h.phase === 'dash' || h.phase === 'aim' ? h.lock[0] : (wolf ? circle(s.angle) : avatar(s))[0]) < h.p[0]
      ? -1
      : 1;
  c.scale(z * face, z);
  hunter(c, h.kind, t, h.phase, shielded);
  if (hot) {
    const y = -50 - 3 * Math.sin(t * 7);
    line(c, [-6, y], [0, y + 6], '#153245', 6);
    line(c, [0, y + 6], [6, y], '#153245', 6);
    line(c, [-6, y], [0, y + 6], mint, 3);
    line(c, [0, y + 6], [6, y], mint, 3);
  }
  c.restore();
}
function swallow(c: C, a: Arena, s: Duel, t: number, trail: boolean) {
  const z = a.z,
    p = track(a, s.angle);
  // Raise the bird off the play plane. Keep its shadow on the combat ring.
  const air: Point = [
    p[0] + 7 * z * Math.sin(s.angle),
    p[1] - Math.min(49 * z, a.h * 0.127) + Math.sin(t * 4) * z * 2,
  ];
  const far = s.angle + s.dir * s.level.speed;
  c.save();
  if (trail) {
    c.beginPath();
    c.ellipse(a.x, a.y, a.rx, a.ry, 0, s.angle, far, s.dir < 0);
    c.strokeStyle = '#ffe49aaf';
    c.lineWidth = 3 * z;
    c.setLineDash([4 * z, 6 * z]);
    c.stroke();
    c.setLineDash([]);
    oval(c, track(a, far), 6 * z, 4 * z, '#ffebb5', '#3d3057', 2 * z);
  }
  for (let i = 0; i < 2; i++) {
    const n = s.angle + s.dir * (0.28 + i * 0.135);
    c.save();
    c.translate(...track(a, n));
    c.rotate(Math.atan2(s.dir * a.ry * Math.cos(n), -s.dir * a.rx * Math.sin(n)));
    c.scale(z, z);
    for (const k of [-1, 1]) {
      line(c, [-4, 5 * k], [1, 0], '#392742', 4.5);
      line(c, [-4, 5 * k], [1, 0], gold, 2.45);
    }
    c.restore();
  }
  c.setLineDash([2 * z, 4 * z]);
  line(c, air, p, '#ffebbcaa', 1.8 * z);
  c.setLineDash([]);
  oval(c, p, 23 * z, 9 * z, '#18162e', s.light ? mint : gold, 2.1 * z);
  c.translate(...air);
  c.scale(z * (Math.sin(s.angle) * s.dir > 0 ? -1 : 1), z);
  bird(c, t);
  c.restore();
}

function thread(c: C, a: Arena, s: Duel, t: number, hot: boolean) {
  const p = map(a, avatar(s)),
    end = track(a, s.angle),
    z = a.z;
  const light = hot ? mint : s.light ? '#9bdfff' : gold;
  glow(c, p, 35 * z, light + '79');
  oval(c, p, 22 * z, 10 * z, '#261834', light, 2 * z);
  line(c, p, end, '#231834be', 7 * z);
  if (hot || s.light) line(c, p, end, light + '58', 12 * z);
  line(c, p, end, light, (hot ? 4.6 : 2.8) * z);
  for (let j = 0; j < 5; j++) {
    const star = mix(p, end, (t * 0.62 + j * 0.2) % 1);
    glow(c, star, 8 * z, light + 'b8');
    spark(c, star, 5 * z, '#fff8ce');
  }
  c.save();
  c.translate(p[0] - 23 * z, p[1] - 2 * z);
  c.scale(z, z);
  c.rotate(0.25);
  anchor(c, t);
  if (s.light) {
    const pos: Point = [-1, -35 + Math.cos(t * 4) * 2];
    glow(c, pos, 22, '#67ffdfcc');
    oval(c, pos, 8, 9, '#182449', '#8affe7', 1.5);
    spark(c, pos, 7, mint);
    spark(c, pos, 4, '#eeffe5');
  }
  c.restore();
}

function rebound(c: C, a: Arena, s: Duel, t: number, reduced: boolean) {
  const f = s.flight,
    z = a.z;
  let p = map(a, avatar(s)),
    lift = 0;
  if (f) {
    const u = clamp(f.t / flyTime),
      start = map(a, f.from),
      end = map(a, f.to);
    p = mix(start, end, ease(u));
    lift = Math.sin(u * Math.PI);
    const fire = f.targets.length ? mint : gold;
    line(c, p, end, fire + '99', z * 2);
    if (!reduced) {
      const from = mix(start, p, Math.max(0, u - 0.54));
      line(c, from, p, fire + '57', z * 19);
      line(c, from, p, fire, z * 7);
      line(c, from, p, '#fffee0', z * 2.5);
      for (let i = 1; i <= 3; i++) {
        const pos = mix(start, end, ease(clamp(u - 0.09 * i)));
        c.save();
        c.globalAlpha = 0.36 - i * 0.08;
        c.translate(...pos);
        c.scale(z, z);
        sprite(c, t, lift);
        c.restore();
      }
      glow(c, p, 49 * z, fire + 'cc');
    }
  }
  c.save();
  if (s.invincible > 0) {
    oval(c, p, z * 23, z * 11, '#f682844f', '#ffbb94', 2 * z);
    if (!reduced) c.globalAlpha = 0.72 + 0.28 * Math.cos(14 * s.invincible);
  }
  c.translate(p[0], p[1] - lift * 3 * z);
  c.scale(z, z);
  sprite(c, t, lift);
  c.restore();
}

export function createCanvas(canvas: HTMLCanvasElement, level: 21 | 22) {
  const c = canvas.getContext('2d', { alpha: false })!;
  const back = document.createElement('canvas'),
    b = back.getContext('2d', { alpha: false })!;
  let a: Arena;
  function resize() {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    if (!w || !h) return;
    const d = Math.min(2.6, window.devicePixelRatio || 1, 2130 / Math.max(w, h));
    a = {
      w,
      h,
      x: w * 0.5,
      y: h * 0.59,
      rx: w * 0.402,
      ry: h * 0.306,
      z: Math.max(0.72, Math.min(1.42, w / 655)),
      level,
    };
    canvas.width = back.width = Math.round(w * d);
    canvas.height = back.height = Math.round(h * d);
    for (const ctx of [c, b]) {
      ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
      ctx.lineJoin = ctx.lineCap = 'round';
    }
    paintScenery(b, a);
  }
  resize();
  return {
    resize,
    draw(s: Duel, t: number, trail: boolean, reduced: boolean) {
      if (!a) return;
      if (reduced) t = 0;
      const ready = targets(s);
      c.drawImage(back, 0, 0, a.w, a.h);
      paintLight(c, a, t);
      lightZone(c, a, s, t);
      for (const h of s.foes) if (h.hp) cast(c, a, s, map(a, h.p), 46, t);
      if (!s.flight) cast(c, a, s, map(a, avatar(s)), 30, t);
      for (const h of s.foes) telegraph(c, a, h, t);
      swallow(c, a, s, t, trail);
      if (s.pin !== null) thread(c, a, s, t, ready.length > 0);
      for (const h of s.foes.filter((h) => h.hp > 0).sort((l, r) => l.p[1] - r.p[1]))
        drawHunter(c, a, s, h, ready.includes(h), t);
      rebound(c, a, s, t, reduced);
      bursts(c, a, s, reduced);
    },
  };
}
