import { WIDTH, HEIGHT, type Point, type Pond, type Pulse, touches } from './pond';
import { koi } from './koi';

type C = CanvasRenderingContext2D;
const PI = Math.PI,
  TAU = 2 * PI;
function dot(c: C, x: number, y: number, r: number, color: string | CanvasGradient) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = color;
  c.fill();
}
function stroke(c: C, color: string | CanvasGradient, width = 1) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function ring(c: C, x: number, y: number, r: number, color: string, width = 1, end = TAU) {
  c.beginPath();
  c.arc(x, y, r, -PI / 2, end - PI / 2);
  stroke(c, color, width);
}
function haze(c: C, x: number, y: number, r: number, col: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, col.slice(0, 7) + '00');
  dot(c, x, y, r, g);
}
function sparkle(c: C, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x + 0.14 * r, y - 0.1 * r, x + r * 0.74, y);
  c.quadraticCurveTo(x + 0.14 * r, y + 0.1 * r, x, y + r);
  c.quadraticCurveTo(x - 0.14 * r, y + 0.1 * r, x - r * 0.74, y);
  c.quadraticCurveTo(x - 0.14 * r, y - 0.1 * r, x, y - r);
  c.fillStyle = color;
  c.fill();
}

function leaf(c: C, x: number, y: number, r: number, angle: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(1, 0.83);
  dot(c, 0, 4, r + 2, '#001f2e66');
  const g = c.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, '#347574');
  g.addColorStop(1, '#123e45');
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, r, 0.16, 6.11);
  c.closePath();
  c.fillStyle = g;
  c.fill();
  stroke(c, '#66b1a477');
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) * TAU) / 9;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(
      Math.cos(a + 0.19) * r * 0.6,
      Math.sin(a + 0.19) * r * 0.6,
      Math.cos(a) * r * 0.97,
      Math.sin(a) * r * 0.97
    );
    stroke(c, '#a7c7a62c', 0.8);
  }
  dot(c, r * 0.33, -r * 0.52, 1.9, '#cae9c9a6');
  dot(c, r * 0.28, -r * 0.57, 0.9, '#f0ffdc');
  c.restore();
}

// Render submerged details once; ripples and reflections on the surface stay live.
function bed() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * 2;
  canvas.height = HEIGHT * 2;
  const c = canvas.getContext('2d')!;
  c.scale(2, 2);
  const g = c.createLinearGradient(0, 0, 110, HEIGHT);
  g.addColorStop(0, '#09283a');
  g.addColorStop(0.32, '#0c4753');
  g.addColorStop(0.62, '#0a354b');
  g.addColorStop(1, '#081a35');
  c.fillStyle = g;
  c.fillRect(0, 0, WIDTH, HEIGHT);
  haze(c, 80, 126, 220, '#16b9973b');
  haze(c, 303, 450, 196, '#6163b732');
  for (let i = 0; i < 82; i++) {
    const y = (i * 131) % HEIGHT;
    c.beginPath();
    c.moveTo(-4, y);
    for (let x = 0; x <= 370; x += 6)
      c.lineTo(x, y + Math.sin(0.037 * x + i) * 3 + Math.sin(0.073 * x + 0.4 * i) * 1.7);
    stroke(c, i % 2 ? '#73e3d409' : '#05142810', i % 3 ? 0.9 : 2);
  }
  for (let i = 0; i < 150; i++) {
    const x = 3 + ((i * 183.6) % WIDTH),
      y = 10 + ((i * 71.22) % (HEIGHT - 20));
    dot(c, x, y, i % 5 ? 0.66 : 1.3, i % 6 ? '#b2ffe33a' : '#fff1b960');
  }
  for (const [x, y, r, a] of [
    [3, 8, 44, 0.53],
    [58, 2, 18, 1.4],
    [24, 50, 15, 0.9],
    [354, 492, 41, -2],
    [305, 510, 24, 3.8],
    [330, 450, 14, 4],
    [352, 424, 9, 3],
    [-6, 422, 24, 1],
    [363, 127, 21, 1.8],
    [345, 6, 16, 1.5],
  ]) {
    leaf(c, x, y, r, a);
  }
  return canvas;
}

function lotus(c: C, p: Point, t: number, tutorial: boolean) {
  const { x, y } = p;
  if (tutorial) {
    c.save();
    c.setLineDash([2, 6]);
    c.lineDashOffset = -12 * t;
    ring(c, x, y, 41, '#ffa6d2b5', 1.25);
    c.translate(x, y);
    c.rotate(t * 2.1);
    c.translate(0, -41);
    c.beginPath();
    c.moveTo(-5, -3.8);
    c.lineTo(2, 0);
    c.lineTo(-5, 3.8);
    stroke(c, '#ffe2ef', 2);
    c.restore();
  }
  const wave = (t * 0.7) % 1;
  c.save();
  c.globalAlpha = 1 - wave;
  ring(c, x, y, 18 + wave * 18, '#fcd3ed6d');
  c.restore();
  haze(c, x, y, 34, '#ff68996b');
  c.save();
  c.translate(x, y);
  c.rotate(0.18 * Math.sin(t));
  for (let row = 0; row < 2; row++) {
    c.save();
    if (row) c.scale(0.66, 0.66);
    for (let i = 0; i < 7; i++) {
      c.rotate(TAU / 7);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-9, -4, -5, -13, 0, -18);
      c.bezierCurveTo(5, -13, 9, -4, 0, 0);
      c.fillStyle = row ? '#ffd4dd' : '#e06b9f';
      c.fill();
      stroke(c, row ? '#fff3ea' : '#ffc3dd', 1);
    }
    c.restore();
    c.rotate(PI / 7);
  }
  dot(c, 0, 0, 5, '#ffa361');
  sparkle(c, 0, 0, 6, '#fffbed');
  c.restore();
}

function gates(c: C, g: Pond, t: number) {
  if (!g.rings) return;
  const { gold, violet, until } = g.rings,
    eta = g.arrival;
  c.save();
  c.textAlign = 'center';
  c.font = 'bold 13px system-ui';
  c.lineWidth = 3;
  for (const shadow of [true, false]) {
    const p = shadow ? violet : gold;
    const col = shadow ? '#d7b3ff' : '#ffdc86';
    const occupied =
      Math.hypot(p.x - (shadow ? g.echo : g.head).x, p.y - (shadow ? g.echo : g.head).y) <= 31;
    haze(c, p.x, p.y, 51, col + (occupied ? 'a8' : '40'));
    ring(c, p.x, p.y, 31, col + '73', 1.6);
    ring(c, p.x, p.y, 31, col, occupied ? 4 : 2.4, (TAU * (until - g.time)) / 10);
    const phase = t * 1.4 * (shadow ? -1 : 1);
    for (let i = 0; i < 4; i++)
      sparkle(
        c,
        p.x + 31 * Math.cos(phase + (i * PI) / 2),
        p.y + 31 * Math.sin(phase + (i * PI) / 2),
        4.8,
        col
      );
    const label = shadow
      ? eta === undefined
        ? '① 先经过'
        : eta > 0
          ? '影鱼 ' + eta.toFixed(1) + ' 秒'
          : '影鱼已到'
      : '② 金鱼停留';
    c.fillStyle = col;
    c.lineWidth = 4;
    c.strokeStyle = '#112436';
    c.strokeText(label, p.x, p.y - 40);
    c.fillText(label, p.x, p.y - 40);
  }
  c.restore();
}
function beam(c: C, g: Pond, t: number) {
  const { head: a, echo: b, wake: path } = g;
  c.save();
  c.beginPath();
  c.moveTo(b.x, b.y);
  for (const o of path) c.lineTo(o.x, o.y);
  stroke(c, '#7ef8f71c', 9);
  stroke(c, '#87ffed36', 3);
  c.setLineDash([2, 5]);
  c.lineDashOffset = -10 * t;
  stroke(c, '#b3ffedd6', 1.2);
  c.setLineDash([]);
  const len = Math.hypot(a.x - b.x, a.y - b.y);
  if (len >= 36) {
    const g1 = c.createLinearGradient(a.x, a.y, b.x, b.y);
    g1.addColorStop(0, '#ffca65');
    g1.addColorStop(0.48, '#fffbc5');
    g1.addColorStop(1, '#ce87ff');
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.globalAlpha = 0.09;
    stroke(c, g1, 14);
    c.globalAlpha = 0.26;
    stroke(c, g1, 6);
    c.globalAlpha = 1;
    stroke(c, g1, 2.1);
    for (let i = 0; i < 3; i++) {
      const s = (t * 0.46 + i / 3) % 1;
      sparkle(c, a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s, 3, '#fff8cb');
    }
  } else {
    ring(c, a.x, a.y, 19, '#a8d1e990');
  }
  c.restore();
}
function lights(c: C, g: Pond, t: number) {
  for (const o of g.lights) {
    const age = g.time - o.born,
      phase = t * 3.4 + o.id * 1.84;
    const { x, y } = o;
    if (o.kind === 'firefly') {
      c.save();
      c.globalAlpha = Math.min(1, age / 0.28);
      haze(c, x, y, 22 + Math.sin(phase) * 3, '#ffc7528a');
      dot(c, x, y, 5.1, '#ffb642');
      sparkle(c, x, y, 9 + Math.sin(phase) * 1.6, '#fffab9');
      dot(c, x, y, 2.5, '#ffffed');
      for (const j of [-1, 1]) {
        c.beginPath();
        c.ellipse(x + j * 6, y - 4, 3.5, 1.55, -j * (0.75 + 0.43 * Math.sin(phase * 4)), 0, TAU);
        c.fillStyle = '#fff2c1cf';
        c.fill();
      }
      c.restore();
    } else {
      const warning = age < 1.6;
      const contact = touches(g.head, g.echo, o, 13);
      haze(c, x, y, 28, contact ? '#ff4f6695' : '#e448654f');
      if (warning) {
        ring(c, x, y, 18, '#ffaca571');
        ring(c, x, y, 18, '#ffc4a5', 2.7, (TAU * age) / 1.6);
      }
      c.save();
      c.translate(x, y);
      c.rotate(phase * 0.35);
      if (warning) c.globalAlpha = 0.65;
      for (let i = 0; i < 7; i++) {
        c.rotate(TAU / 7);
        c.beginPath();
        c.moveTo(-5, -6);
        c.lineTo(0, -14);
        c.lineTo(5, -6);
        c.fillStyle = '#ff677b';
        c.fill();
      }
      dot(c, 0, 0, 9, '#370e30');
      ring(c, 0, 0, 8, '#ff7793', 1.6);
      c.restore();
      c.beginPath();
      c.moveTo(x - 3, y - 3);
      c.lineTo(x + 3, y + 3);
      c.moveTo(x - 3, y + 3);
      c.lineTo(x + 3, y - 3);
      stroke(c, '#ffb5b5', 2);
    }
  }
}
function pulse(c: C, e: Pulse, u: number, quiet: boolean) {
  const color = e.kind === 'ink' ? '#ff8495' : e.kind === 'knot' ? '#ffbddb' : '#ffe490';
  const label =
    e.kind === 'ink'
      ? '断线  −3'
      : (e.kind === 'sync' ? '双鱼 +8 ✦ ' : e.loop ? '结莲  +6  ✦  ' : '') + '+' + e.points;
  c.save();
  c.globalAlpha = Math.min(1, 2 * (1 - u));
  if (e.loop) {
    c.beginPath();
    for (const p of e.loop) c.lineTo(p.x, p.y);
    c.closePath();
    c.fillStyle = '#ff8ec139';
    c.fill();
    stroke(c, color, 2);
  }
  if (!quiet) {
    ring(c, e.x, e.y, 9 + u * 28, color + '75');
    for (let j = 0; j < 8; j++)
      sparkle(c, e.x + Math.sin(j * 2.4) * u * 39, e.y + Math.cos(j * 2.4) * u * 39, 4 * (1 - u), color);
  }
  const half = e.loop || e.kind === 'sync' ? 71 : 38;
  const x = Math.min(WIDTH - half, Math.max(half, e.x)),
    y = Math.max(20, e.y - 12 - (quiet ? 0 : 32 * u));
  c.textAlign = 'center';
  c.lineWidth = 3.7;
  c.font = 'bold 15px system-ui';
  c.strokeStyle = '#06253d';
  c.fillStyle = color;
  c.strokeText(label, x, y);
  c.fillText(label, x, y);
  c.restore();
}

export function painter(canvas: HTMLCanvasElement, quiet: boolean) {
  const plate = bed();
  const dpr = Math.min(3, Math.max(2, Math.ceil(devicePixelRatio)));
  canvas.width = WIDTH * dpr;
  canvas.height = HEIGHT * dpr;
  const c = canvas.getContext('2d')!;
  c.scale(dpr, dpr);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  return (game: Pond, pulses: Pulse[], clock: number) => {
    const t = quiet ? 0 : clock;
    c.drawImage(plate, 0, 0, WIDTH, HEIGHT);
    for (let i = 0; i < 15; i++) {
      const x = (i * 71 + 45) % WIDTH,
        y = (i * 139 + 83) % HEIGHT;
      const u = (i * 0.29 + t * 0.27) % 1;
      c.save();
      c.globalAlpha = 0.32 * Math.sin(u * PI);
      c.beginPath();
      c.ellipse(x, y, 4 + u * 18, 1 + u * 6, 0, 0, TAU);
      stroke(c, '#b1fff877');
      c.restore();
    }
    gates(c, game, t);
    if (game.blooming) lotus(c, game.lotus, t, game.knots === 0);
    beam(c, game, t);
    lights(c, game, t);
    for (const shadow of [true, false]) {
      const o = shadow ? game.echo : game.head;
      const color = shadow ? '#b387ff' : '#ffc054';
      haze(c, o.x, o.y, 34, color + '78');
      if (!quiet) ring(c, o.x, o.y, 15 + ((t * 0.7) % 1) * 10, color + '4d');
      koi(c, o.x, o.y, o.angle, t, shadow, 1.18);
    }
    for (const e of pulses) pulse(c, e, (game.time - e.time) / 0.9, quiet);
    if (!game.active) {
      c.textAlign = 'center';
      c.fillStyle = '#ffe1a0';
      c.font = 'bold 16px system-ui';
      c.strokeStyle = '#092135';
      c.lineWidth = 4;
      c.strokeText('按住拖动金鱼', 180, 388);
      c.fillText('按住拖动金鱼', 180, 388);
      c.fillStyle = '#d3fff8';
      c.font = '13px system-ui';
      c.fillText('用两鱼之间的亮线扫过金萤', 180, 410);
    }
  };
}
