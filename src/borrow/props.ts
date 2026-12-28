type C = CanvasRenderingContext2D;
type Phase = 'stalk' | 'aim' | 'dash' | 'rest' | 'stun';

const ink = '#201735';
const ivory = '#fff4c8';
const tau = 2 * Math.PI;

// All paths are fixed in the part's own space. Animate joints with transforms
// so we can reuse the same geometry even on high-refresh phone displays.
const paths = new Map<string, Path2D>();
function paint(c: C, d: string, fill: string, edge = '', width = 1.6) {
  let path = paths.get(d);
  if (!path) {
    path = new Path2D(d);
    paths.set(d, path);
  }
  if (fill) {
    c.fillStyle = fill;
    c.fill(path);
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke(path);
  }
}

function oval(c: C, x: number, y: number, w: number, h: number, fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, tau);
  c.fill();
}

function glow(c: C, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function glint(c: C, x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  paint(c, 'M0-6Q1-1 5 0Q1 1 0 6Q-1 1-5 0Q-1-1 0-6Z', '#fffad8');
  c.restore();
}

/** Bird is centred on the shoulder. Its two wings fold at different points in the stroke. */
export function bird(c: C, t: number, sun=false): void {
  const beat = 7.4 * t;
  c.save();
  c.lineJoin = 'round';
  glow(c, 0, -2, 22, '#fff7cb68');
  c.save();
  c.rotate(0.08 * Math.sin(beat - 0.6));
  paint(c, 'M-4-2L-24-8L-14 0L-23 8L-2 3Z', '#cabee3', '#524476', 1.7);
  paint(c, 'M-4-2L-24-8L-11 0L-23 8L-3 2L-9 0Z', '#fff3ce');
  c.restore();
  c.save();
  c.scale(1, 0.68 + 0.32 * Math.cos(beat - 0.32));
  paint(c, 'M6 1Q4-12-19-18L-12-10L-16-11L-6 1Z', sun?'#d95924':'#e1d7f4', '#514475', 1.5);
  paint(c, 'M6 1Q4-12-19-18L-12-12L-3-7Z', sun?'#ffc332':'#fffbe9');
  c.restore();
  paint(c, 'M-15 0L-2-4L5-4Q11-11 17-3L22-2L15 1Q7 10-15 0Z', sun?'#ffad25':'#fffcdf', '#453964', 1.8);
  if(sun)paint(c,'M10-6L0-16L2-10L-7-14L2-4Z','#ffba2c','#7c3741',1.1);
  paint(c, 'M5-4Q11-11 17-3L6-1L0-2Z', '#463d71');
  paint(c, 'M16-4L23-2L15 0Z', '#ffb95e');
  oval(c, 12, -4, 1.2, 1.2, ivory);
  paint(c, 'M7-1L15 0L9 3Z', '#f17d56');
  c.scale(1, 0.61 + 0.39 * Math.cos(beat));
  paint(c, 'M-7 0L-19 12L-13 11L-18 18Q3 12 7 0', '#eee8ff', '#62537e', 1.5);
  paint(c, 'M-5 4L-18 18Q3 12 7 0L4 2Q0 8-7 10Z', sun?'#ffcb37':'#ffedb9');
  paint(c, 'M-8 4L-15 10L-6 7L-10 12L1 5Z', sun?'#e06a1b':'#b8a9d1');
  c.restore();
}

/** The shadow pin is a separate object so the scarf can trail in either direction. */
export function anchor(c: C, t: number): void {
  c.save();
  c.lineJoin = 'round';
  oval(c, 0, 0, 7, 2.4, '#ffc262');
  oval(c, 0, 0, 5.4, 1.5, '#582641');
  c.rotate(0.16);
  glow(c, 0, -18, 16 + 2 * Math.sin(5 * t), '#ffaf58c4');
  paint(c, 'M-2-16L0 1L2-16Z', ivory, '#5c2439', 2.5);
  paint(c, 'M-2-16L0 1L2-16Z', ivory);
  const cap = 'M-7-25L-4-21V-17L-8-13H8L4-17V-21L7-25Z';
  paint(c, cap, '#ec8533', '#562544', 3.7);
  paint(c, cap, '#ec8533', '#fff3a9');
  paint(c, 'M-4-22L0-23V-14L-5-14L-3-18Z', '#ffbe47');
  glint(c, 2, -23, 0.56 + 0.16 * Math.sin(5 * t));
  c.restore();
}

export function sprite(c: C, t: number, air: number): void {
  c.save();
  c.lineJoin = 'round';
  oval(c, 0, 1, 18 - 6 * air, 5 - 2 * air, '#14112e99');
  c.scale(1 + 0.16 * air, 1 + Math.sin(3.4 * t) * 0.04 - 0.08 * air);
  c.save();
  c.translate(-10, -4);
  c.rotate(0.3 * Math.sin(3 * t));
  paint(c, 'M0-2Q-9 0-7-10Q-16 2 0 3', ink, ivory);
  c.restore();
  const body = 'M-14 0Q-10-8-13-15Q-15-21-14-28L-6-23Q1-25 6-23L14-29L13-15Q12-8 15 0Q9-3 6 1Q-1 4-5 0L-14 0Z';
  paint(c, body, '#15142f', air > 0 ? '#9bffeb' : ivory, 2.2);
  paint(c, 'M-12-25L-7-21Q-11-17-10-12Z', '#564578');
  paint(c, 'M-11-10Q-7-7 3-7L-9-5Z', '#e56540');
  c.save();
  c.translate(-10, -8);
  c.rotate(0.18 * Math.sin(5 * t) + 0.22 * air);
  paint(c, 'M0 0L-6 2L-15-2L-13 2L-16 5L-7 6L1 3Z', '#ff8954', '#ffdeb1', 1.1);
  c.restore();
  const blink = t % 4.8 > 4.67;
  for (const x of [-2.3, 6]) oval(c, x, -14, 1.8, blink ? 0.7 : 3.4, '#fff6b7');
  c.restore();
}

function foxMask(c: C, hot: boolean, tired: boolean) {
  paint(c, 'M-15-17L-19-37L-6-30H7L19-38L16-19L19-15L4-6L-16-14L-12-16Z', hot ? '#ff6828' : '#e84936', '#ffdda0', 2);
  paint(c, 'M-17-34L-9-29L-14-26ZM16-34L10-29L15-27Z', '#8f1e43');
  paint(c, 'M-14-26L-5-30H7L15-26L3-24Z', '#ff9345');
  paint(c, 'M-16-14L-10-19L0-16L3-20L7-16L14-21L19-15L4-6Z', '#ffe4b8');
  paint(c, 'M-13-19L-7-14L-9-14L-13-16ZM16-19L12-14L17-16Z', '#b32745');
  paint(c, 'M3-29L6-25L3-21L0-25Z', '#fff098');
  if (tired) {
    paint(c, 'M-9-19L-4-17L0-18M7-18L10-17L14-20', '', ink, 1.7);
  } else {
    paint(c, 'M-11-24L1-20L-5-17Z M15-25L7-20L12-18Z', '#491731');
    if (hot) paint(c, 'M-6-21L-3-20L-5-19ZM11-21L13-22L12-20Z', '#fff493');
  }
  paint(c, 'M1-12H7L4-9Z', '#461833');
}

function wolfMask(c: C, hot: boolean, tired: boolean) {
  paint(c, 'M-13-21L-15-39L-5-31L0-34L7-30L14-38L15-24L20-17L16-17L18-11L12-13L8-6L-2-8L-10-5L-10-11L-19-9L-16-16L-22-15Z', hot ? '#9b6af8' : '#7664c7', '#f3deff', 2);
  paint(c, 'M-12-34L-8-29L-11-26ZM12-33L9-29L13-28Z', '#392351');
  paint(c, 'M-12-24L-3-29L4-26L9-29L15-24L14-17L6-12L-5-17Z', '#3d295f');
  paint(c, 'M-18-16L-11-17L-6-14L3-15L8-20L12-15L17-14L11-8L0-9L-5-6L-7-11L-15-9L-11-14Z', '#dacfff');
  paint(c, 'M-4-30L1-33L3-29L10-31L4-22Z', '#f4e9ff');
  paint(c, 'M-14-21L-6-18L-10-13ZM13-15L16-22L17-18Z', '#bfa1ff');
  if (tired) {
    paint(c, 'M-7-20L-3-19L1-20M9-19L13-20', '', '#cafcff');
  } else {
    paint(c, 'M-9-24L2-20L-4-18ZM14-24L8-20L12-18Z', '#8ffff5');
  }
  paint(c, 'M4-14L14-15L11-11H8Z M1-11L9-9L8-7L3-8Z', '#231d49');
  paint(c, 'M3-11L6-10L4-7Z', '#fffadc');
}

function ward(c: C, t: number) {
  c.save();
  c.translate(0, Math.sin(2.6 * t));
  const rim = 'M-28-37L0-49L28-37V-17Q27 4 0 13Q-27 4-28-17Z';
  paint(c, rim, '#a0ceff28', '#503379ad', 4);
  paint(c, rim, '', '#fbf0ff', 2.1);
  paint(c, 'M-24-34L0-44L24-34M-23-9Q-17 2 0 8Q17 2 23-9', '', '#aeecff', 1.5);
  paint(c, 'M-28-37L0-49L-18-15L-27-10Z', '#ffefff40');
  glint(c, 23, -35, 0.92 + 0.2 * Math.cos(5 * t));
  glint(c, -17, 3, 0.7);
  c.restore();
}

/** Feet stay registered with the ground as the hunter gathers for a dash. */
export function hunter(c: C, kind: 'fox' | 'wolf', t: number, phase: Phase, shield: boolean): void {
  const fox = kind === 'fox';
  const hot = phase === 'aim' || phase === 'dash';
  const leap = phase === 'dash';
  const tired = phase === 'rest' || phase === 'stun';
  const rim = fox ? '#ffb078' : '#dcbcff';
  c.save();
  c.lineCap = c.lineJoin = 'round';
  oval(c, 0, 1, 21, 6, '#1a102d8c');
  glow(c, 1, -14, hot ? 37 : 29, fox ? '#ff5d2d8a' : '#bb76ff96');
  c.save();
  if (leap) c.transform(1.16, 0, -0.26, 0.78, 0, -4);
  else if (phase === 'aim') c.scale(1.06, 0.88 + Math.sin(12 * t) * 0.02);
  else c.scale(1, (tired ? 0.84 : 1) + 0.032 * Math.sin(4.4 * t));

  c.save();
  c.translate(-6, -6);
  c.rotate((leap ? -0.62 : tired ? -0.35 : 0) + 0.17 * Math.sin(t * (hot ? 9 : 3)));
  if (fox) {
    paint(c, 'M4 2Q-18 6-22-9Q-27-23-35-23Q-12-31-10-15Q-9-6 1-6Z', '#c02941', rim, 1.8);
    paint(c, 'M-35-23Q-24-20-22-9L-18-13L-12-11L-15-18L-10-18Q-17-31-35-23Z', '#ffe5ad');
    paint(c, 'M-22-10Q-14 0-4-2Q-18 4-22-10', '#ff7f35');
  } else {
    paint(c, 'M2 1Q-16 6-23-4L-21 0L-33-11L-24-10L-28-16Q-20-11-16-14Q-8-7 1-6Z', '#58439f', rim);
    paint(c, 'M-33-11L-24-10L-28-16L-17-10L-20-7L-15-3L-23-4L-21 0Z', '#cdc1ff');
  }
  c.restore();
  paint(c, 'M-13 1L-10-19H10L15 1H9L3-7L-5 1Z', fox ? '#7a2342' : '#3d2661', rim, 1.5);
  paint(c, 'M-10-12L4-3L12-11Z', fox ? '#ff9342' : '#afa7f6');
  if (fox) foxMask(c, hot, tired);
  else wolfMask(c, hot, tired);
  c.restore();
  if (phase === 'stun') {
    for (let i = 0; i < 3; i++) {
      const a = 5 * t + (i * tau) / 3;
      glint(c, 15 * Math.cos(a), -38 + 4 * Math.sin(a), 0.84);
    }
  }
  if (shield) ward(c, t);
  c.restore();
}
