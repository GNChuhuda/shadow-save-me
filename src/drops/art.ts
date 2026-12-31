import { WIDTH, HEIGHT, LINE, RADII, DELAY, type DropEvent, type DropGame } from './physics';

type Brush = CanvasRenderingContext2D;
const palettes = [
  ['#fffcdf', '#f5c281'],
  ['#ffe1aa', '#fa7a47'],
  ['#c1ffee', '#37b19b'],
  ['#ffd4e5', '#f46686'],
  ['#abecff', '#5085e3'],
  ['#fff3a6', '#efaf36'],
  ['#e6c7ff', '#ac66e3'],
  ['#ecffaf', '#86c86b'],
  ['#ffecce', '#d47855'],
  ['#fff8d8', '#f7a632'],
];
export const names = ['米团', '橘子', '青芽', '蜜桃', '雨滴', '小日', '月兔', '叶灵', '花狸', '星君'];

function oval(c: Brush, x: number, y: number, w: number, h: number, fill: string, tilt = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, tilt, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}
function stroke(c: Brush, d: string, color: string, width: number) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke(new Path2D(d));
}
function shape(c: Brush, d: string, color: string) {
  c.fillStyle = color;
  c.fill(new Path2D(d));
}
function sparkle(c: Brush, x: number, y: number, size: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  shape(c, 'M0 -1 Q.18 -.13 1 0 Q.18 .13 0 1 Q-.18 .13 -1 0 Q-.18 -.13 0 -1', color);
  c.restore();
}

// A high-resolution stamp per kind keeps even a crowded jar cheap to paint.
function sweet(level: number, shadow: boolean) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 224;
  const c = sprite.getContext('2d')!;
  c.translate(112, 112);
  c.scale(1.075, 1.075);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const [top, base] = palettes[level];
  const edge = shadow ? '#b588ff' : '#ffda8c';
  const dark = '#432940';
  const g = c.createRadialGradient(-24, -46, 4, 1, -14, 112);
  g.addColorStop(0, top);
  g.addColorStop(0.68, base);
  g.addColorStop(1, shadow ? '#9460ca' : base);
  oval(c, 0, 0, 99, 99, '#2a1d41');
  oval(c, 0, 0, 96, 96, edge);
  oval(c, 0, 0, shadow ? 84 : 89, shadow ? 84 : 89, base);
  c.fillStyle = g;
  c.fill();
  if (shadow) {
    oval(c, 0, 0, 84, 84, '#6d28d51f');
    stroke(c, 'M-80 -14Q-78 -66 -21 -82', '#f5dbff', 4);
  }
  stroke(c, 'M-54 -46 Q-45 -60 -32 -61', '#ffffffc0', 10);
  oval(c, -65, -32, 4, 4, '#fff9e2');
  const blink = level === 2 || level === 6 || level === 9;
  if (level === 8 || level === 6) {
    for (const side of [-1, 1]) {
      oval(c, side * 35, -51, 13, level === 6 ? 30 : 19, '#ffeadb', side * 0.4);
      oval(c, side * 35, -50, 6, 15, '#ff98ac', side * 0.4);
    }
  }
  if (level === 2 || level === 7 || level === 1) {
    oval(c, 10, -48, 12, 23, '#316f5a', 0.94);
    oval(c, -11, -48, 11, 21, '#7fb854', -0.9);
    stroke(c, 'M0 -32L17 -53', '#f7fbb0', 3);
  }
  if (level === 3 || level === 5 || level === 9) {
    shape(c, 'M-31 -40L-34 -66 -13 -54 0 -78 13 -54 34 -66 31 -40Z', level === 3 ? '#ad3a61' : '#9e552f');
    shape(c, 'M-26 -44L-29 -60 -11 -49 0 -69 11 -49 29 -60 26 -44Z', '#fff5a5');
    oval(c, 0, -49, 5, 5, '#f44e75');
  }
  if (level === 4) shape(c, 'M0 -74Q-32 -33 0 -33Q32 -33 0 -74', '#edfaff');
  for (const s of [-1, 1]) {
    oval(c, 48 * s, 24, 16, 9, '#e453768c', s * 0.15);
    if (blink) stroke(c, `M${s * 30 - 10} 5q10 -19 20 0`, dark, 8);
    else {
      oval(c, 31 * s, 1, 9, 15, dark);
      oval(c, 31 * s - 2, -4, 3.2, 4.5, '#fff');
    }
    if (level >= 5) sparkle(c, 64 * s, -15, 8, '#fff4ca');
  }
  if (level === 1 || level === 4) oval(c, 0, 22, 8, 10, dark);
  else if (blink) {
    shape(c, 'M-17 14Q0 17 17 14Q14 39 0 39Q-14 39 -17 14', dark);
    oval(c, 0, 31, 8, 4, '#ff92a1');
  } else stroke(c, 'M-14 16 Q-7 29 0 17 Q7 29 14 16', dark, 5.5);
  if (shadow) {
    shape(c, 'M-16 50 Q-5 69 18 54 A18 18 0 1 1 -16 50', '#633595');
    sparkle(c, 5, 53, 8, '#fffbd6');
  } else if (level >= 3) sparkle(c, 0, 62, 11, '#fff9da');
  return sprite;
}

const cache = new Map<number, HTMLCanvasElement>();
export function stamp(
  c: Brush,
  level: number,
  shadow: boolean,
  x: number,
  y: number,
  r: number,
  rotation = 0
) {
  const key = level * 2 + Number(shadow);
  if (!cache.has(key)) cache.set(key, sweet(level, shadow));
  c.save();
  c.translate(x, y);
  c.rotate(rotation);
  c.drawImage(cache.get(key)!, -r, -r, r * 2, r * 2);
  c.restore();
}

export function badge(canvas: HTMLCanvasElement, level: number, shadow = false) {
  canvas.width = canvas.height = 96;
  stamp(canvas.getContext('2d')!, level, shadow, 48, 48, 48);
}

export interface Flash {
  event: DropEvent;
  time: number;
}
export const HEAD = 36;
function ribbon(c: Brush, x: number, r: number, color: string, vx = 0) {
  if (vx !== 0) {
    c.beginPath();
    c.moveTo(x, 0);
    c.setLineDash([4, 6]);
    let v = vx,
      y = 0,
      vy = 95;
    for (let step = 0; step < 110; step++) {
      v *= 0.998;
      x += v / 120;
      vy += 1650 / 120;
      y += vy / 120;
      if (x < r || x > WIDTH - r || y > HEIGHT - r) break;
      c.lineTo(x, y);
    }
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.stroke();
    c.setLineDash([]);
    return;
  }
  const g = c.createLinearGradient(x, 0, x, HEIGHT);
  g.addColorStop(0, color + '40');
  g.addColorStop(1, color + '04');
  c.fillStyle = g;
  c.fillRect(x - r, 0, r * 2, HEIGHT);
  c.setLineDash([3, 7]);
  c.strokeStyle = color + 'b0';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(x, 0);
  c.lineTo(x, HEIGHT);
  c.stroke();
  c.setLineDash([]);
}
export function draw(
  c: Brush,
  game: DropGame,
  aim: number,
  flashes: Flash[],
  quiet: boolean,
  flick = 0,
  recall = false
) {
  c.setTransform(c.canvas.width / WIDTH, 0, 0, c.canvas.height / (HEIGHT + HEAD), 0, 0);
  c.clearRect(0, 0, WIDTH, HEIGHT + HEAD);
  c.save();
  c.translate(0, HEAD);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const t = quiet ? 0 : game.time;
  for (let i = 0; i < 33; i++) {
    const x = ((i * 151) % 353) + 3,
      y = ((i * 87) % 418) + 52;
    c.globalAlpha = 0.43 + Math.sin(i + t * 1.6) * 0.23;
    sparkle(c, x, y, i % 4 ? 1.4 : 3.3, i % 2 ? '#c7deff' : '#ffcf9d');
  }
  c.globalAlpha = 1;
  const { x, shadowX: rx, shadowLevel, shadowVx, vx } = game.getPreview(aim, flick, recall);
  const sr = RADII[shadowLevel];
  const r = RADII[game.current];
  const shadow = game.pending;
  if (game.ready) {
    ribbon(c, rx, sr, recall ? '#edafff' : '#cb94ff', shadowVx);
    ribbon(c, x, r, '#ffde8d', vx);
    stamp(c, shadowLevel, true, rx, 0, sr);
    if (Math.abs(rx - x) < r * 1.8) {
      c.strokeStyle = '#dcc7ff';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, 0, r + 3, 0, Math.PI * 2);
      c.stroke();
    }
    stamp(c, game.current, false, x, 0, r);
  } else if (shadow) {
    const radius = RADII[shadow.level];
    ribbon(c, shadow.x, radius, '#cb94ff', shadow.vx);
    stamp(c, shadow.level, true, shadow.x, 0, radius);
    c.strokeStyle = '#d7aaff';
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(shadow.x, 0, radius + 3, -Math.PI / 2, Math.PI * (1.5 - (2 * shadow.remaining) / DELAY));
    c.stroke();
  }
  c.setLineDash([5, 5]);
  stroke(c, 'M0 ' + LINE + 'H360', game.warning ? '#ff726f' : '#ffcc9373', game.warning ? 2.5 : 1.2);
  c.setLineDash([]);
  if (game.stars < 3) {
    const side = game.leftStar ? 0 : WIDTH * 0.6;
    const sky = c.createLinearGradient(0, LINE, 0, HEIGHT);
    sky.addColorStop(0, '#ffdc8550');
    sky.addColorStop(1, '#ffdc8508');
    c.fillStyle = sky;
    c.fillRect(side, LINE, WIDTH * 0.4, HEIGHT - LINE);
    c.font = 'bold 13px system-ui';
    c.fillStyle = '#ffdc8a';
    c.textAlign = 'center';
    c.fillText('★ 合影 ×3', side + WIDTH * 0.2, LINE + 21);
  }
  if (!game.balls.length && !game.over) {
    c.textAlign = 'center';
    c.fillStyle = '#f6eaff';
    c.font = 'bold 18px system-ui';
    c.fillText('轻点直投，横甩滚动', 180, 192);
    c.font = '14px system-ui';
    c.fillStyle = '#cec5ee';
    c.fillText('紫影镜像跟投 · 同级碰撞就合成', 180, 219);
    stamp(c, 0, false, 115, 273, 18, -0.22);
    stamp(c, 0, true, 159, 273, 18, 0.22);
    stroke(c, 'M188 273H207M201 267L207 273 201 279', '#f4d699', 2);
    stamp(c, 1, false, 243, 273, 24);
  }
  for (const b of game.balls) {
    const scale = b.age < 0.22 && !quiet ? 1 + 0.13 * Math.sin((b.age / 0.22) * Math.PI) : 1;
    if (!quiet && Math.abs(b.vx) > 42) {
      c.save();
      c.globalAlpha = Math.min(0.42, Math.abs(b.vx) / 480);
      stroke(
        c,
        `M${b.x} ${b.y} l${-b.vx * 0.16} ${-b.vy * 0.075}`,
        b.shadow ? '#b994ff' : '#ffdfa6',
        b.r * 0.72
      );
      c.restore();
    }
    stamp(c, b.level, b.shadow, b.x, b.y, b.r * scale, quiet ? 0 : b.angle);
  }
  for (const { event: e, time } of flashes) {
    const u = Math.min(1, (game.time - time) / 0.86);
    const r = RADII[e.level];
    c.save();
    c.globalAlpha = 1 - u * u;
    const glow = e.mixed ? '#ffdb86' : '#c1fffa';
    if (!quiet) {
      for (let j = 0; j < 12; j++) {
        const theta = (j * Math.PI) / 6,
          d = (0.85 + 1.35 * u) * (r + 6);
        sparkle(
          c,
          e.x + d * Math.cos(theta),
          e.y + d * Math.sin(theta) + u * u * 20,
          5 * (1 - u),
          j % 2 ? '#fff' : glow
        );
      }
    }
    const label =
      e.points === 0 ? '✦' : (e.type === 'clear' ? '满阶消除 ' : e.mixed ? '合影 ' : '') + '+' + e.points;
    c.font = 'bold 17px system-ui';
    c.textAlign = 'center';
    c.lineWidth = 4;
    c.strokeStyle = '#2c1848';
    c.fillStyle = glow;
    const tx = Math.max(55, Math.min(305, e.x)),
      ty = Math.max(25, e.y - r - (quiet ? 8 : 42 * u));
    c.strokeText(label, tx, ty);
    c.fillText(label, tx, ty);
    c.restore();
  }
  c.restore();
}
