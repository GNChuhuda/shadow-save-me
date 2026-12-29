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
import { changePhase, finaleField, finaleOverlay, finalStroke, skyBoss } from './finaleLight';
import { finishing } from './finale';
import { huntImpact } from './huntLight';
import { bossMarks, fieldMarks } from './bossMarks';
import type { CombatWarning } from './fieldWarnings';
import { finaleEnding } from './finaleEnding';
import { paintLight, paintScenery, type Arena } from './scenery';
import { anchor, bird, hunter, sprite } from './props';
import { contestCollects, contestSpeed } from './contest';
import { fieldFire, carriedFire } from './firelight';
import { guardMark, relayField, relayFlame, relayShadow } from './relayLight';
import { beaconAsh, beaconLight, beaconShadow } from './beacons';
import { weaveField, weaveNet } from './weaveLight';
import { armored, gapTarget } from './weave';
import { wardLighting, wardDebris, whiteFox } from './shrine';
import { echoLife, ghostPosition, inDark, wardAt, type Trick } from './deception';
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

function drawHunter(c: C, a: Arena, s: Duel, h: Hunter, hot: boolean, t: number, reduced: boolean) {
  const p = map(a, h.p),
    z = a.z;
  const wolf = h.kind === 'wolf',
    tone = wolf ? '#dfb0ff' : '#ff9c82';
  const guard = !!(s.relay || s.weave || s.finale) && !wolf;
  const shielded = s.weave
    ? armored(s.weave, h)
    : s.trick
      ? s.trick.lamps.some((l) => l.broken === null)
      : shield(h) && !s.light && !s.flight?.light;
  c.save();
  if (h.phase === 'dash' && !s.weave && !s.finale) {
    for (let i = 1; i < 7; i++) {
      const tail = mix(p, map(a, h.from), i / 8);
      oval(c, tail, 19 * z, 7 * z, tone + '6b');
    }
  }
  const rim = hot ? mint : shielded ? '#e6d4ff' : tone;
  if (hot || h.phase === 'aim') glow(c, p, radius * a.rx, hot ? '#66ffd586' : tone + '70');
  if (!hot) c.setLineDash([4 * z, 5 * z]);
  if (!s.weave && (!s.finale || s.relay) && !guard && !(s.relay && !s.relay.stolen))
    oval(c, p, radius * a.rx, radius * a.ry, rim + (hot ? '42' : '20'), rim, hot ? 3 * z : 1.65 * z);
  c.setLineDash([]);
  c.translate(...p);
  const jump = s.weave?.dodges.get(h);
  const landing = jump && jump.age < jump.duration ? jump : null;
  if (landing && !reduced) c.translate(0, -Math.sin((Math.PI * landing.age) / landing.duration) * 20 * z);
  else if (!reduced && guard && s.weave?.leap)
    c.translate(0, -Math.sin((s.weave.leap * Math.PI) / 0.46) * z * 32);
  const winding = h.phase === 'stun' && s.weave?.wall;
  const focus = winding
    ? gapTarget(winding, h.last)
    : s.weave || guard || h.phase === 'dash' || h.phase === 'aim'
      ? h.lock
      : ((s.relay ?? s.contest)?.goal ?? (wolf ? circle(s.angle) : avatar(s)));
  const face = (landing?.to ?? focus)[0] < h.p[0] ? -1 : 1;
  c.scale(z * face, z);
  if (s.weave) c.scale(1.07, 1.07);
  if (guard) {
    const stalking = s.weave && h.phase === 'dash' && !s.weave.leap && !landing;
    whiteFox(c, t, s.weave?.feint ? 'feint' : stalking ? 'stalk' : h.phase, false);
  } else if (s.trick) whiteFox(c, t, s.trick.feint ? 'feint' : h.phase, shielded);
  else hunter(c, h.kind, t, landing ? 'dash' : winding && h.timer < 0 ? 'stalk' : h.phase, shielded);
  if (hot && !s.weave) {
    const y = -50 - 3 * Math.sin(t * 7);
    line(c, [-6, y], [0, y + 6], '#153245', 6);
    line(c, [0, y + 6], [6, y], '#153245', 6);
    line(c, [-6, y], [0, y + 6], mint, 3);
    line(c, [0, y + 6], [6, y], mint, 3);
  }
  c.restore();
}
function swallow(c: C, a: Arena, s: Duel, t: number, trail: boolean, alternate = false) {
  const race = s.contest ?? s.relay ?? s.weave ?? s.finale;
  const angle = alternate && race ? race.other : s.angle;
  const dir = alternate && race ? race.otherDir : s.dir;
  const sunbird = race && (race.selected === 'gold') !== alternate;
  const z = a.z,
    p = track(a, angle);
  // Raise the bird off the play plane. Keep its shadow on the combat ring.
  const air: Point = [
    p[0] + 7 * z * Math.sin(angle),
    p[1] - Math.min((sunbird ? 76 : 49) * z, a.h * (sunbird ? 0.188 : 0.127)) + Math.sin(t * 4) * z * 2,
  ];
  const far = angle + dir * (race ? contestSpeed(s, race) : s.level.speed);
  c.save();
  if (alternate) {
    c.globalAlpha *= s.relay?.pass ? 0.66 : 0.84;
    if (
      s.pin !== null &&
      !s.relay?.pass &&
      (!s.finale || (trail && s.finale.phase !== 1)) &&
      (!s.weave || (trail && s.weave.wall))
    ) {
      c.setLineDash([4 * z, 7 * z]);
      line(c, map(a, avatar(s)), p, sunbird ? '#ffe299cc' : '#d7faffaa', 2.1 * z);
      c.setLineDash([]);
    }
  }
  if (trail && !alternate) {
    c.beginPath();
    c.ellipse(a.x, a.y, a.rx, a.ry, 0, s.angle, far, s.dir < 0);
    c.strokeStyle = '#ffe49aaf';
    c.lineWidth = 3 * z;
    c.setLineDash([4 * z, 6 * z]);
    c.stroke();
    c.setLineDash([]);
    oval(c, track(a, far), 6 * z, 4 * z, '#ffebb5', '#3d3057', 2 * z);
  }
  for (let i = 0; !alternate && i < 2; i++) {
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
  const edge = race ? (sunbird ? '#ffbd39' : '#f2fbff') : s.light ? mint : gold;
  if (alternate) c.setLineDash([4 * z, 5 * z]);
  oval(c, p, 23 * z, 9 * z, '#18162e', edge, 2.1 * z);
  c.setLineDash([]);
  c.translate(...air);
  c.scale(z * (Math.sin(angle) * dir > 0 ? -1 : 1), z);
  if (sunbird) {
    glow(c, [0, 0], 34, '#ffbe46cd');
    c.scale(1.15, 1.15);
  }
  bird(c, t, !!sunbird);
  c.restore();
}

function thread(c: C, a: Arena, s: Duel, t: number, hot: boolean) {
  const p = map(a, avatar(s)),
    end = track(a, s.angle),
    z = a.z;
  const light =
    s.contest && hot && s.contest.carrying
      ? '#ff705a'
      : s.contest && contestCollects(s, s.contest)
        ? '#ffe04b'
        : hot
          ? mint
          : s.light
            ? '#9bdfff'
            : (s.contest ?? s.relay ?? s.weave ?? s.finale)?.selected === 'white'
              ? '#e0ecff'
              : gold;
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
  let p = map(a, s.relay?.pass ? relayShadow(s, s.relay.pass) : avatar(s)),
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

function illusion(c: C, a: Arena, s: Duel, r: Trick, t: number, trail: boolean) {
  const g = r.ghost,
    z = a.z;
  c.save();
  const path = g ? g.route : r.memory;
  if (trail || g) {
    c.setLineDash([3 * z, 6 * z]);
    c.lineDashOffset = -10 * t;
    c.beginPath();
    for (const v of path) c.lineTo(...map(a, v.p));
    c.lineWidth = 2 * z;
    c.strokeStyle = g ? '#8bfff6ba' : '#b7e7f67a';
    c.stroke();
    c.setLineDash([]);
  }
  if (!g) {
    if (inDark(r, avatar(s))) oval(c, map(a, avatar(s)), 23 * z, 9 * z, '#1a103e7e', '#a4aff9', 1.8 * z);
    if (!r.cooldown)
      for (const l of r.lamps) {
        if (l.broken !== null || !path.some((v) => wardAt(r, v.p) === r.lamps.indexOf(l))) continue;
        spark(c, track(a, l.angle, 0.84), z * (9 + 2 * Math.sin(t * 6)), mint);
      }
  } else {
    // The spectre plays the stored curve, including the straight paths of past slingshots.
    const origin = map(a, g.p),
      actor = map(a, avatar(s));
    const overlap = 1 - clamp(Math.hypot(actor[0] - origin[0], actor[1] - origin[1]) / (z * 43));
    // Keep the ring at the exact sampled position. Float the double's body
    // clear of the player when the recorded pose is stationary.
    const offset = overlap * (origin[0] < a.x ? 1 : -1) * 25;
    for (let i = 4; i >= 0; i--) {
      const p = map(a, ghostPosition(g, g.age - i * 0.095));
      c.save();
      c.translate(...p);
      c.scale(z, z);
      c.globalAlpha = i ? 0.22 - i * 0.034 : 0.9;
      if (!i) {
        glow(c, [0, -12], 40, '#38f6ebdb');
        oval(c, [0, 1], 22, 8, '#68fff858', '#aafff4', 1.7);
        if (overlap > 0) line(c, [0, 0], [offset, -overlap * 24], '#94ffecab', 2);
      }
      c.translate(offset, -overlap * 24);
      c.fillStyle = i ? '#67ecea' : '#a5fff5';
      c.strokeStyle = '#2083ab';
      c.lineWidth = 1.6;
      const shadow = new Path2D(
        'M-15 0 Q-9-9-14-17 L-14-29 -5-23 Q0-26 6-23 L14-29 13-16 Q12-7 16 1 L8-2 0 3 -7-1Z'
      );
      c.fill(shadow);
      c.stroke(shadow);
      for (const d of [-4, 4]) oval(c, [d, -13], 1.6, 3.2, '#254479');
      if (!i) {
        spark(c, [0, -37 + 2 * Math.cos(4 * t)], 6, '#ccfffd');
        c.beginPath();
        c.arc(
          0,
          -37 + 2 * Math.cos(4 * t),
          9,
          -Math.PI / 2,
          Math.PI * 2 * (1 - g.age / echoLife) - Math.PI / 2
        );
        c.strokeStyle = mint;
        c.stroke();
      }
      c.restore();
    }
  }
  c.restore();
}

export function createCanvas(canvas: HTMLCanvasElement, level: Arena['level']) {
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
    draw(s: Duel, t: number, trail: boolean, reduced: boolean, warnings: CombatWarning[]) {
      if (!a) return;
      if (reduced) t = 0;
      const ready = targets(s);
      c.drawImage(back, 0, 0, a.w, a.h);
      paintLight(c, a, t);
      const f = s.finale;
      if (f) {
        skyBoss(c, a, s, f, t, reduced);
        c.save();
        if (f.ending || f.transition) {
          const fade = clamp(1 - f.ending * 5 - f.transition * 2);
          if (!fade) {
            c.restore();
            changePhase(c, a, f, reduced);
            finalStroke(c, a, s, f, reduced);
            if (f.phase === 3 && f.ending) finaleEnding(c, a, t, f.ending, reduced);
            return;
          }
          c.globalAlpha = fade;
        }
        finaleField(c, a, s, f, t, trail, reduced);
      }
      if (s.trick) wardLighting(c, a, s.trick.lamps, t, reduced);
      lightZone(c, a, s, t);
      const w = s.weave;
      if (w?.defend) beaconLight(c, a, w.lights, t, reduced);
      const shadow = (p: Point, size: number) => {
        if (w?.defend) beaconShadow(c, a, w.lights, p, size, t);
        else cast(c, a, s, map(a, p), size, t);
      };
      for (const h of s.foes) if (h.hp) shadow(h.p, 46);
      if (!s.flight) shadow(s.relay?.pass ? relayShadow(s, s.relay.pass) : avatar(s), 30);
      if (w) weaveField(c, a, s, w, t, trail, reduced);
      const pass = s.relay && relayField(c, a, s, s.relay, t, trail);
      if (s.contest || s.relay || w || (f && f.phase !== 1)) {
        if (s.contest) fieldFire(c, a, s, s.contest, t, trail);
        swallow(c, a, s, t, trail, true);
      }
      if (!s.relay && !w && !f) {
        for (const h of s.foes) telegraph(c, a, h, t, s.trick?.feint, !!s.trick);
      }
      swallow(c, a, s, t, trail);
      if (s.pin !== null) thread(c, a, s, t, ready.length > 0 || !!(f && finishing(s, f)));
      if (s.trick) illusion(c, a, s, s.trick, t, trail);
      for (const h of s.foes.filter((h) => h.hp > 0).sort((l, r) => l.p[1] - r.p[1]))
        drawHunter(c, a, s, h, ready.includes(h), t, reduced);
      if (w) weaveNet(c, a, s, w, t, ready.length > 0, reduced);
      if (f) finaleOverlay(c, a, s, f, t, trail);
      rebound(c, a, s, t, reduced);
      if (s.contest) carriedFire(c, a, s, s.contest, t, reduced);
      bursts(c, a, s, reduced);
      if (pass) guardMark(c, a, pass, t);
      if (s.relay) relayFlame(c, a, s, s.relay, t, reduced);
      if (s.trick) wardDebris(c, a, s.trick.lamps, t, reduced);
      if (w?.defend) beaconAsh(c, a, w.lights, t, reduced);
      if (!f) fieldMarks(c, a, s, reduced, warnings);
      if (f) {
        if (!f.phase) {
          beaconAsh(c, a, f.lights, t, reduced);
          huntImpact(c, a, s, f, reduced);
        }
        c.restore();
        if (f.phase) bossMarks(c, a, s, f, reduced, warnings);
        changePhase(c, a, f, reduced);
        finalStroke(c, a, s, f, reduced);
        if (f.phase === 3 && f.ending) finaleEnding(c, a, t, f.ending, reduced);
      }
    },
  };
}
