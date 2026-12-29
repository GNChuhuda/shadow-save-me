import { glow, line, map, mint, oval, spark, track, type C } from './art';
import { beaconLight } from './beacons';
import { eclipseArt } from './eclipseArt';
import { circle, clamp, mix, tau, type Duel } from './engine';
import {
  titles, body, clawTime, cutPoint, delay, finishing, goldReady, finaleTargets, type Finale,
} from './finale';
import { huntField, huntOverlay } from './huntLight';
import type { Point } from './levels';
import { opposite } from './mirror';
import { sprite } from './props';
import { eclipseSky, type Arena } from './scenery';
import { sealLight } from './sealLight';
import { slashLight } from './slashLight';
import { curtain, diamond } from './weaveLight';

export function skyBoss(c: C, a: Arena, s: Duel, f: Finale, t: number, reduced: boolean) {
  eclipseSky(c, a, t, f.phase, f.transition, f.ending);
  const cut = f.blades.find((b) => b.left > 0);
  eclipseArt(c, a, t, reduced, {
    phase: f.phase,
    armor: f.phase ? f.armor : 4 - f.wave,
    intro: s.mode === 'ready' ? 1 : f.intro,
    transition: f.transition,
    ending: f.ending,
    attack: f.phase ? f.attack : cut ? 'claw' : null,
    target: f.phase === 0 && cut ? mix(cut.a, cut.b, 0.5) : f.attack ? f.target : body(s),
    strike: f.strike,
  });
}
function arc(c: C, p: Point, r: number, k: number, color: string, z: number) {
  c.beginPath();
  c.arc(...p, r, -Math.PI / 2, tau * clamp(k) - Math.PI / 2);
  c.lineWidth = z * 3;
  c.strokeStyle = color;
  c.stroke();
}
function warning(c: C, a: Arena, f: Finale, t: number) {
  if (!f.target || !f.attack || f.attack === 'devour' || f.strike) return;
  const p = map(a, f.target),
    z = a.z,
    feather = f.attack === 'feather',
    feint = f.attack === 'feint';
  const tone = feather ? '#ce9bff' : feint ? '#9c81ff' : '#ff6446',
    u = clamp(f.timer / (feather ? 1.44 : feint ? 0.88 : clawTime(f)));
  c.save();
  c.setLineDash([3 * z, 6 * z]);
  const sky: Point = [a.x, a.h * 0.2];
  line(c, sky, p, tone + 'aa', z * 2);
  if (!feint) c.setLineDash([]);
  oval(c, p, a.rx * (feather ? 0.38 : 0.31), a.ry * (feather ? 0.38 : 0.31), tone + '35', tone, 2 * z);
  glow(c, p, 50 * z, tone + '8c');
  c.setLineDash([]);
  const q = mix(sky, p, 1 - u ** 2);
  c.translate(...q);
  c.scale(z, z);
  c.rotate(Math.atan2(p[1] - sky[1], p[0] - sky[0]) - Math.PI / 2);
  glow(c, [0, 0], 32, tone);
  for (const k of [-1, 0, 1]) {
    c.beginPath();
    if (feather) {
      c.moveTo(k * 10, -24);
      c.lineTo(k * 7, -2);
      c.lineTo(k * 4, 7);
      c.lineTo(0, -13);
    } else {
      c.moveTo(k * 10, -22);
      c.quadraticCurveTo(k * 22, -8, k * 9, 8);
      c.quadraticCurveTo(k * 14, -9, k * 6, -19);
    }
    c.closePath();
    c.fillStyle = tone;
    c.strokeStyle = '#fff2dc';
    c.lineWidth = 1.4;
    c.fill();
    c.stroke();
  }
  c.restore();
  arc(c, p, (24 + Math.sin(t * 4)) * z, u, '#fffad9', z);
}
function shadowWall(c: C, a: Arena, f: Finale, t: number) {
  const { wall, actions, net } = f.echo;
  if (wall) {
    const p = map(a, wall.a),
      q = map(a, wall.b),
      z = a.z;
    c.save();
    c.globalAlpha *= clamp(wall.left * 2);
    for (let j = 0; j < 9; j++) {
      const u = j / 9;
      const rise = -(9 + Math.sin(t * 5 + j * 2) * 4) * z;
      const w = mix(p, q, u),
        v = mix(p, q, u + 1 / 9);
      c.beginPath();
      c.moveTo(...w);
      c.lineTo(w[0], w[1] + rise);
      c.lineTo(v[0], v[1] + rise - 4 * z);
      c.lineTo(...v);
      c.fillStyle = '#201432bb';
      c.fill();
      line(c, w, [w[0], w[1] + rise], '#c490ffbb', 1.1 * z);
    }
    line(c, p, q, '#edc1ff', 6 * z);
    line(c, p, q, '#130b2c', 4 * z);
    c.setLineDash([2 * z, 11 * z]);
    c.lineDashOffset = -t * 20;
    line(c, p, q, '#ca85ff', 2 * z);
    c.restore();
  }
  const q = net?.p ?? actions.find((e) => e.center)?.center;
  if (q) {
    const p = map(a, net ? q : opposite(q));
    c.save();
    if (!net) c.setLineDash([4, 5]);
    c.translate(...p);
    c.scale(a.rx * 0.34, a.ry * 0.34);
    c.beginPath();
    c.moveTo(0, -1);
    c.lineTo(1, 0);
    c.lineTo(0, 1);
    c.lineTo(-1, 0);
    c.closePath();
    c.fillStyle = net ? '#441763aa' : '#482c6233';
    c.fill();
    c.lineWidth = 0.022;
    c.strokeStyle = '#f3a5ff';
    c.stroke();
    c.restore();
  }
}

export function finaleField(
  c: C,
  a: Arena,
  s: Duel,
  f: Finale,
  t: number,
  trail: boolean,
  reduced: boolean
) {
  const left = f.phase === 0 ? 9 + f.round * 4.6 - f.elapsed : f.phase === 2 ? f.timer : Infinity;
  if (left < 3 && !f.rest && !s.relay?.pass) arc(c, map(a, body(s)), 31 * a.z, left / 3, '#ff654a', a.z);
  if (f.phase === 2) {
    sealLight(c, a, s, t, reduced);
    return;
  }
  if (f.phase === 0) {
    beaconLight(c, a, f.lights, t, reduced);
    huntField(c, a, s, f, t, trail);
  } else if (f.phase === 1) warning(c, a, f, t);
  else shadowWall(c, a, f, t);
  if (f.wall) curtain(c, a, f.wall, t, reduced);
  const blades = [...f.blades];
  for (const action of f.echo.actions) {
    if (action.kind === 'wall')
      blades.push({
        black: true,
        a: opposite(action.a),
        b: opposite(action.b),
        left: delay + action.at - f.elapsed,
      });
  }
  slashLight(c, a, blades, t, reduced);
  const p = cutPoint(s, f);
  if (p) {
    const ready = f.phase === 3 ? goldReady(s, f) : f.phase !== 0 || finaleTargets(s, f).length > 0;
    diamond(c, a, p, 1, false, ready, t);
  }
  if (f.lure) {
    const b = map(a, f.lure.p);
    glow(c, b, 36 * a.z, '#60ffdcbe');
    c.save();
    c.translate(...b);
    c.scale(a.z * 0.8, a.z * 0.8);
    oval(c, [0, 1], 20, 7, '#49fff54d', '#93fff5', 2);
    c.globalAlpha *= 0.7;
    sprite(c, t, 0);
    spark(c, [0, -35], 8, mint);
    c.restore();
  }
}
function twin(c: C, a: Arena, f: Finale, t: number, trail: boolean) {
  const { ghost, samples } = f.echo,
    z = a.z;
  if (!ghost) return;
  const p = map(a, ghost.p),
    bird = track(a, ghost.angle);
  c.save();
  if (trail) {
    c.beginPath();
    c.moveTo(...p);
    for (let i = 0; i < samples.length && i < 140; i += 9) c.lineTo(...map(a, samples[i].p));
    c.strokeStyle = '#e2bcff80';
    c.setLineDash([3 * z, 6 * z]);
    c.lineWidth = 3 * z;
    c.stroke();
    c.setLineDash([]);
  }
  if (ghost.pin !== null) {
    line(c, p, bird, '#cca4ff96', 2 * z);
    spark(c, bird, 8 * z, ghost.selected === 'white' ? '#ebdfff' : '#ffca85');
  }
  glow(c, p, 45 * z, '#be71ffaa');
  c.translate(...p);
  c.scale(z, z);
  oval(c, [0, 0], 20, 7, '#1a0d36', '#d7afff', 2);
  c.globalAlpha *= 0.86;
  sprite(c, t, 0);
  c.beginPath();
  c.moveTo(-14, 0);
  c.quadraticCurveTo(-10, -7, -13, -15);
  c.lineTo(-14, -28);
  c.lineTo(-6, -23);
  c.quadraticCurveTo(0, -25, 6, -23);
  c.lineTo(14, -29);
  c.lineTo(13, -15);
  c.quadraticCurveTo(12, -8, 15, 0);
  c.closePath();
  c.fillStyle = '#7358eba8';
  c.fill();
  c.strokeStyle = '#d1ddff';
  c.lineWidth = 2;
  c.stroke();
  for (const side of [-1, 1]) oval(c, [side * 4, -14], 2, 3.6, '#eeffff');
  c.globalAlpha *= 0.45;
  glow(c, [0, -13], 24, '#9152ff');
  c.restore();
}
export function finaleOverlay(c: C, a: Arena, s: Duel, f: Finale, t: number, trail: boolean) {
  if (f.net) diamond(c, a, f.net.p, 1, true, false, t);
  if (f.phase === 0) return huntOverlay(c, a, s, f, t, trail);
  if (f.phase !== 3) return;
  twin(c, a, f, t, trail);
  const z = a.z,
    p = map(a, f.core),
    tone = f.bound ? (finishing(s, f) ? mint : '#ffdf7b') : '#ff7382';
  glow(c, p, 56 * z, tone + 'ac');
  c.save();
  c.translate(...p);
  c.scale(z, z);
  for (let k = 0; k < 6; k++) {
    const u = t * 1.1 + (k * tau) / 6;
    const [x, y] = circle(u);
    line(c, [x * 17, y * 17], [x * 22, y * 22], tone, 2.6);
  }
  oval(c, [0, 0], 15, 15, '#1b0f32', tone, 2);
  oval(c, [0, 0], 11, 6, tone);
  oval(c, [0, 0], 3.6, 6, '#160923');
  spark(c, [-3, -3], 3, '#fffffa');
  c.restore();
  if (f.bound) arc(c, p, 25 * z, f.bound / 5.6, mint, z);
  else if (f.timer < 4) arc(c, p, 26 * z, f.timer / 4, '#ff8054', z);
}

/** A short eclipse between battles. The player can't be hit during the title. */
export function changePhase(c: C, a: Arena, f: Finale, reduced: boolean) {
  const u = f.transition;
  if (!u || u < 0.24) return;
  const t = clamp((u - 0.24) / 0.76),
    alpha = clamp(t * 4) * clamp((1 - t) * 6);
  const seal = f.phase === 1,
    ink = seal ? '#c7dbff' : '#ffc7b6',
    z = Math.min(1.3, a.w / 420, a.h / 320);
  const p: Point = [a.x, a.y];
  c.save();
  c.translate(...p);
  c.scale(z, z);
  c.globalAlpha = alpha;
  glow(c, [0, 0], 180, '#1a153aec');
  const width = reduced ? 112 : 82 + 43 * t;
  for (let i = 0; i < 2; i++) {
    const r = width + 9 * i;
    oval(c, [0, 0], r, r, '', ink + '37', 1.2);
    if (reduced) continue;
    const start = (i ? -1 : 1) * (t * 1.85 + 1.2);
    for (let j = 0; j < 3; j++) {
      const angle = start + (tau * j) / 3;
      c.beginPath();
      c.arc(0, 0, r, angle, angle + 0.62);
      c.strokeStyle = ink + '98';
      c.stroke();
      spark(c, [r * Math.cos(angle), r * Math.sin(angle)], 4, ink);
    }
  }
  for (const side of [-1, 1]) {
    line(c, [side * 23, -25], [side * 70, -25], ink + '9c', 1);
    spark(c, [side * 71, -25], 4, ink);
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = ink;
  c.font = 'bold 16px Georgia, serif';
  c.fillText(seal ? 'II' : 'III', 0, -24);
  c.fillStyle = '#ffefd5';
  c.font = 'bold 31px "Songti SC","SimSun",serif';
  c.fillText(titles[f.phase + 1], 0, 11);
  const lamps = seal ? ['#6dffe6', '#ffd65c', '#ff8370'] : ['#bb92ff', '#ffdf99'];
  lamps.forEach((tone, i) => {
    const x = (i - (lamps.length - 1) * 0.5) * 26;
    glow(c, [x, 46], 13, tone + '97');
    spark(c, [x, 46], 6, tone);
  });
  c.restore();
}

export function finalStroke(c: C, a: Arena, s: Duel, f: Finale, reduced: boolean) {
  if (f.phase !== 3 || !f.ending || f.ending > 0.22 || s.pin === null) return;
  const u = f.ending / 0.22,
    k = clamp(u * 2.8),
    z = a.z;
  const p = map(a, f.core),
    start = track(a, s.pin),
    end = track(a, s.angle);
  c.save();
  c.globalAlpha = clamp(1 - u * u);
  glow(c, p, 58 * z, '#fff2a6');
  line(c, start, end, '#fdaf56ab', 14 * z);
  line(c, start, end, '#fffee0', 4 * z);
  if (!reduced) {
    const q = mix(start, end, k);
    glow(c, q, z * 45, '#bdffed');
    spark(c, q, z * 23, '#fff');
    for (let j = 0; j < 14; j++) {
      const dir = circle((j * tau) / 14);
      const v = 0.18 + u * (0.34 + (j % 4) * 0.15);
      const pt: Point = [p[0] + dir[0] * v * 125 * z, p[1] + dir[1] * v * 99 * z];
      line(c, mix(p, pt, 0.63), pt, j % 2 ? '#ffe093' : '#b4f9ff', z * 2);
    }
    oval(c, p, z * 114 * u, z * 68 * u, '', '#faffdf', z * 3);
  }
  c.restore();
}
