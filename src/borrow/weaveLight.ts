import { glow, gold, mint, line, map, oval, spark, type C } from './art';
import { circle, clamp, ease, mix, dist, type Duel, type Hunter } from './engine';
import {
  chargeDelay,
  crossing,
  gap,
  gapTarget,
  gapSide,
  netCenter,
  netRadius,
  wallTime,
  type Weave,
  type Wall,
} from './weave';
import { hunter } from './props';
import { whiteFox } from './shrine';
import type { Point } from './levels';
import type { Arena } from './scenery';
import { sidestepLight } from './sidestepLight';

const jade = '#83ffef',
  lilac = '#dcb1ff',
  coral = '#ff957f';
const lift = ([x, y]: Point, h: number): Point => [x, y - h];
const ink = '#131636';

// A moving ribbon with two open gaps at its ends. The bright lower seam
// follows the collision segment even on the flattest landscape arena.
export function curtain(c: C, a: Arena, wall: Pick<Wall, 'a'|'b'|'left'|'ripple'>, t: number, reduced: boolean) {
  const { z } = a;
  const lo = map(a, wall.a),
    hi = map(a, wall.b);
  const left = mix(lo, hi, gap),
    right = mix(lo, hi, 1 - gap);
  const build = reduced ? 1 : ease(clamp((wallTime - wall.left + 0.1) / 0.38));
  const fragile = clamp(1.1 - wall.left);
  const h = Math.min(32 * z, a.ry * 0.27) * build;
  // Show the translucent fabric even when the projected posts line up.
  const lean = (0.53 * (right[1] - left[1])) / Math.max(1, dist(left, right));
  const crest = (p: Point, height: number): Point => [p[0] + lean * height, p[1] - height];
  const offset = (f: number) => h * (0.76 + 0.25 * Math.cos(f * 6.28) + 0.075 * Math.sin(f * 18 - t * 4));
  c.save();
  c.setLineDash([2 * z, 5 * z]);
  line(c, lo, left, jade + '92', 1.7 * z);
  line(c, hi, right, jade + '92', 1.7 * z);
  c.setLineDash([]);
  line(c, left, right, '#153252a3', 12 * z);
  line(c, left, right, '#29e6dfa3', 7 * z);
  line(c, left, right, '#dffffc', 2 * z);
  const parts = 28;
  for (let i = 0; i < parts; i++) {
    const f = i / parts,
      g = (i + 1) / parts;
    const p = mix(left, right, f),
      q = mix(left, right, g);
    const u = crest(p, offset(f)),
      v = crest(q, offset(g));
    const pulse = 0.5 + 0.5 * Math.sin(f * 19 - t * 3.6);
    c.globalAlpha = 1 - 0.35 * fragile;
    c.beginPath();
    c.moveTo(...p);
    c.lineTo(...u);
    c.lineTo(...v);
    c.lineTo(...q);
    c.closePath();
    c.fillStyle = 'rgba(32,209,204,' + (0.21 + 0.16 * pulse) + ')';
    c.fill();
    line(c, u, v, jade + 'c9', 1.45 * z);
    line(c, p, u, '#bffef340', z);
    if (i % 4 === 1) {
      const seed = mix(p, u, (i * 0.34 + t * 0.9) % 1);
      glow(c, seed, 15 * z, '#50efec80');
      spark(c, seed, (2 + 2 * pulse) * z, '#ffffff');
    }
    if (fragile && i % 6 === 3) {
      const mid = mix(q, u, 0.52 * fragile);
      line(c, p, mid, ink, 2 * z);
      line(c, mid, mix(p, u, fragile), '#ffdfac', 2 * z);
    }
  }
  c.globalAlpha = 1;
  for (const p of [left, right]) {
    const top = crest(p, h);
    glow(c, top, 20 * z, '#24edecc7');
    oval(c, p, 9 * z, 4 * z, ink, jade, 2 * z);
    line(c, p, top, ink, 5 * z);
    line(c, p, top, jade, 2 * z);
    spark(c, top, 12 * z, ink);
    spark(c, top, 9 * z, fragile ? '#ffcd91' : jade);
    spark(c, top, 4 * z, '#fff');
  }
  if (wall.ripple && !reduced) {
    const k = wall.ripple.age / 0.66;
    c.globalAlpha = 1 - k;
    const at = map(a, wall.ripple.at);
    glow(c, at, 55 * z, jade + 'cc');
    oval(c, at, (8 + 62 * k) * z, (5 + 33 * k) * z, '', jade, 3 * z);
  }
  c.restore();
}

function route(c: C, a: Arena, p: Point, q: Point, t: number, tone: string, faint = false) {
  const z = a.z,
    u = map(a, p),
    v = map(a, q);
  if (dist(u, v) < 4 * z) return;
  c.save();
  c.globalAlpha = faint ? 0.6 : 1;
  line(c, u, v, ink + '93', 5 * z);
  c.setLineDash([6 * z, 6 * z]);
  c.lineDashOffset = -20 * t;
  line(c, u, v, tone, 2.3 * z);
  c.setLineDash([]);
  const len = dist(u, v);
  for (let i = 0; i < Math.floor(len / (52 * z)); i++) {
    const pos = mix(u, v, (i + 0.5 + 0.26 * Math.sin(4 * t)) / Math.floor(len / (52 * z)));
    c.save();
    c.translate(...pos);
    c.rotate(Math.atan2(v[1] - u[1], v[0] - u[0]));
    c.scale(z, z);
    for (const d of [-1, 1]) {
      line(c, [-4, 5 * d], [2, 0], ink, 5);
      line(c, [-4, 5 * d], [2, 0], tone, 2.3);
    }
    c.restore();
  }
  c.restore();
}

function approach(c: C, a: Arena, s: Duel, w: Weave, h: Hunter, t: number, trail: boolean) {
  const jump = w.dodges.get(h);
  if (jump && jump.age < jump.duration) return;
  const wolf = h.kind === 'wolf',
    z = a.z;
  const feint = !wolf && w.feint;
  const tone = wolf ? lilac : feint ? '#f59cff' : coral;
  const wall = w.wall,
    preview =
      wall ??
      (s.pin !== null && w.selected === 'white' && (trail || (w.defend && !s.foes[1].hp))
        ? { a: circle(s.pin), b: circle(s.angle) }
        : null);
  const cut = preview && wolf && !wall?.touched.has(h) ? crossing(preview, h.p, h.lock) : null;
  const end = wall && h.phase === 'stun' ? gapTarget(wall, h.last) : null;
  const target = feint || end || cut?.p || h.lock;
  route(c, a, h.p, target, t, tone);
  if (feint && trail) route(c, a, feint, h.lock, t, coral, true);
  if (cut && preview && trail && !w.defend) {
    route(c, a, cut.p, gapTarget(preview, gapSide(s, w, preview, cut.t)), t, tone, true);
  }
  if (end && trail) route(c, a, end, h.lock, t, tone, true);
  const stop = map(a, target);
  if (cut) {
    glow(c, stop, 20 * z, jade + '9e');
    oval(c, stop, z * 9, z * 6, ink, wall ? jade : '#effdff', 2 * z);
    spark(c, stop, z * 6, jade);
  } else if (!w.defend || feint) {
    glow(c, stop, 20 * z, tone + '70');
    oval(c, stop, 13 * z, 7 * z, '#321c48b0', tone, 2 * z);
    oval(c, stop, 6 * z, 3 * z, ink, tone, 1.4 * z);
  }
  const pos = map(a, h.p);
  if (h.phase === 'aim') {
    const r = 21 * z,
      p = lift(pos, 47 * z);
    // Broken circular fuse over the attacker, without obscuring its face.
    const ratio = clamp(h.timer / (wolf && w.defend ? chargeDelay[w.wave - 1] : 1.36));
    c.beginPath();
    c.arc(...p, r * 0.51, -Math.PI / 2, (ratio * 2 - 0.5) * Math.PI);
    c.strokeStyle = ink;
    c.lineWidth = 5 * z;
    c.stroke();
    c.strokeStyle = tone;
    c.lineWidth = 2.6 * z;
    c.stroke();
    spark(c, p, 6 * z, tone);
  } else if (h.phase === 'dash') {
    for (let i = 0; i < 4; i++) {
      const tail = mix(pos, map(a, h.from), (i + 1) * 0.032);
      const y = ((i % 3) * 6 + 7) * z;
      line(c, lift(pos, y), lift(tail, y), tone + '78', 3 * z);
    }
  }
}

export function weaveField(
  c: C,
  a: Arena,
  s: Duel,
  w: Weave,
  t: number,
  trail: boolean,
  reduced: boolean
) {
  c.save();
  for (const h of s.foes) if (h.hp) approach(c, a, s, w, h, t, trail);
  if (w.wall) curtain(c, a, w.wall, t, reduced);
  const old = w.after;
  if (old && !reduced) {
    const k = old.age / 0.44;
    c.globalAlpha = 1 - k;
    for (let i = 0; i < 27; i++) {
      const p = mix(old.a, old.b, gap + ((1 - gap * 2) * i) / 26);
      const pos = map(a, w.net ? mix(p, w.net.p, ease(k)) : p);
      spark(c, lift(pos, a.z * (5 + 20 * k) * (1 + Math.sin(i * 5.9))), a.z * 5, jade);
    }
  }
  c.restore();
}

// Draw and test the same L1 ball. The short-lived net can catch a second
// runner after the initial snap, even as the player starts the next wall.
export function diamond(c: C, a: Arena, p: Point, k: number, active: boolean, hot: boolean, t: number) {
  const z = a.z;
  const pos = map(a, p);
  const x = netRadius * a.rx * k,
    y = netRadius * a.ry * k;
  const tone = active ? gold : hot ? mint : '#ffdf87';
  const edges: Point[] = [
    [0, -y],
    [x, 0],
    [0, y],
    [-x, 0],
  ];
  c.save();
  c.translate(...pos);
  glow(c, [0, 0], Math.max(x, y), tone + (active ? '92' : hot ? '63' : '37'));
  c.beginPath();
  for (const point of edges) c.lineTo(...point);
  c.closePath();
  c.fillStyle = tone + (active ? '43' : '13');
  c.fill();
  c.lineWidth = z * 4.6;
  c.strokeStyle = ink + 'b8';
  c.stroke();
  if (!active && !hot) {
    c.setLineDash([5 * z, 4 * z]);
    c.lineDashOffset = -t * 12;
  }
  c.lineWidth = z * (active ? 3.2 : 2.1);
  c.strokeStyle = tone;
  c.stroke();
  c.setLineDash([]);
  if (active) {
    for (let j = 1; j < 6; j++) {
      for (let i = 0; i < 2; i++) {
        const u = mix(edges[i], edges[i + 1], j / 6);
        const v = mix(edges[(i + 3) % 4], edges[i + 2], j / 6);
        line(c, u, v, '#93452e8f', 3 * z);
        line(c, u, v, '#ffed98', 1.5 * z);
        spark(c, mix(u, v, (j * 0.23 + t) % 1), 3 * z, '#fff');
      }
    }
  }
  for (const v of edges) {
    glow(c, v, 12 * z, tone + 'aa');
    spark(c, v, 7 * z, tone);
    spark(c, v, 3 * z, '#fff');
  }
  if (!active) {
    oval(c, [0, 0], 6 * z, 6 * z, ink, tone, 1.7 * z);
    spark(c, [0, 0], 4 * z, tone);
  }
  c.restore();
}

export function weaveNet(c: C, a: Arena, s: Duel, w: Weave, t: number, hot: boolean, reduced: boolean) {
  const z = a.z;
  sidestepLight(c, a, s, w, t, reduced);
  if (!reduced)
    for (const g of w.ghosts) {
      const k = clamp(g.age / 0.65);
      c.save();
      const p = map(a, g.snared && w.net ? mix(g.p, w.net.p, ease(k)) : g.p);
      c.globalAlpha = 1 - ease(k);
      c.translate(p[0] - (g.snared ? 0 : k * 24 * z), p[1] - Math.sin(k * Math.PI) * 13 * z);
      c.scale(z * (1 - 0.46 * k), z * (1 - 0.46 * k));
      if (g.kind === 'wolf') hunter(c, 'wolf', t, 'stun', false);
      else whiteFox(c, t, 'stun', false);
      c.restore();
    }
  const center = netCenter(s, w);
  if (center) diamond(c, a, center, 1, false, hot, t);
  if (w.net) {
    const k = clamp(w.net.age / 0.21);
    c.save();
    c.globalAlpha = clamp(w.net.left / 0.23);
    diamond(
      c,
      a,
      w.net.p,
      reduced ? 1 : 0.48 + 0.52 * ease(k) + 0.16 * Math.sin(k * Math.PI),
      true,
      false,
      t
    );
    c.restore();
  }
}
