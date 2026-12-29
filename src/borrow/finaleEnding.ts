import { glow, oval, spark, type C } from './art';
import { clamp, ease, tau } from './engine';
import { bird, sprite } from './props';
import type { Arena } from './scenery';

const { cos, sin, PI } = Math;
const between = (n: number, lo: number, hi: number) => ease(clamp((n - lo) / (hi - lo)));

// The birds cross at different heights, wheel around the broken disc, then
// disappear into the restored sun. The tangent keeps their beaks facing forward.
function flight(a: Arena, side: number, u: number) {
  const bend = 2.17 * u;
  const x = 0.79 * cos(bend) * (1 - u ** 4);
  const y = 0.43 - 0.28 * u + 0.026 * sin(tau * u) + side * 0.042 * sin(PI * u);
  return { x: a.x + side * x * a.rx, y: a.h * y };
}

function homeward(c: C, a: Arena, u: number, clock: number, side: number) {
  const gold = side > 0;
  const light = gold ? '#ffc253' : '#ceecff';
  const fade = between(u, 0, 0.12) * (1 - between(u, 0.86, 0.99));
  if (!fade) return;
  const here = flight(a, side, u);
  const next = flight(a, side, u + 0.001);
  const size = Math.min(a.z, a.h / 345) * (1.46 - 1.02 * u ** 2);
  c.save();
  for (let i = 0; i < 12; i++) {
    const d = (i + ((clock * 11) % 1)) / 12;
    const past = flight(a, side, Math.max(0, u - d * 0.13));
    c.globalAlpha = fade * (1 - d) * 0.88;
    spark(c, [past.x, past.y + d * 7 * sin(i * 2.4)], (3 - d) * size, light);
  }
  c.globalAlpha = fade;
  c.translate(here.x, here.y);
  c.rotate(Math.atan2(next.y - here.y, next.x - here.x));
  c.scale(size, -side * size);
  glow(c, [0, 0], 33, light + 'ad');
  bird(c, clock * 1.48 + side * 0.1, gold);
  c.restore();
}

let reflection: Path2D | undefined;
function traveler(c: C, side: number, distance: number, walk: number, join: number, t: number) {
  const echo = side > 0;
  if (echo && join === 1) return;
  const steps = 4 * tau * walk;
  const gait = sin(PI * walk);
  const rise = (1 - cos(steps)) * 1.7 * gait;
  const lean = 0.11 * sin(steps) * gait + 0.13 * sin(PI * join);
  c.save();
  c.translate(side * distance, 0);
  c.scale(-side, 1);
  const shade = c.globalAlpha * (echo ? 1 - join : 1);
  c.globalAlpha = shade;
  oval(c, [-2, 1], 18 - rise, 4.3, '#120f3099');
  glow(c, [0, -12], 40, echo ? '#976bffdc' : '#ffb24a83');
  c.translate(0, -rise);
  c.rotate(lean);
  // Close their eyes together for the instant their silhouettes touch.
  const blink = join > 0.04 && join < 0.9;
  const time = blink ? 4.73 : t;
  if (echo) {
    c.globalAlpha = shade * 0.77;
    sprite(c, time, 0);
    reflection ??= new Path2D(
      'M-14 0Q-10-8-13-15L-14-28L-6-23Q0-25 6-23L14-29L13-15Q12-8 15 0L6 1Q0 4-5 0Z'
    );
    c.fillStyle = '#7753e66b';
    c.fill(reflection);
    c.strokeStyle = '#bcdeff';
    c.lineWidth = 2;
    c.stroke(reflection);
    for (const x of [-2.3, 6]) oval(c, [x, -14], 2, blink ? 0.7 : 3.4, '#edfbff');
  } else {
    sprite(c, time, 0);
  }
  c.restore();
}

function embrace(c: C, amount: number) {
  if (amount <= 0 || amount >= 1) return;
  const ring = 1 - (1 - amount) ** 2;
  const shine = sin(PI * amount);
  c.save();
  c.globalAlpha = shine;
  glow(c, [0, -12], 52 + ring * 27, '#ffe6a5c4');
  oval(c, [0, 1], 18 + 62 * ring, 5 + 18 * ring, '', '#ffefb6aa', 1.4);
  for (let i = 0; i < 20; i++) {
    const angle = (i * tau) / 20 + amount;
    const radius = 15 + ring * (26 + 12 * cos(i * 7));
    const x = cos(angle) * radius;
    const y = sin(angle) * radius * 0.68 - 15 - 9 * ring;
    spark(c, [x, y], 1.6 + (i % 3), i % 2 ? '#e0caff' : '#fff0a9');
  }
  c.restore();
}

export function finaleEnding(c: C, a: Arena, t: number, ending: number, reduced: boolean): void {
  const show = between(ending, 0.1, 0.25);
  if (!show) return;
  const walk = reduced ? 1 : between(ending, 0.16, 0.63);
  const join = reduced ? 1 : between(ending, 0.63, 0.79);
  const size = Math.min(a.z * 1.68, a.h / 225);
  const distance = (1 - walk) * ((0.71 * a.rx) / size - 13) + 13 * (1 - join);
  const clock = reduced ? 0 : t;
  if (!reduced) {
    for (const side of [-1, 1]) homeward(c, a, clamp((ending - 0.13) / 0.83), clock, side);
  }
  c.save();
  c.globalAlpha = show;
  c.lineJoin = 'round';
  c.translate(a.x, a.y + a.ry * 0.11);
  c.scale(size, size);
  glow(c, [0, -8], 82, '#ffd19a52');
  traveler(c, 1, distance, walk, join, clock);
  traveler(c, -1, distance, walk, join, clock);
  if (!reduced) embrace(c, clamp((ending - 0.62) / 0.33));
  c.restore();
}
