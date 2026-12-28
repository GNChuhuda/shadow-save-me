import { cueIndex } from './concert';
import type { Theater } from './engine';

type C = CanvasRenderingContext2D;
const tau = 2 * Math.PI;
const ink = '#11152e';
const gold = '#ffdb82';
const mint = '#89ffdb';

function disc(c: C, x: number, y: number, r: number, fill: string | CanvasGradient) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}

function shine(c: C, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color + 'cb');
  g.addColorStop(1, color + '00');
  disc(c, x, y, r, g);
}

function tile(c: C, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}

function check(c: C, x: number, y: number) {
  c.beginPath();
  c.moveTo(x - 6, y);
  c.lineTo(x - 1.5, y + 4.5);
  c.lineTo(x + 6, y - 4.5);
  c.strokeStyle = ink;
  c.lineWidth = 3;
  c.stroke();
}

/** The sockets sit above a standing actor's hat, even if they reach the gate early. */
export function drawSealedPortal(c: C, x: number, y: number, done: number, total: number, time: number) {
  c.save();
  c.translate(x, y - 59);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const pulse = 0.5 + 0.5 * Math.cos(time * 3);
  for (const foot of [-29, 29]) {
    tile(c, foot - 6, 31, 12, 28, 2, ink);
    tile(c, foot - 3, 36, 6, 21, 1, '#dca575');
  }
  disc(c, 0, 0, 51, ink);
  disc(c, 0, 0, 48, '#a47769');
  disc(c, 0, 0, 45, '#3e3044');
  disc(c, 0, 0, 39, ink);
  for (let i = 0; i < 24; i++) {
    c.rotate(tau / 24);
    tile(c, -1.5, -48, 3, i % 3 ? 4 : 8, 1, gold);
  }
  // A warm padlock replaces the open ring's teal arrow and moving light.
  shine(c, 0, -7, 39 + pulse * 5, '#c65140');
  c.beginPath();
  c.arc(0, -10, 12, Math.PI, tau);
  c.lineTo(12, 0);
  c.moveTo(-12, -10);
  c.lineTo(-12, 0);
  c.lineWidth = 5;
  c.strokeStyle = '#ffdfae';
  c.stroke();
  tile(c, -20, -6, 40, 28, 6, '#ed7355');
  tile(c, -20, -6, 40, 24, 6, '#ffc578');
  disc(c, 0, 2, 5, ink);
  tile(c, -2.5, 2, 5, 11, 1, ink);
  for (let i = 0; i < total; i++) {
    const dx = (i - (total - 1) / 2) * 26;
    const dy = -Math.sqrt(38 ** 2 - dx ** 2);
    disc(c, dx, dy, 12, ink);
    disc(c, dx, dy, 9, i < done ? mint : '#e6c9bc');
    if (i < done) {
      shine(c, dx, dy, 15 + 4 * pulse, mint);
      check(c, dx, dy);
    } else disc(c, dx, dy, 6, '#39293f');
  }
  c.restore();
}

// Use the change in the historical frame rather than wall time so the burst
// follows scrubbing, rewind and replay, including a second attempt at a note.
function collected(c: C, game: Theater, tick: number) {
  const stage = game.level.concert!;
  for (let k = tick; k > Math.max(0, tick - 36); k--) {
    const i = game.history[k - 1].performance!.note;
    if (game.history[k].performance!.note <= i) continue;
    const { x, y } = stage.notes[i];
    const u = (tick - k) / 36;
    c.save();
    c.translate(x, y);
    c.globalAlpha = 1 - u * u;
    shine(c, 0, 0, 62 * (1 - u), gold);
    for (let j = 0; j < 18; j++) {
      const a = (j * tau) / 18 + u * 0.44;
      const r = 12 + (1 - (1 - u) ** 3) * (34 + (j % 3) * 12);
      disc(c, r * Math.cos(a), r * Math.sin(a) - 20 * u, (1 - u) * 3.5 + 1, j % 3 ? gold : mint);
    }
    c.translate(0, -9 - 53 * u);
    c.scale(1.1 - 0.5 * u, 1.1 - 0.5 * u);
    const note = new Path2D('M0 6V-15Q15 -11 13 1Q10 -6 4 -6V8C4 18 -15 18 -13 9Q-12 3 0 6Z');
    c.strokeStyle = ink;
    c.lineWidth = 4;
    c.stroke(note);
    c.fillStyle = '#ffec95';
    c.fill(note);
    c.restore();
  }
}

export function drawLoomStatus(c: C, game: Theater, tick: number, time: number, visible = 1200, offset = 0) {
  const stage = game.level.concert;
  if (stage?.kind !== 'loom') return;
  const { performance: p, actor } = game.history[tick];
  if (!p) return;
  const target = cueIndex(stage, p);
  const portrait = visible < 1199;
  const x = portrait ? offset + 148 : c.canvas.clientWidth < 890 ? 850 : 600;
  const y = portrait ? 100 : 35;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (time) collected(c, game, tick);
  c.translate(x, y);
  // Leave the landing silhouette visible on tight portrait crops.
  if (portrait && Math.abs(actor.x - x) < 155 && actor.y < y + 94) c.globalAlpha = 0.35;
  tile(c, -130, -21, 260, 42, 18, '#10152ef0');
  c.font = 'bold 20px "Microsoft YaHei",sans-serif';
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  for (let i = 0; i < 2; i++) {
    const dx = -108 + i * 116;
    const complete = i < p.note;
    const active = i === target;
    const tint = complete ? mint : active ? gold : '#a8afca';
    tile(c, dx - 17, -16, 89, 32, 13, tint + (complete ? '20' : active ? '2c' : '0a'));
    disc(c, dx, 0, 11, tint);
    if (complete) check(c, dx, 0);
    else {
      disc(c, dx, 0, 8, ink);
      if (active) disc(c, dx, 0, 4.4 + 0.7 * Math.cos(time * 4), gold);
    }
    c.fillStyle = tint;
    c.fillText(i ? '长弦' : '短弦', dx + 40, 1);
  }
  c.beginPath();
  c.moveTo(-29, 0);
  c.lineTo(-16, 0);
  c.moveTo(-21, -5);
  c.lineTo(-16, 0);
  c.lineTo(-21, 5);
  c.lineWidth = 2.4;
  c.strokeStyle = '#ced9f0';
  c.stroke();
  c.fillStyle = p.note === stage.notes.length ? mint : '#ffefd1';
  c.fillText(p.note + '/' + stage.notes.length, 103, 1);
  c.restore();
}
