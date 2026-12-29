import { glow, map, oval, spark, type C } from './art';
import { clamp, ease, tau } from './engine';
import type { Point } from './levels';
import type { Arena } from './scenery';

interface EclipsePose {
  phase: 0 | 1 | 2 | 3;
  armor: number;
  intro: number;
  transition: number;
  ending: number;
  attack: 'claw' | 'feather' | 'feint' | 'devour' | null;
  target: Point | null;
  strike: number;
}

const { cos, sin, PI } = Math;
const ink = '#0d0b21',
  gold = '#ffc365',
  sun = '#fff0ae';
const sides = [-1, 1];
const paths = new Map<string, Path2D>();
const flames = { claw: '#ff4934', devour: '#f50f36', feint: '#cf61ff', feather: '#b773ff' };

// Geometry is immutable. Only local transforms, light and opacity change per frame.
function paint(c: C, d: string, fill: string, rim = '', width = 1.5) {
  let p = paths.get(d);
  if (!p) {
    p = new Path2D(d);
    paths.set(d, p);
  }
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (rim) {
    c.strokeStyle = rim;
    c.lineWidth = width;
    c.stroke(p);
  }
}

// A single high-resolution strip holds both feather hues and the intact
// crown. These silhouettes repeat many times, with independent joint motion.
let strip: HTMLCanvasElement | undefined;
const violet = '#a98de7',
  copper = '#c48259';
function atlas() {
  if (strip) return strip;
  strip = document.createElement('canvas');
  strip.width = 960;
  strip.height = 680;
  const b = strip.getContext('2d')!;
  b.lineJoin = b.lineCap = 'round';
  b.scale(2, 2);
  b.save();
  b.translate(395, 85);
  crown(b, 0, 0);
  b.restore();
  for (let i = 0; i < 4; i++) {
    b.save();
    b.translate(41, 42 + i * 84);
    const edge = i < 2 ? copper : violet;
    paint(b, 'M-37-13Q34-56 118-25Q203 7 253-19Q214 38 124 31L149 41Q37 56-37-13Z', '#100e27', edge, 1.9);
    paint(
      b,
      'M21-21Q85-39 140-12Q187 6 235-10Q179 17 114-1L138 11Q66 0 21-21Z',
      i % 2 ? '#443563' : '#292044'
    );
    paint(b, 'M252-19Q195 28 122 17Q201 19 252-19Z', edge);
    b.restore();
  }
  return strip;
}

function crown(c: C, t: number, split: number) {
  for (let i = 0; i < 12; i++) {
    c.save();
    const drift = split * (9 + 9 * sin(i * 5 + 1) + 2.7 * sin(t * 1.5 + i));
    c.translate(0, -drift);
    c.rotate(split * sin(i * 2.6) * 0.19);
    paint(c, 'M-14-56Q-1-60 14-56L11-53L13-49Q0-52-14-49L-11-53Z', '#a44d28', gold, 1.2);
    paint(c, 'M-14-56Q0-60 14-56L10-54Q0-57-10-54Z', sun);
    paint(c, 'M-6-57L0-66L6-57L0-51Z', '#ed9d41', sun, 0.9);
    paint(c, 'M0-62L2-57L0-55L-2-57Z', ink);
    if (!(i % 3)) spark(c, [0, -70], 11, sun);
    c.restore();
    c.rotate(tau / 12);
  }
}

function wheel(c: C, t: number, split: number, dawn: number, eye: boolean) {
  const r = eye ? 47 : 58;
  glow(c, [0, 0], r * 2.2, eye ? '#b886ff8d' : '#ff8129bb');
  oval(c, [0, 0], r, r, '#190d27');
  c.save();
  c.rotate(t * 0.07);
  c.scale(r / 58, r / 58);
  if (split) crown(c, t, split);
  else c.drawImage(atlas(), 620, 0, 340, 340, -85, -85, 170, 170);
  c.restore();
  if (dawn <= 0) return;
  c.save();
  c.globalAlpha *= dawn;
  glow(c, [0, 0], 158, '#ffbe47');
  oval(c, [0, 0], 51, 51, '#ffef9e');
  oval(c, [0, 0], 46, 46, '#fffbe2');
  glow(c, [0, 0], 88, '#fffede');
  c.restore();
}

// Four pairs of flowing fox tails fan out behind the central plume.
function tails(c: C, t: number, spread: number, tone: string) {
  paint(c, 'M0-78Q17-52 5-29L0-15L-13-40Q-10-62 0-78Z', '#21162d', gold);
  paint(c, 'M0-77L6-55L0-62L-6-49Z', sun);
  for (const side of sides) {
    c.save();
    c.scale(side, 1);
    for (let j = 0; j < 4; j++) {
      c.save();
      c.translate(28 + 9 * j, 24 - j * 4);
      c.rotate(-0.28 + j * 0.3 + 0.048 * sin(1.9 * t + j * 1.2));
      const len = 0.74 + 0.21 * spread + (j % 2) * 0.12;
      c.scale(len, len);
      paint(
        c,
        'M-8-7Q-1-45 22-57Q60-74 54-99Q81-76 55-52L68-59Q54-35 28-35Q4-25-8-7Z',
        '#251a3f',
        '#cc8d67',
        1.2
      );
      paint(c, 'M4-26Q21-51 35-52Q56-56 61-74Q63-51 39-46L44-44Q17-42 4-26Z', '#684474');
      paint(c, 'M54-99Q78-77 55-52L58-65L42-56L48-67L26-60Q59-73 54-99Z', spread > 0.5 ? tone : gold);
      paint(c, 'M54-99Q65-81 53-73L53-78L43-71Q57-83 54-99Z', sun);
      c.restore();
    }
    c.restore();
  }
}

// Express the two pinions in separate horizontal and vertical scales. The
// outer primaries can sweep down the sides even on a narrow portrait screen.
function wings(c: C, a: Arena, t: number, spread: number, tone: string) {
  const edge = spread > 0.5 ? violet : copper;
  for (const side of sides) {
    c.save();
    c.translate(a.x, a.h * 0.159);
    c.scale((side * a.w) / 1000, a.h / 550);
    const lift = sin(t * 1.38) * 0.024;
    c.rotate(0.115 - spread * 0.187 + lift);
    c.scale(0.78 + spread * 0.2, 1);
    // Each primary pivots about the elbow, leaving daylight between tips.
    for (let i = 7; i >= 0; i--) {
      c.save();
      c.translate(236 - i * 11, -13 + i * 4);
      c.rotate(i * 0.112 + (1 - spread) * 0.17 + sin(1.7 * t - i * 0.34) * 0.034);
      c.scale(1.06 - 0.054 * i, 1);
      const row = (spread > 0.5 ? 2 : 0) + (i % 2);
      c.drawImage(atlas(), 0, 168 * row, 600, 168, -41, -42, 300, 84);
      if (i % 2 === 0) {
        paint(c, 'M155 8L196 5L181 11L207 7L180 16Z', tone);
        if (spread) {
          c.globalAlpha *= spread * (0.53 + 0.38 * sin(2.2 * t - i * 0.61));
          paint(c, 'M252-19Q217 26 149 28L185 21L159 21Q220 13 252-19Z', '#c89fff');
        }
      }
      c.restore();
    }
    paint(
      c,
      'M32 13Q109 15 175-40Q212-76 311-66L288-56Q342-49 378-71Q355-26 308-17L340-12L259 13L280 23Q173 5 78 79Z',
      '#120d27',
      edge,
      2
    );
    paint(c, 'M72 24Q139 0 183-43Q234-75 311-66Q245-60 207-32L229-30Q138-11 72 24Z', '#4f3c6a');
    paint(c, 'M112 33L230-28L208-11L249-17L219-5L265-1Q171 1 112 33Z', edge);
    paint(c, 'M180-20L244-55L329-37L250-12Z', '#3c294b', gold, 1.7);
    paint(c, 'M201-22L244-48L294-36L251-21Z', gold);
    paint(c, 'M225-27L246-43L274-35L250-26Z', tone, ink, 2);
    c.restore();
  }
}

function mask(c: C, t: number, tone: string, armor: number, split: number, look: number) {
  paint(c, 'M-51-28Q0-49 51-28L41 14L0 49L-41 14Z', ink);
  for (const side of sides) {
    c.save();
    c.scale(side, 1);
    // Black fox ears and the feathers underneath the detached cheek plates.
    paint(
      c,
      'M21-20L68-60L63-36L73-41L55-11L69-14L49 10L64 9L22 37L28 26L0 48V-32Z',
      '#19142e',
      '#ffd578',
      1.8
    );
    paint(c, 'M32-18L61-49L50-15L57-20L43-1Z', '#644171');
    paint(c, 'M40-20L61-49L50-22L52-32Z', tone);
    paint(c, 'M15 29L47 9L57 7L28 29L33 21Z', '#644171');
    c.save();
    c.translate(split * 33, split * 14);
    c.rotate(0.38 * split);
    paint(c, 'M3-17L52-25L37 9L14 35L3 31L7 15L0 3Z', '#bf6c2f', sun);
    paint(c, 'M8 13L38-8L33 10L11 32L15 23L5 26Z', '#ffe498');
    paint(c, 'M18 19L39 3L32 13L37 12L18 26Z', '#b03732');
    if (!armor || (armor < 2 && side > 0)) {
      paint(c, 'M33 14L23 13L26 19L14 24L17 31L8 33', '', ink, 3);
    }
    c.restore();
    c.save();
    c.translate(split * 24, split * -30);
    c.rotate(-0.36 * split);
    paint(c, 'M0-36L35-29L57-38L49-15L23-8L8 11L0 2Z', '#e39940', '#ffe59a', 2);
    paint(c, 'M0-34L33-26L52-35L31-16L23-18L8 1Z', '#fff0b4');
    paint(c, 'M0-32L23-25L11-23L8-11Z', '#c46d35');
    if (armor < 3 && (side < 0 || armor < 1)) {
      paint(c, 'M28-30L21-24L26-20L16-17L18-9L12-3', '', ink, 3.4);
      paint(c, 'M28-30L21-24L26-20L16-17L18-9L12-3', '', '#ff5d35', 1.1);
    }
    c.restore();
    paint(c, 'M3 5L21-10L51-16L40-6L43-6Q29 13 7 12Z', ink);
    glow(c, [25, 1], 21, tone + 'ca');
    paint(c, 'M9 6L24-4L40-9Q29 10 9 6Z', tone, '#fff0c0', 1.2);
    spark(c, [24 + side * look * 3, 0], 6.8, '#fffde4');
    paint(c, 'M33-3L78-14L38-1Z', tone + 'b6');
    c.restore();
  }
  paint(c, 'M-9 15L0 8L9 15L0 41Z', '#c96933', gold);
  paint(c, 'M-8 15L0 9L1 32Z', sun);
  paint(c, 'M0-50L12-28L0-8L-12-28Z', ink, gold, 2);
  paint(c, 'M0-43L7-28L0-16L-7-28Z', '#c12637', '#ff7c45');
  glow(c, [0, -28], 14 + 2 * sin(t * 3), '#ff372295');
  spark(c, [0, -30], 6, sun);
}

function sentinel(
  c: C,
  t: number,
  tone: string,
  look: number,
  open: number,
  armor: number,
  collapse: number
) {
  for (const side of sides) {
    c.save();
    c.scale(side, 1);
    c.translate(collapse * 49, collapse * collapse * 58);
    c.rotate(0.036 * sin(t * 1.2) + 0.42 * collapse);
    paint(c, 'M18-21Q66-4 125-34L100-8L110-10L78 15L81 19L40 32L0 14Z', '#16132c', gold);
    paint(c, 'M44-4L88-12L118-29L86-2L53 8L66-1Z', '#655283');
    paint(c, 'M42 17L85-4L70 8L99-3L64 17L69 29L42 21L32 41Z', '#2b1c46', '#b18fa7');
    paint(c, 'M44 29L55 15L51 25L68 16L41 51Z', '#21172e', '#d8a457');
    paint(c, 'M42 3L61 1L94-15L61 9Z', '#e3a951');
    paint(c, 'M0-34L32-22L73-23L47-6L14-12Z', '#6e3660', gold);
    if (armor < 2 || (side > 0 && armor < 3)) {
      const crack = 'M61-22L50-13L69-8L58-1L66 5L54 11L58 15L43 28L51 32';
      paint(c, crack, '', ink, 5);
      paint(c, crack, '', '#ff895e', 1.7);
      spark(c, [68, -8], 5, sun);
    }
    c.restore();
  }
  c.save();
  c.scale(1, 0.06 + 0.94 * open);
  paint(c, 'M-65 0Q0-61 65 0Q0 61-65 0Z', ink, '#ffd989', 3);
  paint(c, 'M-53 0Q0-49 53 0Q0 48-53 0Z', '#65256d', '#da89fc', 1.8);
  c.translate(look * 14, 0);
  glow(c, [0, 0], 52, tone + 'b3');
  oval(c, [0, 0], 22, 22, tone, '#fff3c1', 1.7);
  oval(c, [0, 0], 16, 16, '', '#ffe49c', 1.4);
  paint(c, 'M0-23Q-17 1 0 23Q17 1 0-23Z', ink);
  spark(c, [0, 0], 7, tone);
  oval(c, [-7, -11], 3, 3, '#fff');
  c.restore();
}

function shade(c: C, t: number, tone: string) {
  c.save();
  glow(c, [0, 0], 46 + 5 * sin(t * 4), '#ff182ed9');
  c.translate(0, 19 + 2 * sin(t * 2.6));
  for (const side of sides) {
    c.save();
    c.scale(side, 1);
    c.rotate(sin(3 * t) * 0.12);
    paint(c, 'M4-6Q22-17 40-16Q31-12 38-6Q27-11 17-6Q24-1 24 6L10 0Z', '#a81934', '#ff5048');
    c.restore();
  }
  paint(
    c,
    'M-20 2Q-13-8-16-22L-19-42L-6-34Q0-37 6-34L19-42L16-22Q13-7 20 2L8 0L2 4L-7 1Z',
    '#330b22',
    '#ff7663',
    2.4
  );
  paint(c, 'M-15-37L-9-33L-13-26ZM15-37L9-33L13-26ZM-11-9L9-12L-2-5Z', '#bb2a36');
  for (const dx of [-5, 5]) {
    glow(c, [dx, -21], 11, tone);
    oval(c, [dx, -21], 2.2, 4.8, '#fffbd8');
  }
  c.restore();
}

// Broken halves of the face orbit the much smaller shadow inside the ring.
function remains(c: C, t: number, drift: number) {
  for (const side of sides) {
    c.save();
    c.scale(side, 1);
    c.translate(72 + 2 * sin(1.2 * t), 6 + side * 4 * cos(t));
    c.rotate(0.31 * drift + 0.06 * sin(t * 2));
    paint(c, 'M0-21L26-12L47-20L40-2L17 5L9 19L5 9L10 2L1 1L6-6Z', '#a84d32', gold);
    paint(c, 'M1-20L25-10L44-17L22-3L14-5L10 2L6-7Z', '#ffdd92');
    paint(c, 'M6 23L28 7L24 17L7 36L10 28Z', '#f9b059', gold);
    c.restore();
  }
}

function shards(c: C, t: number, spread: number, fall: number) {
  for (let i = 0; i < 18; i++) {
    const angle = (i * tau) / 18 + t * 0.08;
    const radius = 47 + spread * (55 + 53 * sin(i * 2.12) ** 2);
    const x = radius * 1.4 * cos(angle);
    const y = 0.57 * radius * sin(angle) + fall * fall * (67 + 41 * cos(i));
    c.save();
    c.translate(x, y);
    c.rotate(3.1 * i + 0.43 * t + 3 * fall);
    const k = (0.42 + 0.6 * sin(i * 3.51) ** 2) * (1 - fall * 0.4);
    c.scale(k, k);
    paint(c, 'M-4-10L6-2L0 14L-5 2Z', i % 3 ? '#b76948' : '#54335b', '#ffb867');
    paint(c, 'M-4-10L6-2L0 1Z', sun);
    c.restore();
  }
}

function claw(c: C, a: Arena, p: Point, strike: number, tone: string, reduced: boolean) {
  const [x, y] = map(a, p);
  const size = Math.min(a.z, a.ry / 108);
  const k = reduced ? 1 : strike;
  const cx = a.x + (x - a.x) * k;
  const cy = a.h * 0.16 + (y - a.h * 0.16) * k;
  c.save();
  c.globalAlpha = Math.min(1, strike * 4);
  // A tapering sweep below the face, with an open palm around the target.
  if (!reduced) {
    const base = a.h * 0.18;
    const w = 30 * size;
    c.beginPath();
    c.moveTo(a.x, base);
    c.quadraticCurveTo(cx - w * 1.8, base, cx - w, cy - 22 * size);
    c.lineTo(cx + w, cy - 22 * size);
    c.quadraticCurveTo(cx + w * 1.8, base, a.x, base);
    c.fillStyle = '#260c2e76';
    c.fill();
    c.strokeStyle = tone + '88';
    c.lineWidth = size * 2;
    c.stroke();
  }
  c.translate(cx, cy);
  c.scale(size, size);
  glow(c, [0, -22], 62, tone + '87');
  paint(c, 'M-34-33L-15-52L0-45L16-52L34-33L16-19L0-27L-16-19Z', ink, tone, 2);
  for (const side of sides) {
    c.save();
    c.scale(side, 1);
    c.rotate(-0.35 * (1 - k));
    paint(c, 'M9-35L37-43L50-15L42 1L35-13L23-6L13-26Z', '#231735', tone, 2.3);
    paint(c, 'M9-35L37-43L25-32L32-23L22-26Z', '#83384e');
    paint(c, 'M37-22L50-15Q51 5 32 18Q43 0 37-22ZM23-15L35-12Q34 6 16 19Q25 4 23-15Z', tone, '#ffbd91', 1.7);
    paint(c, 'M50-15Q51 5 32 18Q46 1 46-15ZM35-12Q34 6 16 19Q31 3 31-14Z', '#fff1bc');
    c.restore();
  }
  spark(c, [0, -38], 11, tone);
  spark(c, [0, -38], 6, '#fff');
  c.restore();
}

export function eclipseArt(c: C, a: Arena, t: number, reduced: boolean, opts: EclipsePose): void {
  if (reduced) t = 0;
  const { phase, armor, transition, ending, intro, attack, target, strike } = opts;
  const eye = phase === 0;
  const tone = attack ? flames[attack] : '#ffae32';
  const look = target ? target[0] : sin(t * 0.7) * 0.62;
  const spread = phase === 1 ? ease(transition) : 1;
  const split = phase === 3 ? 1 : eye ? ending : phase === 2 ? ease(transition) : 0;
  const dawn = !eye ? ease(clamp((ending - 0.12) / 0.76)) : 0;
  const k = Math.min(a.h / 562, a.w / 436);
  const enter = reduced ? 1 : ease(intro);
  const center = a.h * (0.15 - 0.3 * (1 - enter));
  c.save();
  c.lineCap = c.lineJoin = 'round';
  // The arena, birds and player remain clear under the long pinions.
  c.beginPath();
  c.ellipse(a.x, a.y, 1.15 * a.rx, 1.15 * a.ry, 0, 0, tau);
  c.rect(0, 0, a.w, a.h);
  c.clip('evenodd');
  if (!eye && split < 1) {
    c.save();
    c.globalAlpha = (1 - split) * enter;
    c.translate(0, center - a.h * 0.15);
    wings(c, a, t, reduced ? Math.round(spread) : spread, tone);
    c.restore();
  }
  c.translate(a.x, center);
  c.scale(k, k);
  c.globalAlpha = eye ? 1 - ease(ending) : 1;
  if (!eye && split < 1) {
    c.save();
    c.globalAlpha = 1 - split;
    tails(c, t, spread, tone);
    c.restore();
  }
  wheel(c, t, split * (1 - dawn), dawn, eye);
  if (eye) {
    sentinel(c, t, tone, look, (1 - ending) * enter, armor, reduced ? 0 : ease(ending));
    if (attack || strike) {
      const charge = reduced ? 0.6 : 0.5 + 0.16 * sin(t * 8) + strike * 0.34;
      c.globalAlpha *= charge;
      glow(c, [look * 14, 0], 57, tone + 'a6');
      oval(c, [look * 14, 0], 109, 1.6, tone + 'ba');
      spark(c, [look * 14, 0], 13, sun);
    }
  } else {
    c.translate(0, 2 * sin(t * 1.78) - 4 - (reduced ? 0 : 4 * strike));
    if (split < 1) {
      c.save();
      c.globalAlpha = 1 - split;
      mask(c, t, tone, armor, reduced ? 0 : split, look);
      c.restore();
    }
    if (split > 0 && dawn < 1) {
      c.globalAlpha = split * (1 - dawn);
      remains(c, t, split);
      shade(c, t, tone);
    }
  }
  if (split > 0 && ending < 1 && !reduced) {
    c.globalAlpha = eye ? sin(ending * PI) : split * (1 - ending);
    shards(c, t, split, ending);
  }
  if (!reduced && (transition || ending || enter < 1)) {
    // Brief corona as the mask breaks or the true sun lights up again.
    const f = transition || ending || enter;
    c.globalAlpha = sin(PI * clamp(f)) ** 2;
    const flash = eye ? '#f0b3ff' : '#fff0b2';
    glow(c, [0, 0], 88 + 65 * f, flash + '89');
    oval(c, [0, 0], 50 + f * 290, 1.8 + 3 * sin(PI * f), flash + 'b5');
    oval(c, [0, 0], 38 + 76 * f, 38 + 76 * f, '', flash + 'be', 1.6);
  }
  c.restore();
  if (phase === 1 && strike > 0 && target && attack === 'claw') claw(c, a, target, strike, tone, reduced);
}
