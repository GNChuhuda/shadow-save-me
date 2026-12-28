import type { Point } from './levels';

type C = CanvasRenderingContext2D;
export const colors = ['#ffae42', '#55e9d0', '#cf9dff'];
export const cream = '#fff1bc';
const dark = '#191632';
const tau = 2 * Math.PI;

export function oval(c: C, x: number, y: number, w: number, h: number, fill: string, edge = '', line = 2) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, tau);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = line;
    c.stroke();
  }
}

function shape(c: C, d: string, ink: string, stroke = '', width = 2) {
  const p = new Path2D(d);
  if (ink) {
    c.fillStyle = ink;
    c.fill(p);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(p);
  }
}

export function line(c: C, a: Point, b: Point, ink: string, w: number) {
  c.beginPath();
  c.moveTo(...a);
  c.lineTo(...b);
  c.lineWidth = w;
  c.strokeStyle = ink;
  c.stroke();
}

export function halo(c: C, p: Point, r: number, ink: string) {
  const g = c.createRadialGradient(...p, 0, ...p, r);
  g.addColorStop(0, ink);
  g.addColorStop(1, ink.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r);
}

export function jewel(c: C, x: number, y: number, r: number, ink = cream) {
  c.save();
  c.translate(x, y);
  c.scale(r / 10, r / 10);
  shape(c, 'M0 -14 Q2 -2 11 0 Q2 2 0 14 Q-2 2 -11 0 Q-2 -2 0 -14Z', ink);
  c.restore();
}

export function star(c: C, p: Point, t: number, lit: boolean) {
  c.save();
  c.translate(p[0], p[1] + 2 * Math.sin(2 * t));
  halo(c, [0, 0], lit ? 56 : 35, lit ? '#ffffb8' : '#ffbe52cf');
  c.rotate(0.1 * Math.sin(3 * t));
  shape(c, 'M0-19L6-7L19-5L10 4L12 17L0 11L-12 17L-10 4L-19-5L-6-7Z', '#ffcf58', '#673e53', 3);
  shape(c, 'M0-15V0L-9 12L-7 3L-15-4L-4-5Z', '#fff6ab');
  jewel(c, 0, 0, 5);
  if (lit) jewel(c, 17, -16, 6);
  c.restore();
}

export function anchor(c: C, p: Point, t: number) {
  c.save();
  c.translate(...p);
  oval(c, 0, 1, 14, 6, '#422335', cream, 2.6);
  c.rotate(-0.24);
  shape(c, 'M-3 1L-6-33H6L3 1L0 6Z', cream, '#57324a', 2);
  halo(c, [0, -39], 29 + 5 * Math.sin(t * 3), '#ffce63b3');
  shape(c, 'M0-59L16-40L0-22L-16-40Z', '#ffb634', '#4b2545', 3);
  shape(c, 'M0-54L11-40L0-27L-11-40Z', '#fff3af');
  shape(c, 'M0-49L6-40L0-32L-6-40Z', '#e37834');
  c.restore();
}

export function traveler(c: C, goal: Point, night: boolean, t: number, won: boolean, depth: number) {
  c.save();
  c.translate(goal[0], goal[1]);
  c.translate(0, Math.min(0, 32 * (1 - depth)));
  const rim = night ? '#9996d5' : '#fdc28a';
  // A cantilevered stone cornice or a wooden jetty, with a lit landing.
  shape(c, 'M-30-35L95-35V20L46 52L-42 40Z', '#30254d63');
  for (const dx of [-13, 59]) {
    c.fillStyle = night ? '#373367' : '#542c49';
    c.fillRect(dx, -75, 19, 84);
    c.fillStyle = night ? '#565388' : '#85515a';
    c.fillRect(dx, -75, 6, 79);
  }
  shape(c, 'M-51-46V-62L-9-97L120-97V-46Z', night ? '#423766' : '#572e43');
  shape(c, 'M-51-61L-9-97H128V-61Z', night ? '#9089b7' : '#af5c4f', rim, 3);
  for (let k = 0; k < 7; k++)
    line(c, [-31 + k * 22, -61], [10 + k * 22, -96], night ? '#716ea1' : '#804051', 2);
  line(c, [-50, -61], [96, -61], cream, 3);
  for (const dx of [-39, 77]) {
    c.fillStyle = dark;
    c.fillRect(dx, -80, 10, 28);
    oval(c, dx + 5, -80, 6, 3, rim);
  }
  shape(c, 'M10-72L-18-39L-30-3L15 4L28-43L24-73Z', '#211c40b5');
  c.save();
  c.translate(0, Math.max(0, 32 * (depth - 1)));
  c.scale(1, depth);
  halo(c, [0, 0], 59, '#ffdd6c88');
  oval(c, 0, 0, night ? 62 : 79, night ? 27 : 31, '#31223e', cream, 3);
  oval(c, 0, 0, 42, 16, '#4c344b', '#e7a55c');
  c.restore();
  c.save();
  c.translate(11, -76);
  oval(c, 0, 0, 34, 7, '#382438ab');
  shape(c, 'M-14 1L-11-33L-18-23L-23-26L-13-51H11L21-28L16-26L10-31L12 0H1L0-17L-3 1Z', dark);
  shape(c, 'M-18-20L-14-49L7-52L16-20L-4-24Z', '#92424a');
  shape(c, 'M-18-20L-14-49L-7-47L-9-23Z', '#ffc06d');
  oval(c, 0, -61, 15, 16, dark);
  shape(c, 'M-15-65H7L6-53L-11-51Z', '#e39864');
  oval(c, -9, -59, 1.7, 2.6, dark);
  shape(c, 'M-28-70Q-20-65-15-72L-12-84L9-86L16-72Q21-68 27-73L24-66H-25Z', '#4b2643', dark, 2);
  shape(c, 'M-13-75L14-76L15-71H-15Z', '#ffae42');
  c.beginPath();
  c.moveTo(-12, -50);
  c.quadraticCurveTo(12, -44, 25, -53);
  c.lineTo(43, -52 + Math.sin(5 * t) * 4);
  c.lineTo(31, -45);
  c.lineTo(13, -43);
  c.lineTo(-12, -46);
  c.fillStyle = cream;
  c.fill();
  c.restore();
  if (!won) {
    const y = -188 + 4 * Math.sin(t * 3);
    halo(c, [9, y], 29, '#ffe687e3');
    shape(c, 'M9 ' + (y - 12) + 'l11 12 -11 12 -11 -12Z', cream, '#5c3255', 2);
    jewel(c, 9, y, 6, '#df792f');
  }
  c.restore();
}

export function sprite(c: C, p: Point, t: number, air: number, scale: number) {
  c.save();
  c.translate(...p);
  oval(c, 0, 4, 32, 8, '#0e102cba');
  c.scale(scale, scale * (1 + Math.sin(t * 3) * 0.035 + air * 0.13));
  shape(
    c,
    'M-23 3Q-17-10-19-23Q-18-32-26-43Q-11-42-6-36Q-1-38 6-37L14-47L17-30Q25-21 21-11L26 2Q18-4 12 2Q6 10 0 4Q-8-1-11 4Q-17 7-23 3Z',
    '#13132d',
    '#fff3c8',
    3.2
  );
  shape(c, 'M-19-38Q-6-32 2-34Q-14-30-14-14Z', '#53436e');
  for (const x of [-3, 10]) oval(c, x, -20, 3.4, t && t % 4.7 < 0.12 ? 1 : 6, '#fff4b2');
  shape(c, 'M-17-8L-32-14L-45-10L-36-6L-40-2L-25-5L-17-3Z', '#ff9163', '#45213f', 1.6);
  c.restore();
}
