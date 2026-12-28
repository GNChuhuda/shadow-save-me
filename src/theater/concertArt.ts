import {
  MAX_SPAN,
  MIN_SPAN,
  RUNWAY,
  SEA,
  WELL,
  AFTERGLOW,
  beamSource,
  sealed,
  cueIndex,
  partner,
  targetSpan,
  tuned,
  type Concert,
  type Deck,
  type Performance,
} from './concert';
import type { Theater, Actor } from './engine';
import type { TheaterLevel } from './levels';
import { drawScenery } from './scenery';
import { prismChangeProgress } from './prism';

type C = CanvasRenderingContext2D;
const blue = '#83ebff',
  rose = '#ffa6ce',
  violet = '#eda4ff',
  gold = '#ffdd83',
  mint = '#8effda',
  dark = '#11152e';
const tau = Math.PI * 2;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
function line(c: C, color: string, width: number, ...p: number[]) {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function fill(c: C, color: string, d: string) {
  c.fillStyle = color;
  c.fill(new Path2D(d));
}
function rect(c: C, x: number, y: number, w: number, h: number, color: string, r = 0) {
  c.fillStyle = color;
  if (!r) c.fillRect(x, y, w, h);
  else {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
}
function circle(c: C, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}
function glow(c: C, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color + 'cf');
  g.addColorStop(1, color + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function gem(c: C, x: number, y: number, r: number, color: string) {
  c.save();
  c.translate(x, y);
  c.rotate(Math.PI / 4);
  rect(c, -r, -r, r * 2, r * 2, dark, 2);
  rect(c, 3 - r, 3 - r, 2 * r - 6, 2 * r - 6, color, 1);
  rect(c, 3 - r, 3 - r, r - 3, r - 3, '#fffffff0');
  c.restore();
}
function label(c: C, x: number, y: number, words: string, color: string) {
  c.save();
  c.font = 'bold 17px "Microsoft YaHei",sans-serif';
  c.textAlign = 'center';
  const w = c.measureText(words).width + 22;
  rect(c, x - w / 2, y - 15, w, 28, '#0c152ee6', 11);
  c.fillStyle = color;
  c.fillText(words, x, y + 5);
  c.restore();
}
function needle(c: C, x: number, y: number, color: string) {
  c.save();
  c.translate(x, y);
  fill(c, dark, 'M-15 -4L0 -19L15 -4L8 4L0 -4L-8 4Z');
  line(c, color, 5, -10, -4, 0, -13, 10, -4);
  c.restore();
}
export function concertSet(c: C, level: TheaterLevel) {
  const s = level.concert!;
  drawScenery(c, level.number);
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const trim = [mint, '#ffd0a2', '#b4fcb2', blue, gold][level.number - 16];
  if (s.kind === 'tide' || s.kind === 'ice') {
    for (let j = 0; j < 3; j++) {
      c.beginPath();
      for (let x = -5; x <= 1210; x += 4)
        c.lineTo(x, 367 + j * 10 + Math.cos(x * 0.026 + j * 5) * 6 + 2 * Math.sin(x * 0.09 + j));
      c.strokeStyle = trim + '66';
      c.lineWidth = 1.6;
      c.stroke();
      c.lineTo(1200, 450);
      c.lineTo(0, 450);
      c.closePath();
      const g = c.createLinearGradient(0, 364, 0, 447);
      g.addColorStop(0, j ? '#174069bf' : '#337598ca');
      g.addColorStop(1, '#07113300');
      c.fillStyle = g;
      c.fill();
    }
  }
  for (const { left, right, top } of level.platforms) {
    const w = right - left;
    c.save();
    c.translate(left, top);
    rect(c, 10, 6, w - 20, 26, '#211e40', 8);
    for (let i = 17; i < w - 10; i += 26) {
      rect(c, i, 12, 15, 19, '#504560', 3);
      rect(c, i, 16, 15, 6, '#171935', 2);
    }
    rect(c, -3, -3, w + 6, 21, '#151634', 7);
    rect(c, 0, 0, w, 11, '#76607a', 5);
    rect(c, 0, 0, w, 5, trim, 2);
    line(c, '#fffff9', 2, 5, 0, w - 5, 0);
    for (const x of [13, w - 13]) {
      rect(c, x - 5, 10, 10, 24, '#151634', 5);
      gem(c, x, 17, 7, trim);
    }
    c.restore();
  }
  rect(c, 0, RUNWAY, 1200, 90, '#10152aed');
  rect(c, 0, RUNWAY, 1200, 6, '#455571');
  for (let x = 0; x < 1200; x += 10) rect(c, x, RUNWAY + 8, 2, x % 50 === 0 ? 11 : 4, '#8da5c388');
  line(c, '#e9e3cb', 2, 0, RUNWAY, 1200, RUNWAY);
  if (s.reverse) {
    const left = s.kind === 'finale',
      x = left ? 0 : 1020;
    rect(c, x, RUNWAY - 6, left ? 130 : 180, 12, blue, 4);
    for (let i = 0; i < 3; i++)
      line(c, blue, 4, x + 25 + 24 * i, 435, x + 14 + 24 * i, 443, x + 25 + 24 * i, 451);
  }
  if (s.starts.length === 2) {
    for (const [i, x] of s.starts.entries()) gem(c, x, RUNWAY + 6, 9, i ? violet : blue);
  }
  c.restore();
}

function spike(c: C, x: number, ice: boolean, t: number) {
  c.save();
  c.translate(x, SEA);
  glow(c, 0, -24, 64, '#ff4054');
  for (let j = -2; j < 3; j++) {
    c.save();
    c.translate(j * 10, 0);
    c.rotate(j * 0.12);
    const h = 64 - Math.abs(j) * 12;
    const tip = 'M-10 5L0 -' + h + 'L12 5Z';
    c.lineWidth = 5;
    c.strokeStyle = '#33122c';
    c.stroke(new Path2D(tip));
    fill(c, ice ? '#eb599d' : '#d74455', tip);
    fill(c, '#ffc0a8', 'M-7 -2L0 -' + h + 'L1 -12Z');
    c.restore();
  }
  rect(c, -36, -5, 72, 14, dark, 5);
  for (let i = -1; i <= 1; i++) circle(c, i * 18, 2, 3, '#ff9974');
  c.globalAlpha = 0.78 + 0.2 * Math.sin(t * 3);
  line(c, '#ffc2a1', 3, -9, -74, 0, -83, 9, -74);
  c.restore();
}
function crystal(c: C, x: number, y: number, r: number, color: string, pink: boolean) {
  if (!pink) return gem(c, x, y, r, color);
  circle(c, x, y, r + 2, dark);
  circle(c, x, y, r - 2, color);
  circle(c, x, y, r * 0.45, dark);
}
function beam(c: C, s: Concert, index: number, p: Performance, t: number, pulse?: number) {
  const { x, floor } = s.beams[index];
  const source = beamSource(s, p, index);
  const pad = s.beams[source].pad,
    open = p.open[source];
  const pink = s.kind === 'prism' && source === 1;
  const color = pink ? rose : blue;
  c.save();
  c.setLineDash([6, 8]);
  line(
    c,
    color + (pulse === undefined ? 'bf' : 'ff'),
    pulse === undefined ? 2 : 3.5,
    pad,
    RUNWAY - 4,
    x,
    floor
  );
  c.setLineDash([]);
  if (pulse !== undefined) {
    const u = Math.min(1, pulse * 1.6);
    const px = pad + (x - pad) * u,
      py = RUNWAY + (floor - RUNWAY) * u;
    glow(c, px, py, 32, color);
    crystal(c, px, py, 10, color, pink);
    c.save();
    c.globalAlpha = 1 - pulse;
    for (const y of [75, floor]) {
      c.beginPath();
      c.arc(x, y, 20 + 36 * pulse, 0, tau);
      c.strokeStyle = color;
      c.lineWidth = 4;
      c.stroke();
    }
    c.restore();
  }
  rect(c, pad - WELL, RUNWAY - 6, 2 * WELL, 11, dark, 4);
  rect(c, pad - WELL, RUNWAY - 3, 2 * WELL, 5, color, 2);
  crystal(c, pad, RUNWAY, 13, color, pink);
  if (!open) {
    const g = c.createLinearGradient(x - 23, 0, x + 23, 0);
    g.addColorStop(0, color + '00');
    g.addColorStop(0.5, color + 'd9');
    g.addColorStop(1, color + '00');
    c.fillStyle = g;
    c.fillRect(x - 23, 70, 46, floor - 70);
    line(c, color, 8, x, 70, x, floor);
    line(c, '#fffeec', 3, x, 70, x, floor);
    for (let j = 0; j < 5; j++) crystal(c, x, 86 + ((j / 5 + t * 0.45) % 1) * (floor - 110), 7, color, pink);
  } else {
    c.setLineDash([3, 12]);
    line(c, color + '65', 2, x, 68, x, floor);
    c.setLineDash([]);
    glow(c, x, 75, 48, color);
    c.beginPath();
    c.arc(x, 75, 23, -tau / 4, tau * (open / AFTERGLOW - 0.25));
    c.strokeStyle = mint;
    c.lineWidth = 4;
    c.stroke();
  }
  for (const y of [75, floor]) crystal(c, x, y, 15, color, pink);
  c.restore();
}
function vessel(c: C, d: Deck, ice: boolean, t: number) {
  c.save();
  c.translate(d.x, d.top);
  const tint = ice ? '#abdeff' : mint;
  glow(c, 0, 7, 53, tint);
  fill(c, '#111934', 'M-87 -3L87 -3L64 21L45 28H-45L-64 21Z');
  fill(c, ice ? '#609fdb' : '#167578', 'M-80 0H80L56 18H-55Z');
  fill(c, tint, 'M-81 1H81L64 10H-63Z');
  line(c, '#fbfff1', 4, -80, 0, 80, 0);
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    line(c, gold, 2, 10, 15, 46, 15, 67, 7);
    for (let i = 0; i < 6; i++) {
      const u = (i / 6 + t * 0.6) % 1;
      circle(c, 52 + 62 * u, 5 + u * 31 - 18 * Math.sin(u * Math.PI), 3 * (1 - u), tint);
    }
    c.restore();
  }
  gem(c, 0, 13, 13, tint);
  c.restore();
}

function string(c: C, s: Concert, d: Deck, blueX: number, index: number, active: boolean, t: number) {
  const { left, right, top, x, solid } = d;
  const hint = solid ? mint : '#ff8b90';
  const sign = s.reverse ? 1 : -1;
  const edge = blueX + sign * MIN_SPAN;
  const end = blueX + sign * MAX_SPAN;
  rect(c, Math.min(edge, end), RUNWAY - 7, MAX_SPAN - MIN_SPAN, 15, '#2b2550', 7);
  line(c, violet, 5, edge, RUNWAY, end, RUNWAY);
  const [lo, hi] = targetSpan(s, index);
  if (s.kind === 'loom') {
    line(c, gold, 9, blueX + sign * lo, RUNWAY, blueX + sign * hi, RUNWAY);
    if (active) {
      const gap = (right - left - 95) / 260;
      const r = Math.min(1100, Math.max(100, x));
      rect(c, r - 78, top + 24, 156, 19, dark, 10);
      rect(c, r - 68 + ((lo - 95) * 136) / 260, top + 30, ((hi - lo) * 136) / 260, 6, gold, 3);
      rect(c, r - 70 + clamp(gap) * 136, top + 26, 4, 15, '#fffbd6', 2);
    }
  }
  if (!solid) c.setLineDash([8, 12]);
  const g = c.createLinearGradient(left, 0, right, 0);
  g.addColorStop(0, s.reverse ? blue : violet);
  g.addColorStop(0.5, '#fff7bd');
  g.addColorStop(1, s.reverse ? violet : blue);
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(left, top);
    c.quadraticCurveTo(x, top + i * (10 + Math.sin(t * 5) * 2), right, top);
    c.strokeStyle = solid ? g : hint;
    c.lineWidth = i ? 2 : 6;
    c.stroke();
  }
  c.setLineDash([]);
  for (const xp of [left, right]) gem(c, xp, top, 15, Math.abs(xp - blueX) < 1 ? blue : violet);
}
function symbol(c: C, s: Concert, i: number, active: boolean, t: number, ready: boolean) {
  const { x, y } = s.notes[i];
  const moon = s.kind === 'tide';
  const tint = active ? gold : '#c5caeb';
  c.save();
  c.translate(x, y + Math.sin(t * 2 + i) * 3);
  if (active) glow(c, 0, 0, 53, tint);
  circle(c, 0, 0, 26, '#1d193ce6');
  c.beginPath();
  c.arc(0, 0, 26, 0, tau);
  c.strokeStyle = tint;
  c.lineWidth = active ? 3 : 1;
  c.stroke();
  if (moon) fill(c, gold, 'M4 -17 A18 18 0 1 0 17 7 A16 16 0 0 1 4 -17');
  else if (s.kind === 'prism') {
    // Both shards show the middle curtain before and after the pickup.
    if (!active) c.globalAlpha = 0.56;
    crystal(c, -15, 0, 9, i ? blue : rose, !i);
    crystal(c, 15, 0, 9, i ? rose : blue, !!i);
    line(c, tint, 2.5, -6, 0, 5, 0, 1, -4);
    line(c, tint, 2.5, 5, 0, 1, 4);
    c.globalAlpha = 1;
    label(c, 0, -48, i ? '② 复原' : '① 对调', tint);
  } else {
    fill(c, tint, 'M0 6V-15Q15 -11 13 1Q10 -6 4 -6V8C4 18 -15 18 -13 9Q-12 3 0 6Z');
    if (s.kind === 'loom') label(c, -84, 0, i ? '2 · 长弦' : '1 · 短弦', tint);
    else if (s.notes.length > 1) label(c, 0, -44, String(i + 1), tint);
  }
  if (active && s.kind !== 'prism') line(c, ready ? gold : '#ff987b', 4, -7, 36, 0, 43, 7, 36);
  c.restore();
}
function forecast(c: C, game: Theater, tick: number, ghosts: Actor[], trail: boolean) {
  const p = game.history[tick].performance!;
  for (const [i, g] of ghosts.entries()) {
    const color = i ? violet : blue;
    const take = game.takes[i];
    if (tick >= take.length - 1) continue;
    // Examine actual frames in playback order, including the reversed blue take.
    const reverse = !i && game.level.concert!.reverse;
    const at = (n: number) => take[reverse ? take.length - 1 - n : n].actor;
    let prev = g;
    for (let step = 1; step <= 54 && tick + step < take.length; step++) {
      const a = at(tick + step);
      if (trail && !(step % 4)) {
        circle(c, a.x, a.y - 21, 2.6, color + 'b0');
        if (i === 0 && p.practice && game.level.slots === 2) {
          circle(c, partner(game.level.concert!, a.x), a.y - 21, 2.5, violet + 'c0');
        }
      }
      if (prev.grounded && !a.grounded) {
        const x = a.x;
        needle(c, x, RUNWAY - 75, color);
        c.beginPath();
        c.arc(x, RUNWAY - 84, 21, -tau / 4, tau * (0.75 - step / 54));
        c.strokeStyle = color;
        c.lineWidth = 3;
        c.stroke();
      }
      prev = a;
    }
  }
}
// On a portrait screen only half the stage fits. Keep the entire run visible
// in a narrow strip next to the timer, independent of the camera position.
export function overview(
  c: C,
  game: Theater,
  tick: number,
  offset: number,
  visible: number,
  actors: Actor[]
) {
  const { level } = game,
    s = level.concert!,
    f = game.history[tick],
    p = f.performance!;
  const w = Math.min(365, visible * 0.54);
  c.save();
  c.translate(offset + visible - w - 26, 20);
  rect(c, -12, -6, w + 24, 50, '#10152ee6', 15);
  const map = (x: number) => (x * w) / 1200;
  rect(c, map(offset), -1, map(visible), 40, '#c1e7ff21', 7);
  line(c, '#8994b6', 2, 0, 30, w, 30);
  for (const [i, b] of s.beams.entries()) {
    const source = beamSource(s, p, i);
    const tint = source === 1 ? rose : blue;
    rect(c, map(s.beams[source].pad - WELL), 28, map(WELL * 2), 5, tint);
    if (s.kind === 'prism') {
      if (!p.open[source]) line(c, tint, 4, map(b.x), 9, map(b.x), 20);
      crystal(c, map(b.x), 7, 8, tint, source === 1);
    } else line(c, p.open[source] ? mint + '70' : tint, 5, map(b.x), 4, map(b.x), 19);
  }
  for (const x of s.spikes) {
    const sx = map(x);
    line(c, '#ff806d', 3, sx - 5, 18, sx, 8, sx + 5, 18);
  }
  if (p.deck) line(c, p.deck.solid ? mint : '#ff8778', 3, map(p.deck.left), 21, map(p.deck.right), 21);
  for (const [i, v] of s.notes.entries())
    if (i >= p.note) gem(c, map(v.x), 8, 8, i === p.note ? gold : '#8d94bb');
  circle(c, map(level.goal), 10, 8, sealed(s, p) ? '#ff946c' : mint);
  circle(c, map(level.goal), 10, 5, dark);
  for (const [i, a] of actors.entries()) circle(c, map(a.x), a.grounded ? 30 : 24, 6, i ? violet : blue);
  const x = map(f.actor.x),
    y = p.practice ? 30 : 15;
  circle(c, x, y, 8, dark);
  circle(c, x, y, 6, '#fff4dc');
  c.restore();
}
export function drawConcert(
  c: C,
  game: Theater,
  tick: number,
  t: number,
  trail: boolean,
  ghosts: Actor[],
  preview = 0
) {
  const level = game.level,
    s = level.concert!,
    f = game.history[tick],
    p = f.performance!;
  const actors = p.practice ? [...ghosts, f.actor] : ghosts;
  const d = p.deck;
  const index = preview ? preview - 1 : cueIndex(s, p);
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const lights = preview ? { ...p, note: preview } : p;
  const pulse =
    s.kind === 'prism' && t
      ? preview
        ? (t * 0.75) % 1
        : prismChangeProgress(game.history, tick)
      : undefined;
  for (const i of s.beams.keys()) beam(c, s, i, lights, t, pulse);
  if (d) {
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i],
        tint = i ? violet : blue;
      c.setLineDash([5, 7]);
      line(c, tint + 'bc', 2, a.x, a.y - 65, a.x, d.top + 12);
      c.setLineDash([]);
      line(c, tint, 4, a.x - 14, a.y, a.x + 14, a.y);
    }
    if (level.slots === 1) vessel(c, d, s.kind === 'ice', t);
    else string(c, s, d, actors[0].x, index, actors.length === 2, t);
    if (d.solid && d.top < SEA - 50) needle(c, d.x, d.top - 9, gold);
  }
  for (const x of s.spikes) spike(c, x, s.kind === 'ice', t);
  for (let i = p.note; i < s.notes.length; i++) symbol(c, s, i, i === index, t, tuned(s, i, d));
  if (s.kind === 'tide' && p.note) gem(c, f.actor.x, f.actor.y - 81, 11, gold);
  if (p.practice && s.reverse && !p.take) {
    const finale = s.kind === 'finale';
    label(c, finale ? 65 : 1112, 387, '◀◀  留影', blue);
  }
  if (p.practice && p.take === 0 && level.slots === 2 && d) {
    const x = partner(s, actors[0].x);
    c.setLineDash([4, 6]);
    line(c, violet + '9e', 2, x, d.top + 12, x, RUNWAY);
    c.setLineDash([]);
    gem(c, x, RUNWAY, 11, violet);
  }
  forecast(c, game, tick, ghosts, trail);
  if (f.failed) {
    const { x, y } = f.actor;
    const u = f.failed / 24;
    glow(c, x, y - 30, 65, '#ff664e');
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4;
      circle(c, x + 65 * u * Math.cos(a), y - 30 + u * 60 * Math.sin(a), 4 - 2 * u, '#ffddab');
    }
  }
  c.restore();
}
