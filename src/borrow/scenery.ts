import type { BorrowLevel } from './levels';

export interface Arena {
  w: number;
  h: number;
  x: number;
  y: number;
  rx: number;
  ry: number;
  z: number;
  level: BorrowLevel['number'];
}

type C = CanvasRenderingContext2D;
type Ink = string | CanvasGradient;
type Roll = () => number;
const { cos, sin, PI } = Math;
const tau = PI * 2;

function gradient(c: C, y: number, bottom: number, ...inks: string[]) {
  const g = c.createLinearGradient(0, y, 0, bottom);
  inks.forEach((ink, i) => g.addColorStop(i / (inks.length - 1), ink));
  return g;
}

function fill(c: C, color: Ink, x: number, y: number, w: number, h: number) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

function path(c: C, color: Ink, d: string, width = 0) {
  const p = new Path2D(d);
  if (width) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke(p);
  } else {
    c.fillStyle = color;
    c.fill(p);
  }
}

function oval(c: C, ink: Ink, x: number, y: number, rx: number, ry = rx, width = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, tau);
  if (width) {
    c.lineWidth = width;
    c.strokeStyle = ink;
    c.stroke();
  } else {
    c.fillStyle = ink;
    c.fill();
  }
}

function glow(c: C, color: string, x: number, y: number, r: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  fill(c, g, x - r, y - r, 2 * r, 2 * r);
}

function sky(c: C, a: Arena, roll: Roll) {
  const { w, h } = a;
  const dusk = a.level === 24;
  const night = a.level === 22 || dusk;
  const colors = dusk ? ['#151637', '#41326a', '#9e517e', '#ffb798'] : night
    ? ['#121d4e', '#323981', '#378bb2', '#91dfdf']
    : ['#874678', '#eb7787', '#ffb07a', '#ffe5a6'];
  fill(c, gradient(c, 0, h * .355, ...colors), 0, 0, w, .36 * h);
  const r = Math.min(h * (night ? .079 : .094), w * .1);
  const x = w * (night ? .465 : .537);
  const y = h * (night ? .118 : .142);
  if (night) {
    for (let i = 0; i < 133; i++) {
      oval(c, '#faf6ce98', roll() * w, roll() * h * .263, .25 + .65 * roll());
    }
  }
  glow(c, dusk ? '#ff746bcd' : night ? '#5cdce990' : '#ffb75de6', x, y, r * 4.2);
  oval(c, night ? '#9edbff1c' : '#ffbe6c41', x, y, r * 1.52);
  oval(c, night ? '#acfdff1e' : '#fff19533', x, y, r * 1.12);
  const disc = dusk ? ['#ffeac8', '#ffa69d', '#ff6378'] : night ? ['#ffffe4', '#d1efff', '#92eaff'] : ['#fffee4', '#fff3b7', '#ffcb70'];
  oval(c, gradient(c, y - r, y + r, ...disc), x, y, r);
  if (dusk) {
    // A dark disc leaves a thin rose crescent above the shrine.
    oval(c, '#382653', x + r * .19, y - r * .12, r * .89);
    oval(c, '#ffbf9e92', x, y, r * 1.3, r * 1.3, .9);
  } else if (night) {
    for (const [dx, dy, size] of [[.36, -.43, .2], [.07, -.63, .08], [.52, -.12, .055], [-.42, .35, .11]]) {
      oval(c, '#74acdb33', x + dx * r, y + dy * r, r * size);
    }
    oval(c, '#f6fcff', x, y, r, r, .85);
  }
  for (let i = 0; i < 19; i++) {
    const cx = w * roll();
    const cy = h * (.06 + roll() * .18);
    oval(c, night ? '#92ceff29' : '#ffdfaa6b', cx, cy, w * (.01 + .083 * roll()), h * (.001 + .002 * roll()));
  }
  // Successive ridges leave the sky open behind the bird at the top of the ring.
  c.save();
  c.scale(w / 1000, h / 600);
  path(c, dusk ? '#70436e' : night ? '#5472ab' : '#d97878',
    'M0 68L67 103L94 99L168 148L211 109L253 139L271 133L350 177L450 190L586 166L682 101L704 110L742 86L825 129L945 72L1000 91V215H0Z');
  path(c, dusk ? '#c67989' : night ? '#70b6cb' : '#ffb17c',
    'M0 68L43 111L67 103ZM211 109L230 145L253 139ZM682 101L656 139L586 166ZM742 86L729 116L704 110ZM945 72L898 124L825 129Z');
  path(c, dusk ? '#50376b' : night ? '#384b87' : '#a95671',
    'M0 100L65 105L124 145L181 135L241 153L286 151L395 192L603 180L728 138L768 147L798 129L853 154L964 100L1000 112V215H0Z');
  path(c, dusk ? '#35285e' : night ? '#323b71' : '#7b4362',
    'M0 125L73 158L112 150L133 166L197 170L302 194L415 214L733 206L755 175L833 179L886 154L910 165L991 117L1000 115V215H0Z');
  fill(c, gradient(c, 118, 215, '#fccdac00', dusk ? '#fc7f76a6' : night ? '#89fff2a6' : '#ffbb8999'), 0, 118, 1000, 97);
  c.restore();
}

// Each storey has a sunlit rim, a swept eave and a shaded wooden gallery.
function pagoda(c: C, x: number, y: number, size: number, tiers: number, night: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  const ink = night ? '#151f4a' : '#462542';
  const side = night ? '#354476' : '#983f5c';
  const edge = night ? '#66b4cc' : '#f6986b';
  for (let i = 0; i < tiers; i++) {
    fill(c, ink, -16, -22, 32, 23);
    fill(c, side, -15, -22, 23, 22);
    for (let j = -2; j <= 2; j++) {
      fill(c, j > 1 ? '#ff916a' : '#ffd985', 5.5 * j - 1.5, -13, 3, 7);
    }
    path(c, ink, 'M-20-2H20L18 1H-18ZM-23-6H23V-4H-23Z');
    for (let j = -3; j <= 3; j++) fill(c, ink, j * 6 - .55, -7, 1.1, 6);
    path(c, ink, 'M-32-23Q-27-17-10-26L0-36L10-26Q26-17 32-23L24-15H-24Z');
    path(c, side, 'M-27-20Q-12-22 0-33L-9-21L-4-17H-21Z');
    path(c, edge, 'M-32-23Q-27-17-10-26L0-36L10-26Q26-17 32-23', 1.2);
    for (const dx of [-27, 27]) {
      fill(c, ink, dx - .55, -19, 1.1, 6);
      oval(c, '#ffaf6f', dx, -13, 1, 1.8);
    }
    c.translate(0, -22);
    c.scale(.86, .945);
  }
  fill(c, ink, -1.3, -33, 2.6, 22);
  path(c, ink, 'M-5-17L0-26L5-17Z');
  oval(c, '#ffe8af', 0, -33, 1.6);
  c.restore();
}

function village(c: C, a: Arena, roll: Roll) {
  const { w, h } = a;
  const night = a.level === 22 || a.level === 24;
  const k = Math.min(h / 400, w / 484);
  const shore = .355 * h;
  for (let row = 0; row < 2; row++) {
    let x = -20 * k;
    while (x < w) {
      const span = k * (10 + roll() * 18 + row * 6);
      const rise = (7 + 15 * roll() + 11 * (1 - row)) * k;
      const y = shore - rise;
      const roof = night ? (row ? '#182250' : '#303666') : (row ? '#4f2e4d' : '#84405e');
      fill(c, roof, x, y, span, rise + 1);
      fill(c, night ? '#3d4172' : '#b44e65', x + 2, y, .6 * span, rise);
      path(c, roof, `M${x - 2} ${y - 3}q${span * .25} 2 ${span * .53} ${-.29 * span}l${span * .57} ${.29 * span + 3}h${-span * 1.1}Z`);
      for (let j = 0; j < 3; j++) {
        fill(c, roll() > .3 ? '#ffd58b' : roof, x + span * (.16 + .22 * j), y + 2 * k, k * 1.8, k * 3);
      }
      x += Math.max(1, span - 1);
    }
  }
  pagoda(c, .095 * w, shore, k * .61, night ? 4 : 3, night);
  pagoda(c, .897 * w, shore, k * .69, night ? 3 : 4, night);
  pagoda(c, (night ? .796 : .186) * w, shore, k * .41, 4, night);
  fill(c, night ? '#0b193c' : '#562d48', 0, shore - k, w, k * 2);
  const water = a.level === 24 ? ['#935481', '#3b3161', '#211535'] : night ? ['#38759a', '#313d76', '#181b44'] : ['#ffac87', '#9f5476', '#442648'];
  fill(c, gradient(c, shore, h, ...water), 0, shore, w, h - shore);
  for (let i = 0; i < 420; i++) {
    const d = roll() ** 1.7;
    const x = roll() * w;
    if (x > w * .21 && x < w * .79) continue;
    const warm = Math.abs(Math.min(x, w - x) / w - .097) < .02 + d * .035;
    const ink = warm ? '#ffb3629e' : (i % 2 ? '#ede0ff50' : '#4c2d624a');
    oval(c, ink, x, shore + (h - shore) * d, (3 + 13 * roll()) * k, (.45 + .4 * d) * k);
  }
}

// The temples are painted once. Passing mist reuses the same small silhouettes.
let billow: Path2D | undefined;
function cloud(c: C, x: number, y: number, w: number, h: number, ink: string) {
  billow ??= new Path2D('M-125 2Q-112-1-78-4Q-75-12-62-11Q-49-28-32-15Q-21-16-12-9Q-10-18 9-16Q28-32 46-14Q67-15 69-6Q109-2 125 2Q49 7 11 5Q-26 12-125 2Z');
  c.save();
  c.translate(x, y);
  c.scale(w / 250, h / 32);
  c.fillStyle = ink;
  c.fill(billow);
  c.restore();
}

function cloudTemple(c: C, a: Arena, roll: Roll) {
  const { w, h } = a;
  const k = Math.min(h / 600, w / 770);
  fill(c, gradient(c, 0, h, '#204f85', '#7fc7cd', '#fee9c3', '#d58b71', '#453860'), 0, 0, w, h);
  const x = w * .513, y = h * .143, r = Math.min(h * .086, w * .087);
  glow(c, '#ffe394f2', x, y, r * 4.2);
  for (const factor of [1.12, 1.42, 1.51]) oval(c, '#fff9bd9e', x, y, factor * r, factor * r, .9);
  oval(c, gradient(c, y - r, y + r, '#fff8c3', '#ffda6d', '#ffab54'), x, y, r);
  c.save();
  c.translate(x, y);
  for (let i = 0; i < 24; i++) {
    c.rotate(tau / 24);
    fill(c, '#fffad18c', r * 1.18, -.5, r * (i % 3 ? .07 : .18), 1);
  }
  c.restore();
  for (let i = 0; i < 23; i++) {
    const d = .02 + roll() * .19;
    oval(c, '#fff4c273', w * roll(), h * d, w * (.01 + roll() * .085), h * (.0007 + roll() * .0015));
  }
  c.save();
  c.scale(w / 1000, h / 600);
  path(c, '#5288a0', 'M0 128L58 96L81 107L148 92L171 105L224 82L354 140L488 170L678 136L743 102L805 121L905 71L953 89L988 72L1000 85V221H0Z');
  path(c, '#99c6c1', 'M148 92L135 108L91 115ZM224 82L234 109L288 110ZM743 102L714 145L655 152ZM905 71L870 126L787 141Z');
  path(c, '#436890', 'M0 101L58 110L133 151L195 133L284 158L338 180L739 163L798 150L867 148L922 119L1000 113V218H0Z');
  fill(c, gradient(c, 84, 220, '#fff7b900', '#c7e5dd93', '#ffd58b'), 0, 84, 1000, 136);
  c.restore();
  for (const [side, height] of [[.10, .33], [.29, .29], [.70, .322], [.91, .316]]) {
    cloud(c, w * side, h * height, w * .41, h * .083, '#fff5cbdd');
  }
  for (const side of [-1, 1]) {
    const tx = x + side * w * .34;
    const ty = h * (side === -1 ? .329 : .30);
    c.save();
    c.translate(tx, ty);
    c.scale(k * side, k);
    path(c, '#2d415f', 'M-66-5L-49 27L-32 32L-25 68L-10 46L15 98L27 32L49 26L58 10L72-9Z');
    path(c, '#637e84', 'M-66-5L-49 27L-32 32L-28 9L-10 46L-6 2L36 12L58 10L72-9Z');
    path(c, '#ffbd67', 'M-72-12L73-15L68-7L-64-6Z');
    pagoda(c, 38, -10, .51, 3, true);
    pagoda(c, -39, -10, .62, 2, true);
    pagoda(c, 0, -11, side === -1 ? .95 : .79, 4, true);
    c.restore();
    glow(c, '#ffd4707d', tx, ty - 12 * k, 59 * k);
    for (let i = 0; i < 10; i++) {
      cloud(c, w * (.5 + side * (.33 + roll() * .22)), h * (.349 + i * .068), w * (.2 + .42 * roll()),
        h * (.055 + .06 * roll()), i < 3 ? '#fff0cacf' : i < 6 ? '#ffcd9fac' : '#70476998');
    }
  }
}

function edge(c: C, a: Arena, depth: number) {
  const { x, y, rx, ry } = a;
  c.beginPath();
  for (let j = 0; j < 28; j++) {
    const angle = tau * j / 28;
    c.lineTo(x + 1.157 * rx * cos(angle), y + depth + 1.157 * ry * sin(angle));
  }
  c.closePath();
}

function roof(c: C, a: Arena, roll: Roll) {
  const { x, y, w, rx, ry, z } = a;
  const night = a.level === 22 || a.level === 24;
  const bright = a.level === 23 ? '#ffe9a4' : a.level === 24 ? '#ffae9e' : night ? '#9ce0ea' : '#ffbe82';
  const trim = a.level === 23 ? '#ae7d51' : night ? '#52679b' : '#a76378';
  const rim = Math.min(13 * z, a.h * .038);
  // Stacked fascia, tiled top and inset circular flight path.
  for (const [offset, ink] of [[1, '#161630'], [.78, trim], [.68, '#332747'], [.35, trim], [.28, '#211d40']] as const) {
    edge(c, a, rim * offset);
    c.fillStyle = ink;
    c.fill();
  }
  edge(c, a, 0);
  c.strokeStyle = bright;
  c.lineWidth = z * 3;
  c.stroke();
  c.save();
  c.clip();
  const colors = a.level === 23 ? ['#598b99', '#3c617d', '#302d58'] :
    a.level === 24 ? ['#55456e', '#392d56', '#26214b'] :
      night ? ['#51689d', '#323d72', '#252556'] : ['#ae7793', '#784e76', '#463459'];
  fill(c, gradient(c, y - ry, y + ry, ...colors), 0, 0, w, a.h);
  const dx = rx / 6;
  const dy = ry / 6;
  for (let row = -7; row <= 7; row++) {
    const py = y + dy * row;
    for (let col = -7 + Math.abs(row % 2); col <= 7; col += 2) {
      const px = x + dx * col;
      c.save();
      c.translate(px, py);
      const tile = `M${-dx} 0L0 ${-dy}L${dx} 0`;
      path(c, roll() > .45 ? '#fff3e40a' : '#1811370b', tile + `L0 ${dy}Z`);
      path(c, '#271e4b4d', tile, 1.4 * z);
      path(c, '#efc6ff23', `M0 ${-dy + 1.4 * z}L${dx} ${1.4 * z}`, z);
      if (row % 2 && col % 4 === 0) {
        c.scale(dx / 40, dy / 20);
        path(c, '#f1d0d838', 'M-6 0L0-2.8L6 0L0 2.8Z');
      }
      c.restore();
    }
  }
  glow(c, night ? '#90faff20' : '#ffb97830', x, y - ry * .49, rx);
  c.restore();
  c.save();
  c.translate(x, y);
  c.scale(rx / 200, ry / 200);
  // Chased petals on the tiles use the same projection as the actors' shadows.
  for (let i = 0; i < 12; i++) {
    path(c, '#ffe4dc0a', 'M0-8Q-31-57 0-95Q31-57 0-8');
    path(c, '#ffefd824', 'M0-8Q-31-57 0-95Q31-57 0-8', 1.2);
    c.rotate(tau / 12);
  }
  oval(c, '#ffe9d035', 0, 0, 25, 25, 1);
  oval(c, '#ffe9d02d', 0, 0, 155, 155, 1);
  c.restore();
  const thickness = Math.min(12 * z, ry * .125);
  oval(c, '#21173fcc', x, y, rx, ry, thickness);
  oval(c, bright + 'ad', x, y, rx, ry, 1.15 * z);
  oval(c, bright + '75', x, y, .9 * rx, .9 * ry, z);
  oval(c, bright + '75', x, y, 1.105 * rx, 1.105 * ry, z);
  for (let i = 0; i < 56; i++) {
    const dx = cos(tau * i / 56) * rx;
    const dy = sin(tau * i / 56) * ry;
    const p = i % 7 ? 1.09 : 1.135;
    path(c, bright, `M${x + dx * 1.061} ${y + dy * 1.061}L${x + dx * p} ${y + dy * p}`, i % 7 ? .85 * z : 2 * z);
  }
}

function foreground(c: C, a: Arena) {
  const { w, h } = a;
  const night = a.level === 22 || a.level === 24;
  const ink = night ? '#111334' : '#2e1b38';
  const edge = night ? '#45457a' : '#8e4a66';
  for (const side of [1, -1]) {
    c.save();
    c.translate(side === 1 ? 0 : w, h);
    c.scale(side * w / 1000, h / 600);
    path(c, ink, 'M0-100Q86-20 244 0H0Z');
    path(c, edge, 'M0-100Q86-20 244 0L222 0Q84-14 0-87Z');
    path(c, night ? '#80c6da' : '#ffc18f', 'M0-100Q86-20 244 0', 2);
    for (let j = 0; j < 6; j++) {
      path(c, edge, `M${j * 23} ${-76 + j * 18.5 - j * j * .95}l-55 60`, 2);
    }
    c.restore();
  }
}

// The relay stages sit above a bank of clouds. The bridge is projected with
// the landscape, but the sun, moon and flanking gates keep their proportions.
function cloudBridge(c: C, a: Arena, roll: Roll) {
  const { w, h, x } = a;
  const moon = a.level === 26;
  const k = Math.min(h / 600, w / 805);
  const sky = moon
    ? ['#0d1940', '#23568b', '#34a4b4', '#8ef0ce']
    : ['#5f385e', '#c65b62', '#ff9c54', '#ffe5a0'];
  fill(c, gradient(c, 0, .31 * h, ...sky), 0, 0, w, h);
  const haze = moon ? ['#8ef0ce', '#285c91', '#171940'] : ['#ffe5a0', '#df7474', '#4d244e'];
  fill(c, gradient(c, .31 * h, h, ...haze), 0, .31 * h, w, h);
  const r = Math.min(h * .086, w * .089);
  const y = h * .148;
  const sheen = moon ? '#aafdf3' : '#fff2a3';
  for (let i = 0; i < (moon ? 120 : 36); i++) {
    oval(c, sheen + '94', roll() * w, roll() * h * .225, k * (.4 + 1.1 * roll()));
  }
  glow(c, moon ? '#7cfaffc0' : '#ffab38ee', x, y, 3.6 * r);
  oval(c, sheen + '8a', x, y, 1.23 * r, 1.23 * r, .94);
  oval(c, sheen + '36', x, y, 1.58 * r, 1.58 * r, .94);
  const disc = moon ? ['#fffbe4', '#b6ffeb', '#78dff5'] : ['#fffce6', '#fff8ac', '#ffad3e'];
  oval(c, gradient(c, y - r, y + r, ...disc), x, y, r);
  if (moon) {
    for (const [dx, dy, d] of [[-.61, -.19, .24], [-.44, -.51, .093], [.45, .42, .19], [.68, .1, .084]]) {
      oval(c, '#75b5ca38', x + dx * r, y + dy * r, d * r);
    }
  } else {
    // Long, sunlit wisps slice through the setting disc.
    for (let i = 0; i < 11; i++) {
      oval(c, '#ff9d5569', x + (roll() - .5) * 3 * r, y + r * (.08 + .095 * i), r * (1 + roll()), k);
    }
  }
  c.save();
  c.scale(w / 1000, h / 600);
  path(c, moon ? '#3b7a9a' : '#e27b59',
    'M0 77Q36 94 95 122L143 101L231 151L255 126L296 150L314 142L384 169L541 195L735 123L743 138L823 96L878 128L981 75L1000 80V230H0Z');
  path(c, moon ? '#24507f' : '#a64e60',
    'M0 92L47 122L117 173L179 142L251 186L412 207L703 205L766 168L793 174L880 120L936 147L1000 91V230H0Z');
  fill(c, gradient(c, 127, 213, haze[0] + '00', haze[0]), 0, 127, 1000, 109);
  c.restore();
  for (const side of [-1, 1]) {
    const ink = moon ? '#16234e' : '#562440';
    const wood = moon ? '#376494' : '#9a3f4b';
    c.save();
    c.translate(x + side * w * .358, h * .283);
    c.scale(-side * k, k);
    // Narrow, backlit arches support a high gallery on either side.
    for (let i = -3; i <= 5; i++) {
      c.save();
      c.translate(62 * i, 0);
      path(c, ink, 'M-32-5H32V120H24V46Q23 13 0 12Q-23 13-24 46V120H-32Z');
      path(c, wood, 'M-24 120V46Q-22 12 0 12Q-13 14-17 46V120Z');
      path(c, ink, 'M-32-13H32V-10H-32ZM-32-11H-28V-3H-32ZM-2-11H2V-3H-2Z');
      fill(c, sheen, -32, -14, 64, 1);
      oval(c, sheen, 0, 3, 2);
      c.restore();
    }
    fill(c, gradient(c, 34, 115, haze[0] + '00', haze[0]), -218, 34, 560, 88);
    for (const dx of [-28, 28]) {
      fill(c, ink, dx - 4, -73, 8, 71);
      fill(c, wood, dx - 2, -65, 3, 54);
      fill(c, sheen, dx - 5, -24, 10, 2);
      fill(c, ink, dx - 7, -16, 14, 14);
    }
    path(c, ink, 'M-41-48H41V-43H-41ZM-47-67Q0-53 47-67L40-56Q0-45-40-56Z');
    path(c, sheen, 'M-47-67Q0-53 47-67', 1.6);
    path(c, wood, 'M-36-57Q0-47 36-57L31-52Q0-43-31-52Z');
    if (!moon) {
      path(c, ink, 'M-53-64Q-34-63-19-83H19Q34-63 53-64L43-58H-43Z');
      path(c, wood, 'M-45-63Q-20-65-16-81H16L29-63Z');
      path(c, sheen, 'M-53-64Q-34-63-19-83H19Q34-63 53-64', 1.6);
    }
    for (const dx of [-40, 40]) {
      fill(c, ink, dx - .65, -55, 1.3, 17);
      fill(c, ink, dx - 3, -38, 6, 14);
      glow(c, moon ? '#77f7ff96' : '#ff9c3791', dx, -31, 16);
      oval(c, sheen, dx, -31, 4, 6);
    }
    fill(c, ink, -8, -53, 16, 21);
    path(c, sheen, 'M0-47L4-42L0-37L-4-42Z');
    c.restore();
    for (let i = 0; i < 16; i++) {
      cloud(c, x + side * w * (.36 + .23 * roll()), h * (.334 + i * .047),
        w * (.26 + .4 * roll()), h * (.053 + .063 * roll()), haze[i < 5 ? 0 : i < 10 ? 1 : 2] + 'ba');
    }
  }
}

// The cloths follow the slope of each cord above the workshop.
function silks(c: C, w: number, h: number) {
  c.save();
  c.scale(w / 1000, h / 600);
  path(c, '#642c4b', 'M-8 50Q142 158 334 98', 3);
  path(c, '#ffdbb1', 'M-8 48Q142 156 334 96', 1.5);
  fill(c, '#642c4b', 331, 86, 6, 107);
  fill(c, '#a8425c', 331, 104, 3, 89);
  path(c, '#ffdda4', 'M327 98H341M327 102H341', 1.8);
  path(c, '#97284f', 'M334 76L340 85L334 94L328 85Z');
  path(c, '#ffe2af', 'M334 80L337 85L334 90L331 85Z');
  for (let i = 0; i < 6; i++) {
    const t = .06 + .124 * i;
    const x = -8 + 362 * t + 61 * t * t;
    const y = 50 + 260 * t - 244 * t * t;
    const length = [143, 104, 121, 84, 95, 68][i];
    const pink = i % 2 === 0;
    c.save();
    c.translate(x, y);
    c.transform(1, (260 - 488 * t) / (362 + 122 * t), -.12, 1, 0, 0);
    c.scale(.94, length / 100);
    const silk = 'M0-2H36Q30 36 38 100L21 95L2 100Q-3 47 0-2Z';
    path(c, pink ? gradient(c, 0, 99, '#9f3155', '#fc735c') : gradient(c, 0, 99, '#372b66', '#934b95'), silk);
    path(c, '#ffd4a7', 'M0 2H36M2 87L21 82L37 87M2 91L21 86L37 91', 1.4);
    path(c, '#ffe8bb', 'M17 27L29 50L17 73L5 50Z', 1.6);
    path(c, '#ffcd93', 'M17 41L23 50L17 59L11 50Z');
    path(c, '#ffecba27', 'M4 0H15Q10 39 14 96L6 98Z');
    c.restore();
  }
  c.restore();
}

function weaveSky(c: C, a: Arena, roll: Roll) {
  const { w, h, x } = a;
  const night = a.level === 28;
  const mist = night ? '#9194e2' : '#ffdfac';
  const sky = night ? ['#070e33', '#293d88', '#5f89d0'] : ['#95538a', '#f39595', '#ffbf8e'];
  const water = night ? ['#394981', '#171836', '#10112d'] : ['#cd6974', '#79375d', '#291b40'];
  fill(c, gradient(c, 0, .32 * h, ...sky, mist), 0, 0, w, h);
  fill(c, gradient(c, .32 * h, h, mist, ...water), 0, .32 * h, w, h);
  const r = Math.min(h * .066, w * .074);
  const y = h * .156;
  if (night) {
    for (let i = 0; i < 160; i++) {
      const px = roll() * w;
      const py = roll() * .227 * h;
      const size = (.2 + roll() * .93) * a.z;
      oval(c, '#e1f3ffbe', px, py, size);
      if (i % 11 === 0) {
        oval(c, '#b2c8fb90', px, py, .54 * size, 5 * size);
        oval(c, '#b2c8fb90', px, py, 3 * size, .54 * size);
      }
    }
    glow(c, '#82dbff', x, y, 3.7 * r);
    oval(c, '#d6faff37', x, y, 1.58 * r, 1.58 * r, 1);
    oval(c, '#d2eaff66', x, y, 1.26 * r, 1.26 * r, 1);
    oval(c, '#edfbff', x, y, r);
    oval(c, gradient(c, y - r, y + r, '#101338', '#384383'), x + .058 * r, y - .04 * r, .968 * r);
    glow(c, '#ffffffcd', x - .68 * r, y + .68 * r, r * .6);
  } else {
    glow(c, '#ffce75', x, y, 3.6 * r);
    oval(c, gradient(c, y - r, y + r, '#fffbe2', '#ffe19f'), x, y, r * 1.14);
    for (let i = 0; i < 17; i++) {
      cloud(c, roll() * w, roll() * h * .23, w * (.08 + .28 * roll()), h * .014, '#ffebbe64');
    }
  }
  c.save();
  c.scale(w / 1000, h / 600);
  path(c, night ? '#405c9e' : '#e28783',
    'M0 69L62 119L92 106L131 140L254 84L257 104L308 146L354 126L427 158L624 148L704 93L765 145L835 100L881 122L1000 70V204H0Z');
  path(c, night ? '#273568' : '#ad5173',
    'M0 112L76 134L131 105L208 165L249 135L281 144L300 124L415 185L667 165L765 111L802 141L919 94L955 128L1000 101V204H0Z');
  fill(c, gradient(c, 125, 196, mist + '00', mist), 0, 125, 1000, 82);
  c.restore();
  const scale = Math.min(h / 600, w / 786);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(x + side * w / 2, 0);
    c.scale(-side, 1);
    if (night) {
      // The city wall recedes behind towers of different heights.
      fill(c, '#171e49', 0, .312 * h, .42 * w, .104 * h);
      for (let i = 0; i < 26; i++) {
        const px = i * .016 * w;
        fill(c, '#171e49', px, .3 * h, .009 * w, .016 * h);
        fill(c, '#efae8c', px, .34 * h, .003 * w, .008 * h);
      }
      pagoda(c, .26 * w, .316 * h, scale * .84, side < 0 ? 3 : 2, true);
      pagoda(c, .111 * w, .316 * h, scale * 1.18, side < 0 ? 4 : 5, true);
    } else {
      pagoda(c, .16 * w, .392 * h, scale * 1.31, 2, false);
      silks(c, w, h);
    }
    for (let i = 0; i < 14; i++) {
      cloud(c, .19 * w * roll(), h * ((night ? .409 : .367) + i * .05),
        w * (.31 + .39 * roll()), h * (.058 + .057 * roll()), (i < 2 ? mist : water[i < 6 ? 0 : i < 9 ? 1 : 2]) + 'cc');
    }
    c.restore();
  }
}

const daisPalette = {
  25: { vein: '#ffdb8b', rim: '#a75b52', glaze: ['#754164', '#463058', '#252143'] },
  26: { vein: '#92f8ed', rim: '#287088', glaze: ['#215170', '#222f5d', '#1c2046'] },
  27: { vein: '#ffb99f', rim: '#a14466', glaze: ['#663c68', '#3e305a', '#262044'] },
  28: { vein: '#a1bdea', rim: '#485898', glaze: ['#293968', '#1c2651', '#151635'] },
};

// Use the actual track ellipse so the luminous grooves sit under both birds.
function dais(c: C, a: Arena, level: keyof typeof daisPalette) {
  const { x, y, rx, ry, z } = a;
  const { vein, rim, glaze } = daisPalette[level];
  const moon = level === 26;
  const depth = Math.min(15 * z, ry * .1);
  for (const [d, color] of [[1, '#16142c'], [.8, rim], [.73, '#191534'], [.29, rim]] as const) {
    oval(c, color, x, y + d * depth, 1.151 * rx, 1.151 * ry);
  }
  c.save();
  c.translate(x, y);
  c.scale(rx / 200, ry / 200);
  oval(c, gradient(c, -200, 213, ...glaze), 0, 0, 230);
  oval(c, '#11172dcc', 0, 0, 213, 213, 32);
  oval(c, vein, 0, 0, 230, 230, 1.7);
  oval(c, vein + 'b6', 0, 0, 201, 201, 1.5);
  oval(c, vein + '47', 0, 0, 191, 191, 1.2);
  if (level === 27 || level === 28) {
    const night = level === 28;
    // The taut woven border contrasts with the subdued embroidery underfoot.
    for (let i = 0; i < 32; i++) {
      path(c, vein + '94', night ? 'M-21-213H-10V-224H9V-215H-2V-219M9-213H21' :
        'M-21-223L0-209L21-223M-21-209L0-223L21-209', 1.4);
      path(c, vein, night ? 'M-3-208L0-212L3-208Z' : 'M-3-216L0-219L3-216L0-213Z');
      c.rotate(tau / 32);
    }
    for (let i = 0; i < 8; i++) {
      const motif = night ? 'M0-17Q-18-138 46-153L64-168L52-136Q21-121 0-17Z' :
        'M0-12Q-3-63-51-121L0-170L51-121Q3-63 0-12Z';
      path(c, vein + '09', motif);
      path(c, vein + '18', motif, 1);
      c.rotate(tau / 8);
    }
    c.restore();
    return;
  }
  for (let i = 0; i < 24; i++) {
    path(c, vein + '22', 'M0-207L17-217L0-226L-17-217Z');
    path(c, vein + 'a9', moon ? 'M-26-211Q-8-211-5-224L0-218L5-224Q8-211 26-211' : 'M-26-211L0-224L26-211', 1.35);
    path(c, vein, moon ? 'M-6-216L0-213L6-216L0-208Z' : 'M0-221L4-216L0-212L-4-216Z');
    c.rotate(tau / 24);
  }
  // Opposing feather and tail silhouettes chased into the stone.
  for (let i = 0; i < 8; i++) {
    const curl = moon ? 'M0-33Q-12-82 58-133Q4-98 0-33Z' : 'M0-33Q-11-88 45-128L38-92L32-107Q8-81 0-33Z';
    path(c, vein + '0b', curl);
    path(c, vein + '16', curl, 1);
    c.rotate(tau / 8);
  }
  for (const d of [28, 153, 158]) oval(c, vein + '1b', 0, 0, d, d, 1);
  c.restore();
}

const altarDepth = (a: Arena) => Math.min(16 * a.z, .11 * a.ry);

// The large, cut-stone facets are baked into the back canvas once per resize.
// Their grooves stay low contrast inside the circle used by the combat preview.
function obsidian(c: C, a: Arena, roll: Roll) {
  const { w, h, x, y, rx, ry } = a;
  const rim = a.level === 29 ? '#d9b1ff' : '#ffd491';
  const depth = altarDepth(a);
  fill(c, '#101028', 0, 0, w, h);
  for (const [d, color] of [[1, '#0a081d'], [.84, '#614a80'], [.78, '#15132f'], [.26, '#a491b2']] as const) {
    oval(c, color, x, y + d * depth, 1.15 * rx, 1.15 * ry);
  }
  c.save();
  c.translate(x, y);
  c.scale(rx / 200, ry / 200);
  oval(c, gradient(c, -230, 230, '#382d5e', '#1e1b3e', '#110e28'), 0, 0, 230);
  for (let i = 0; i < 24; i++) {
    c.rotate(tau / 24);
    const r = 88 + roll() * 65;
    path(c, i % 2 ? '#ada1ff08' : '#0d062b31', `M0 0L-27-199L0 -${r}L27-199Z`);
    path(c, '#e3ddff14', `M-26-196L0 -${r}L26-196`, .6);
  }
  for (const r of [48, 152, 155, 186]) oval(c, '#d5c1ff16', 0, 0, r, r, 1);
  oval(c, '#0d0928', 0, 0, 214, 214, 31);
  for (let i = 0; i < 32; i++) {
    c.rotate(tau / 32);
    path(c, i % 2 ? '#302452' : '#1e1739', 'M-21-226L-18-205L0-200L18-205L21-226L0-230Z');
    path(c, rim + '60', 'M-20-224L0-209L20-224M-10-208L0-204L10-208', 1.1);
    path(c, rim, i % 4 ? 'M-3-220L0-223L3-220L0-217Z' : 'M-8-223L0-213L8-223L0-220Z');
  }
  for (const r of [200, 230]) oval(c, rim + 'b0', 0, 0, r, r, 1.5);
  c.restore();
}

// Zenith, penumbra, horizon, abyss, glints. The last row is the restored dawn.
const heavens = [
  ['#100b2e', '#542e82', '#d783fa', '#2e1a59', '#f3baff'],
  ['#251532', '#953d54', '#ffc376', '#512047', '#ffdd96'],
  ['#070922', '#172458', '#5979da', '#141439', '#94cdff'],
  ['#240b36', '#661d58', '#ef5c74', '#3d1340', '#ffd0d1'],
  ['#538ed9', '#ffbb9c', '#fff8be', '#b6799e', '#fff7bd'],
];

function heavensAt(phase: number, transition: number, ending: number) {
  const p = ending > 0 ? 3 : phase;
  const k = ending > 0 ? ending : p > 0 && p < 3 ? transition : 0;
  if (k <= 0) return heavens[p];
  return heavens[p].map((rgb, i) => {
    let color = '#';
    for (const n of [1, 3, 5]) {
      const from = parseInt(rgb.slice(n, n + 2), 16);
      const to = parseInt(heavens[p + 1][i].slice(n, n + 2), 16);
      color += Math.round(from + (to - from) * k).toString(16).padStart(2, '0');
    }
    return color;
  });
}

const abyssShapes = new Map<string, Path2D>();
function mineral(c: C, color: string, d: string, width = 0) {
  let p = abyssShapes.get(d);
  if (!p) {
    p = new Path2D(d);
    abyssShapes.set(d, p);
  }
  if (width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(p);
  } else {
    c.fillStyle = color;
    c.fill(p);
  }
}

function splinters(c: C, a: Arena, t: number, glint: string, fracture: number) {
  // Large suspended monoliths and a more distant belt of chips drift independently.
  for (let i = 0; i < 22; i++) {
    const k = i * 3.89;
    const side = i % 2 ? -1 : 1;
    const r = Math.min(a.h, a.w) * (i < 4 ? .048 : .005 + .013 * (.5 + .5 * cos(k)));
    const x = a.x + side * a.w * (.35 + .135 * sin(k) + .015 * sin(.7 * t + i));
    const y = a.h * ((i < 4 ? .24 + .055 * i : .12 + .29 * (1 + cos(k * 2.7))) + .022 * sin(t + k));
    c.save();
    c.translate(x, y);
    c.rotate(.26 * side + .15 * cos(k + t * .67) + fracture * .28 * sin(k));
    c.scale(r * side, r);
    mineral(c, '#100b2a', 'M-.68-.74L.03-1.12L.62-.78L.5.18L-.17.96L-.56.35Z');
    mineral(c, '#453571', 'M-.68-.74L.03-1.12L.62-.78L-.11-.55Z');
    mineral(c, '#302250', 'M-.68-.74L-.11-.55L-.17.96L-.56.35Z');
    mineral(c, glint + 'c2', 'M.62-.78L-.11-.55L-.68-.74L-.56.35', .045);
    mineral(c, glint, 'M-.57-.58L-.25-.29L-.26.14Z');
    c.restore();
  }
}

export function eclipseSky(
  c: C, a: Arena, t: number, phase: number, transition: number, ending: number
): void {
  if (phase === 0) ending = 0;
  const { x, y, w, h, rx, ry, z } = a;
  const [top, haze, horizon, abyss, glint] = heavensAt(phase, transition, ending);
  const fracture = (phase === 3 ? 1 : phase === 2 ? transition : 0) * (1 - ending);
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.moveTo(x - rx * 1.15, y);
  c.ellipse(x, y, 1.15 * rx, 1.15 * ry, 0, PI, tau);
  c.ellipse(x, y + altarDepth(a), 1.15 * rx, 1.15 * ry, 0, 0, PI);
  c.closePath();
  c.clip('evenodd');
  fill(c, gradient(c, 0, .32 * h, top, haze, horizon), 0, 0, w, h);
  fill(c, gradient(c, .32 * h, .88 * h, horizon, abyss, top), 0, h * .32, w, h);
  glow(c, glint + 'b6', x, .155 * h, .25 * w);
  c.globalAlpha = 1 - ending;
  for (let i = 0; i < 74; i++) {
    const u = (i * .61803) % 1;
    const v = ((i * .3141) % 1) * .45;
    const r = z * (.62 + .32 * sin(i + 2 * t));
    oval(c, '#fff5eecc', u * w, v * h, r, r * (i % 8 ? 1 : 4));
    if (!(i % 8)) oval(c, '#ebfeffcc', u * w, v * h, r * 3, r);
  }
  c.save();
  c.scale(w / 1000, h / 600);
  // Leave the sky directly behind the eye open. Cracks fan outwards, away from the board.
  if (fracture) {
    const crack = 'M381 99L301 77L226 82L156 33L93 25L63-2M156 33L181 12L175-4M226 82L87 89L12 142L-4 140M620 74L694 47L823 70L955 1M823 70L862 89L921 87L1000 144M921 87L953 84L1000 61M694 47L735-2';
    c.globalAlpha = fracture;
    mineral(c, '#34094799', 'M301 77L226 82L156 33ZM694 47L862 89L823 70ZM921 87L1000 144L950 90Z');
    mineral(c, '#52caff61', crack, 6);
    mineral(c, '#d6fcff', crack, 1.35);
  }
  for (const side of [-1, 1]) {
    c.save();
    if (side > 0) { c.translate(1000, 0); c.scale(-1, 1); }
    c.globalAlpha = .39;
    mineral(c, abyss, 'M0 132L67 147L78 102L109 176L167 149L232 188L277 128L288 154L386 165V294H0Z');
    c.globalAlpha = .91 - ending * .25;
    mineral(c, top, 'M0 139L43 171L32 227L73 193L102 224L139 199L187 236V600H0Z');
    mineral(c, haze, 'M0 139L43 171L32 227L16 320L23 206ZM73 193L102 224L42 333Z');
    mineral(c, glint + '85', 'M0 139L43 171L32 227M102 224L73 193L49 212', 1.8);
    c.restore();
  }
  c.restore();
  if (ending < 1) splinters(c, a, t, glint, fracture);
  c.globalAlpha = ending;
  if (ending) {
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? 1 : -1;
      cloud(c, x + side * w * (.4 + .03 * cos(i + t * .34)), h * (.15 + i * .042),
        w * (.25 + .12 * cos(i)), h * .036, '#fff3ceac');
    }
  }
  c.restore();
  c.save();
  if (ending > 0) {
    c.save();
    c.translate(x, h * .15);
    c.scale(w, h);
    c.rotate(.06 * sin(t * .8));
    c.globalAlpha = ending;
    mineral(c, '#fff4b234', 'M0 0L-1 .14L-1 .32ZM0 0L-.84 .56L-.66 .62ZM0 0L1 .36L1 .27ZM0 0L.78 .83L.91 .68Z');
    c.restore();
  }
  c.translate(x, y);
  c.scale(rx, ry);
  c.beginPath();
  c.arc(0, 0, 1.15, 0, tau);
  c.clip();
  c.translate(.035 * sin(.7 * t), -1.12);
  c.scale(.88 + ending * .34, 1.82);
  c.globalAlpha = .3 + .055 * sin(1.6 * t) + .5 * ending;
  glow(c, haze, 0, 0, 1);
  glow(c, glint + '94', 0, 0, .58);
  c.restore();
}

export function paintScenery(c: C, a: Arena) {
  let seed = a.level;
  const roll = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  if (a.level === 29 || a.level === 30) {
    obsidian(c, a, roll);
    c.restore();
    return;
  }
  if (a.level === 25 || a.level === 26 || a.level === 27 || a.level === 28) {
    if (a.level === 27 || a.level === 28) weaveSky(c, a, roll);
    else cloudBridge(c, a, roll);
    dais(c, a, a.level);
    c.restore();
    return;
  }
  if (a.level === 23) cloudTemple(c, a, roll);
  else {
    sky(c, a, roll);
    village(c, a, roll);
  }
  roof(c, a, roll);
  if (a.level !== 23) foreground(c, a);
  c.restore();
}

function skyLantern(c: C, x: number, y: number, scale: number, phase: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.rotate(.14 * sin(phase));
  glow(c, '#ff793999', 0, 0, 16 + 3 * sin(phase * 2));
  path(c, '#ff9155', 'M-5-4L-2-7H3L5-4L3 4H-3Z');
  path(c, '#fff5ab', 'M-3 3L-1-6H2L3 3Z');
  fill(c, '#a54c56', -3, 4, 6, 1);
  c.restore();
}

let foxLight: Path2D | undefined;
function relayLight(c: C, a: Arena, t: number) {
  const { w, h, x, y, rx, ry, z } = a;
  const moon = a.level === 26;
  c.save();
  // Let the hanging lights drift behind the platform, away from the gold thread.
  c.beginPath();
  c.ellipse(x, y, 1.16 * rx, 1.16 * ry, 0, 0, tau);
  c.rect(0, 0, w, h);
  c.clip('evenodd');
  if (moon) {
    // Two ribbons of aurora. The lower hem is brightest, with a soft
    // falloff towards the sky. Vertices are shared by fill and highlight.
    for (let i = 0; i < 2; i++) {
      const ink = i ? '#9d93ff' : '#52f1d4';
      const ribbon = new Path2D();
      for (let j = 0; j <= 72; j++) {
        const u = j / 72;
        const wave = .044 * sin(9 * u + i * 2.3 + t * .28) + .014 * sin(22 * u - t * .21);
        ribbon.lineTo(w * u, h * (.11 + wave - i * .055));
      }
      c.strokeStyle = ink + '5d';
      c.lineWidth = z;
      c.stroke(ribbon);
      ribbon.lineTo(w, 0);
      ribbon.lineTo(0, 0);
      c.fillStyle = gradient(c, 0, h * .15, ink + '00', ink + '34', ink + '72');
      c.fill(ribbon);
    }
  }
  for (let i = 0; i < 7; i++) {
    const drift = (i * .418 + t * (.007 + i * .001)) % 1;
    cloud(c, (drift * 1.58 - .29) * w, (.178 + i * .031) * h,
      w * (.24 + i * .046), h * (.017 + i * .004), moon ? '#9eefff43' : '#ffe5ae6f');
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const phase = .87 * t + j * 4.1 + side;
      const u = (j * .387 + t * .022 + side * .081 + 1) % 1;
      const px = x + side * w * (.19 + .3 * ((j * 3) % 8) / 7) + z * 9 * sin(phase);
      const py = h * (.42 - .45 * u);
      const size = (.48 + .19 * (j % 4)) * z;
      c.globalAlpha = Math.min(1, u * 8, (1 - u) * 9);
      if (moon) {
        foxLight ??= new Path2D('M0 4Q-7 1-3-5Q0-7-1-15Q4-10 3-3L5-6Q7 2 0 4Z');
        c.save();
        c.translate(px, py);
        c.rotate(.28 * sin(phase * 2));
        c.scale(size, size);
        glow(c, '#58eeffcc', 0, 0, 20);
        c.fillStyle = '#5ff1fc';
        c.fill(foxLight);
        oval(c, '#efffff', 0, 0, 2.4, 3.5);
        c.restore();
      } else skyLantern(c, px, py, size, phase);
    }
  }
  c.restore();
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  c.beginPath();
  c.arc(0, 0, 1.15, 0, tau);
  c.clip();
  // Small shifts in the reflected sky follow the overhead light, keeping
  // the playing surface dark enough for the pass and interception markers.
  c.translate(.26 * sin(.24 * t), -.98);
  c.rotate(.13 * sin(.34 * t));
  c.scale(.47, 1.64);
  glow(c, moon ? '#5eefff42' : '#ffa44756', 0, 0, 1);
  c.restore();
}

let kite: Path2D | undefined;
let kitePanels: Path2D | undefined;
function weaveLight(c: C, a: Arena, t: number) {
  const { w, h, x, y, rx, ry } = a;
  const night = a.level === 28;
  c.save();
  c.beginPath();
  c.ellipse(x, y, rx * 1.16, ry * 1.16, 0, 0, tau);
  c.rect(0, 0, w, h);
  c.clip('evenodd');
  // Keep all moving streaks clear of the two lines players control.
  if (night) {
    for (let i = 0; i < 3; i++) {
      const f = (t * .16 + i * .33) % 1;
      if (f > .36) continue;
      const px = w * (.36 + i * .31 - .63 * f);
      const py = h * (.056 + .48 * f);
      c.globalAlpha = sin(PI * f / .36) * .78;
      const tail = c.createLinearGradient(px, py, px + .123 * w, py - .094 * h);
      tail.addColorStop(0, '#eef8ff');
      tail.addColorStop(1, '#7bbdff00');
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px + .123 * w, py - .094 * h);
      c.strokeStyle = tail;
      c.lineWidth = a.z * 1.5;
      c.stroke();
      glow(c, '#a9e4ffcc', px, py, 10 * a.z);
      oval(c, '#fff', px, py, 1.5 * a.z);
    }
    c.globalAlpha = 1;
  } else {
    kite ??= new Path2D('M0-20L18-5L0 16L-18-5Z');
    kitePanels ??= new Path2D('M0-17L16-5H0V13L-15-5H0Z');
    for (const side of [-1, 1]) {
      const phase = t * .85 + side;
      const size = Math.min(h / 600, w / 745) * (side > 0 ? 1 : .68);
      c.save();
      c.translate(x + w * (side * .13 + .013 * sin(phase)), h * (.119 + .024 * cos(phase)));
      c.scale(size * side, size);
      c.rotate(.25 + .16 * sin(phase));
      const sway = sin(phase * 2) * 6;
      c.beginPath();
      c.moveTo(0, 6);
      c.quadraticCurveTo(-19, 19, sway, 29);
      c.quadraticCurveTo(2 * sway + 19, 39, sway - 7, 51);
      c.strokeStyle = '#b53350';
      c.lineWidth = 2.8;
      c.stroke();
      c.fillStyle = '#fff3ce';
      c.fill(kite);
      c.fillStyle = '#a73353';
      c.fill(kitePanels);
      c.restore();
    }
  }
  for (let i = 0; i < 5; i++) {
    const u = (i * .371 + t * (.009 + .002 * i)) % 1;
    cloud(c, (u * 1.52 - .26) * w, h * (.189 + .039 * i),
      w * (.24 + .045 * i), h * (.016 + i * .006), night ? '#abd3ff46' : '#ffeed477');
  }
  c.restore();
}

export function paintLight(c: C, a: Arena, t: number) {
  if (a.level === 29 || a.level === 30) return;
  if (a.level === 27 || a.level === 28) return weaveLight(c, a, t);
  if (a.level === 25 || a.level === 26) return relayLight(c, a, t);
  const { h, w, x, y, rx, ry, z } = a;
  const night = a.level === 22 || a.level === 24;
  c.save();
  if (a.level === 23 || a.level === 24) {
    c.save();
    edge(c, a, 0);
    c.rect(0, 0, w, h);
    c.clip('evenodd');
    // The cloud lanes wrap outside the visible sky and never obscure the track.
    for (let i = 0; i < 6; i++) {
      const u = (i * .394 + t * (.008 + .0015 * i)) % 1;
      cloud(c, w * (u * 1.48 - .24), h * (.084 + i * .029), w * (.21 + i * .038),
        h * (.019 + i * .004), night ? '#fa828843' : '#ffefb99b');
    }
    if (a.level === 23) {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const n = 1.8 * i + .29 * t + 2 * side;
          const x = w * (.5 + side * (.478 + .06 * sin(n)));
          const y = h * (.33 + i * .16 + .013 * cos(n));
          cloud(c, x, y, w * (i === 0 ? .48 : .33), h * .061, i < 3 ? '#ffefc68f' : '#ffcca465');
        }
      }
    }
    c.restore();
  }
  for (let i = 0; a.level !== 23 && i < 40; i++) {
    const d = (i * 17 % 41) / 41;
    const right = i % 2 === 1;
    const phase = t * 1.6 + i * 2.86;
    const px = w * (right ? .98 - d * .132 : .02 + d * .132) + 2 * sin(phase);
    const py = h * (.36 + (i * 13 % 37) * .014);
    if (Math.hypot((px - x) / rx, (py - y) / ry) < 1.22) continue;
    c.globalAlpha = .72 * (.5 + .5 * cos(phase)) ** 2;
    oval(c, night ? '#b6f6ff' : '#ffde97', px, py, (3 + i % 9) * z, .8 * z);
  }
  c.globalAlpha = 1;
  if (a.level === 22) {
    for (let j = 0; j < 9; j++) {
      const phase = t * .7 + j * 2.46;
      const py = (j * .381 - t * .016) % 1;
      const d = py < 0 ? py + 1 : py;
      const px = j % 2 ? .065 + .061 * (j % 5) : .925 - .039 * (j % 5);
      c.globalAlpha = Math.min(1, d * 8, 8 * (1 - d));
      skyLantern(c, w * px + z * 5 * sin(phase), h * (.01 + d * .25), (.33 + .26 * (j % 3)) * z, phase);
    }
    c.globalAlpha = 1;
  }
  // An animated shaft of sky light and softly occluding clouds. Clip them
  // together so the highlights end precisely at the far edge of the tiles.
  edge(c, a, 0);
  c.clip();
  c.translate(x, y);
  c.scale(rx, ry);
  c.save();
  c.translate(.18 * sin(.23 * t) - .18, -.77);
  c.rotate(.22 + .13 * sin(.17 * t));
  c.scale(.36, 1.65);
  glow(c, night ? '#93eaff36' : '#ffd78049', 0, 0, 1);
  c.restore();
  for (let i = 0; i < 2; i++) {
    c.save();
    c.translate(.72 * sin(.29 * t + i * 3), .38 + .33 * cos(.22 * t + i * 4));
    c.rotate(-.53);
    c.scale(1.34, .29);
    glow(c, night ? '#11154f5a' : '#2c174b55', 0, 0, 1);
    c.restore();
  }
  c.restore();
}
