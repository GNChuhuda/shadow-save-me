import type { Actor } from './engine';
import { cars, LEFT_MARK, RIGHT_MARK, CAR_HALF } from './rail';

type Brush = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const ink = '#191532';

function stroke(c: Brush, d: string, color: string, width = 2) {
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke(new Path2D(d));
}
function disc(c: Brush, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = color;
  c.fill();
}
function rounded(
  c: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string | CanvasGradient
) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}

function flag(c: Brush, x: number, y: number, side: number, accent: string, t: number) {
  c.save();
  c.translate(x, y);
  c.scale(side, 1);
  rounded(c, -5, -4, 10, 4, 1, ink);
  rounded(c, -2, -86, 4, 84, 1, ink);
  rounded(c, -1, -86, 1, 84, 1, accent);
  disc(c, 0, -88, 4, accent);
  const tip = 3 * Math.sin(4 * t);
  c.fillStyle = accent;
  const shape = new Path2D(
    `M2 -83 Q11 -89 25 -84L41 ${-83 + tip}L33 -71L41 ${-58 + tip}Q31 -56 20 -60Q12 -63 2 -58Z`
  );
  c.strokeStyle = ink;
  c.lineWidth = 3;
  c.stroke(shape);
  c.fill(shape);
  stroke(c, 'M9 -71H26M20 -77L26 -71L20 -65', ink, 3);
  c.restore();
}

/** The flags and both pairs of end stops show the full useful range of the recording. */
export function drawRail(
  c: Brush,
  x: number | undefined,
  previous: number | undefined,
  deck: number,
  t: number,
  runner: Actor
) {
  c.save();
  const start = cars(LEFT_MARK);
  const far = cars(RIGHT_MARK);
  const p = cars(x);
  const before = cars(previous);
  const blue = '#8cf4ff',
    gold = '#ffda76';
  flag(c, LEFT_MARK, deck, 1, blue, t);
  flag(c, RIGHT_MARK, deck, -1, gold, t);
  const driver = Math.max(LEFT_MARK, Math.min(RIGHT_MARK, x ?? LEFT_MARK));
  const engaged = x !== undefined && runner.grounded && runner.y === deck;
  // Pair the light at the runner's feet with both axles. The first walk
  // downstairs and its replay show the very same mechanical response.
  if (engaged) {
    for (const car of p) {
      const accent = car.car === 0 ? blue : gold;
      c.save();
      c.beginPath();
      c.moveTo(runner.x, deck - 3);
      c.quadraticCurveTo((runner.x + car.x) / 2, deck - 24, car.x, car.top + 26);
      c.strokeStyle = accent + '55';
      c.lineWidth = 2;
      c.stroke();
      c.setLineDash([6, 21]);
      c.lineDashOffset = car.car === 0 ? -driver / 2 : driver / 2;
      c.strokeStyle = accent + 'c5';
      c.lineWidth = 3;
      c.stroke();
      c.restore();
    }
    c.save();
    c.translate(runner.x, deck + 1);
    c.scale(1, 0.21);
    disc(c, 0, 0, 35, blue + '55');
    disc(c, 0, 0, 24, '#e4ffff');
    c.restore();
  }
  rounded(c, LEFT_MARK, deck + 3, RIGHT_MARK - LEFT_MARK, 6, 3, ink);
  if (driver > LEFT_MARK) rounded(c, LEFT_MARK, deck + 4, driver - LEFT_MARK, 4, 2, blue);
  for (let i = 0; i <= 14; i++) {
    const u = LEFT_MARK + ((RIGHT_MARK - LEFT_MARK) * i) / 14;
    disc(c, u, deck + 6, i % 7 === 0 ? 5 : 2, u <= driver ? blue : '#9a77bd');
  }
  for (const car of p) {
    const high = car.car === 1;
    const accent = high ? gold : blue;
    const left = high ? far[1].x : start[0].x,
      right = high ? start[1].x : far[0].x;
    const y = car.top + 32;
    rounded(c, left - 17, y - 5, right - left + 34, 10, 5, ink);
    rounded(c, left - 17, y - 3, right - left + 34, 2, 1, '#ad92d5');
    for (let i = left; i <= right; i += 16) rounded(c, i, y + 1, 7, 2, 1, '#766593');
    for (const stop of [left - 15, right + 15]) {
      disc(c, stop, y, 10, ink);
      disc(c, stop, y, 7, '#775487');
      disc(c, stop, y, 4, accent);
    }
    c.save();
    c.translate(car.x, car.top);
    const w = CAR_HALF;
    const body = c.createLinearGradient(0, 1, 0, 35);
    body.addColorStop(0, high ? '#fdbe58' : '#63daee');
    body.addColorStop(0.34, high ? '#a35628' : '#2980b0');
    body.addColorStop(0.92, high ? '#612b45' : '#323173');
    const chassis = new Path2D(`M${-w} 2H${w}l-9 25-17 10H-39l-17 -10Z`);
    c.strokeStyle = ink;
    c.lineWidth = 5;
    c.stroke(chassis);
    c.fillStyle = body;
    c.fill(chassis);
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * 37, 30);
      c.rotate(car.x / 10);
      disc(c, 0, 0, 12, ink);
      disc(c, 0, 0, 9, accent);
      disc(c, 0, 0, 6, '#59436a');
      stroke(c, 'M-7 0H7M0 -7V7', accent);
      disc(c, 0, 0, 2, ink);
      c.restore();
      rounded(c, side * 49 - 5, 12, 10, 7, 2, ink);
      rounded(c, side * 49 - 4, 13, 8, 3, 1, accent);
    }
    rounded(c, -w - 1, -2, w * 2 + 2, 10, 3, ink);
    rounded(c, -w, 0, w * 2, 5, 2, accent);
    rounded(c, -w + 4, 0, 2 * w - 8, 2, 1, '#fffbe5');
    rounded(c, -25, 10, 50, 18, 8, ink);
    const direction = Math.sign(car.x - before[car.car].x);
    for (let i = -1; i <= 1; i++) {
      c.save();
      c.translate(i * 12, 19);
      if (direction) {
        c.scale(direction, 1);
        stroke(c, 'M-3 -5L3 0L-3 5', accent, 2.8);
      } else disc(c, 0, 0, 3, accent);
      c.restore();
    }
    c.restore();
  }
  c.restore();
}

/** Gold is the takeoff window. The inner hand follows the recorded jump,
 * not wall time, so pausing, half speed and rewind all keep it in sync. */
export function drawLift(c: Brush, g: Actor, lead: number, ready: boolean) {
  if (lead > 86 && !(g.fromBox && g.vy < 0)) return;
  const active = ready || !!(g.fromBox && g.vy < 0);
  const color = active ? '#ffdc75' : '#88f6ff';
  c.save();
  c.translate(g.x, g.y - 96);
  if (g.fromBox && g.vy < 0) {
    c.fillStyle = '#a1faff70';
    c.fill(new Path2D('M-14 82L0 27L14 82Z'));
    for (const offset of [0, 13]) {
      stroke(c, `M-12 ${offset + 8}l12 -10 12 10`, '#243662', 7);
      stroke(c, `M-12 ${offset + 8}l12 -10 12 10`, color, 4);
    }
  } else {
    disc(c, 0, 0, 22, '#102543e6');
    c.beginPath();
    c.arc(0, 0, 18, -Math.PI / 2, -Math.PI / 2 + tau * (1 - lead / 86));
    c.lineWidth = 4;
    c.strokeStyle = color;
    c.stroke();
    stroke(c, 'M0 9V-8M-8 0L0 -8 8 0', color, 3.6);
  }
  c.restore();
}
