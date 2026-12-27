type Paint = string | CanvasGradient;

function brushes(ctx: CanvasRenderingContext2D, seed: number) {
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  function gradient(top: number, bottom: number, ...stops: string[]): CanvasGradient {
    const paint = ctx.createLinearGradient(0, top, 0, bottom);
    stops.forEach((color, i) => paint.addColorStop(i / (stops.length - 1), color));
    return paint;
  }

  function rect(color: Paint, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function disk(color: Paint, x: number, y: number, r: number) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  }

  function glow(x: number, y: number, r: number, rgb: string) {
    const paint = ctx.createRadialGradient(x, y, 0, x, y, r);
    paint.addColorStop(0, rgb);
    paint.addColorStop(0.45, rgb + '67');
    paint.addColorStop(1, rgb + '00');
    disk(paint, x, y, r);
  }

  function path(color: Paint, d: string, stroke = 0) {
    if (stroke) {
      ctx.lineWidth = stroke;
      ctx.strokeStyle = color;
      ctx.stroke(new Path2D(d));
    } else {
      ctx.fillStyle = color;
      ctx.fill(new Path2D(d));
    }
  }

  return { ctx, random, gradient, rect, disk, glow, path };
}

type Brushes = ReturnType<typeof brushes>;

/** Paint once at logical size, with the caller's backing-store scale already applied. */
export function drawBackdrop(ctx: CanvasRenderingContext2D, levelNumber: number): void {
  const night = levelNumber === 12;
  const brush = brushes(ctx, night ? 97 : 13);
  ctx.save();
  if (levelNumber === 13 || levelNumber === 14) {
    if (levelNumber === 13) drawCloudIslands(brush);
    else drawAuroraExpress(brush);
    ctx.restore();
    return;
  }
  const { random, gradient, rect, disk, glow, path } = brush;
  rect(
    night
      ? gradient(0, 520, '#161538', '#34478b', '#5fa9c3', '#9ae7db', '#45487d')
      : gradient(0, 450, '#3c7f96', '#94c3cb', '#fdbe9f', '#ffdfac', '#d7999d'),
    0,
    0,
    1200,
    600
  );
  const sx = night ? 347 : 763;
  const sy = night ? 117 : 161;
  const radius = night ? 58 : 79;
  glow(sx, sy, 420, night ? '#4dbfe7' : '#ffc076');
  glow(sx, sy, 174, night ? '#acfeff' : '#fff388');
  for (let i = 0; i < (night ? 400 : 42); i++) {
    const x = random() * 1200;
    const y = random() * 240;
    const r = random() ** 4 + 0.28;
    disk(r > 1 ? '#fffbe9' : '#fffeebb0', x, y, r);
    if (r > 1.2) {
      rect('#fffbe993', x - 0.45, y - 4, 0.9, 8);
      rect('#fffbe993', x - 3, y - 0.45, 6, 0.9);
    }
  }
  disk(night ? '#eaffff23' : '#fff1b442', sx, sy, radius + 6);
  disk(
    night ? gradient(72, 200, '#fffde4', '#abf5fb') : gradient(80, 240, '#fffdee', '#ffec9a'),
    sx,
    sy,
    radius
  );
  ctx.save();
  ctx.translate(sx, sy);
  for (const r of [radius + 24, radius + 37]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2 * Math.PI);
    ctx.strokeStyle = '#fffce549';
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }
  for (let i = 0; i < 48; i++) {
    ctx.rotate(Math.PI / 24);
    rect('#ffffe977', -0.55, radius + 25, 1.1, i % 6 === 0 ? 11 : 4);
  }
  ctx.restore();
  if (night) {
    for (let i = 0; i < 32; i++) {
      const a = random() * 6.28;
      const d = random() * 52;
      disk('#3e89ad12', sx + Math.sin(a) * d, sy + Math.cos(a) * d, random() * 9);
    }
  }

  // Long wind-swept cloud banks, with a narrow illuminated rim.
  function cloud(x: number, y: number, size: number, height: number, soft = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, height);
    const crest =
      'M-99 0Q-72 -2 -65 -6 Q-59 -17 -42 -15 Q-33 -30 -17 -23 C-13 -51 20 -54 25 -27 Q44 -35 48 -16 Q61 -17 64 -10 Q70 -11 77 -5 L133 -2 L62 -1 L43 3 L-44 3 Z';
    ctx.globalAlpha = soft ? 0.45 : 0.78;
    ctx.translate(0, -2);
    path(night ? '#b2effd' : '#fff0c6', crest);
    ctx.translate(0, 2);
    path(night ? gradient(-52, 4, '#42769d', '#5569a4') : gradient(-50, 3, '#ffe2bd', '#d68c92'), crest);
    path(night ? '#515f9a99' : '#ffe4ab9a', 'M-160 7L-71 4L22 7L-30 9Z M38 8L92 6L147 8Z');
    ctx.restore();
  }
  cloud(92, 57, -2.1, 1.14, true);
  cloud(1110, 78, -1.65, 0.82, true);
  cloud(32, 229, 3, 1.88);
  cloud(412, 214, 1.26, 0.6, true);
  cloud(788, 220, -1.87, 0.55, true);
  cloud(1140, 208, -2.7, 1.75);
  cloud(582, 254, -1.14, 0.41, true);

  // A few swifts trace the air currents.
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate((night ? 615 : 397) + i * 15, 150 - i * 4 + random() * 32);
    ctx.rotate(random() - 0.45);
    const s = random() * 0.74 + 0.3;
    ctx.scale(s, s);
    path(night ? '#203e76' : '#714c60', 'M-8 -3Q-2 -3 0 0Q3 -4 9 -3Q3 -2 0 2Q-3 -1 -8 -3');
    ctx.restore();
  }

  function airship(x: number, y: number, s: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, Math.abs(s));
    ctx.rotate(-0.09);
    const hull = night ? '#2e3160' : '#764958';
    path(hull, 'M32 -8L58 -23L69 -22L61 -8L66 13L57 14L37 6 M59 -3L74 -5V5L59 1');
    path(hull, 'M-42 9L-26 34L-6 12L15 34L40 8 M-27 12V30 M-16 12V34 M-2 12V32 M12 12V33 M25 9L12 36', 1.2);
    path(hull, 'M-36 29H25L14 38H-21Z M-16 24H9V30H-16Z M22 28H30L32 23L30 37L28 31H20Z');
    for (let w = -23; w < 13; w += 6) rect('#ffe6a9', w, 31, 3, 2);
    path(
      night
        ? gradient(-26, 19, '#91bfd1', '#5b6592', '#282953')
        : gradient(-26, 19, '#ffebac', '#d17963', '#694257'),
      'M-60 0C-57 -42 39 -27 61 -1C51 14 -49 40 -60 0'
    );
    path(
      hull,
      'M-59 0Q-5 -10 61 -1Q-8 -2 -59 1 M-35 -20Q-48 -3 -34 17Q-41 -5 -35 -20 M24 -18Q39 -3 24 15Q32 -2 24 -18'
    );
    path('#fff4ae69', 'M-60 1Q-6 7 57 0Q-4 10 -60 1 M-11 -24Q-17 -8 -9 20Q-14 -12 -11 -24');
    path('#ffeeac85', 'M-55 -7Q-35 -36 26 -16Q-37 -27 -55 -7');
    disk('#fff4d0', -10, 39, 2);
    glow(-10, 39, 9, '#ffd189');
    ctx.restore();
  }
  airship(night ? 136 : 963, 112, night ? -0.92 : 1.1);
  airship(night ? 227 : 893, 157, night ? -0.32 : 0.4);

  function ridge(y: number, scale: number, color: Paint) {
    let run = y;
    ctx.beginPath();
    ctx.moveTo(-10, 610);
    for (let x = -8; x < 1210; x += 4 * scale) {
      const v = x / scale;
      const target =
        y + scale * (27 * Math.sin(v * 0.017) + 14 * Math.sin(v * 0.049 + y) + 8 * Math.sin(v * 0.087));
      run += (target - run) * 0.27;
      ctx.lineTo(x, run + (random() - 0.5) * 9 * scale);
    }
    ctx.lineTo(1210, 610);
    ctx.fillStyle = color;
    ctx.fill();
  }

  ridge(
    262,
    1.24,
    night ? gradient(205, 354, '#4679a1', '#8ee4d9') : gradient(214, 337, '#cf8c9b', '#ffd8a8')
  );
  ridge(
    302,
    0.88,
    night ? gradient(262, 374, '#356193', '#7dcacc') : gradient(265, 365, '#946587', '#ffccaa')
  );

  const gold = night ? '#ffcc8b' : '#ffdfa1';
  function village(y: number, scale: number, color: Paint) {
    for (let x = -10; x < 1200; ) {
      const w = (8 + random() * 16) * scale;
      const base = y + 28 * Math.cos(x / 64) + 28 * Math.sin(x / 106);
      const spire = random() < 0.14;
      const top = base - (random() * 28 + (spire ? 33 : 0)) * scale;
      rect(color, x, top, w, 620 - top);
      const point = top - (spire ? 1.6 : 0.58) * w;
      path(color, `M${x - 2} ${top + 1} L${x + w / 2} ${point} L${x + w + 1} ${top + 1}`);
      if (spire) {
        rect(color, x + w / 2 - 0.5, point - 9, 1, 11);
        rect(color, x - 2, top + 7, w + 4, 2);
      } else {
        rect(color, x + w * 0.7, top - 10 * scale, w * 0.16, 10 * scale);
      }
      rect(night ? '#82eef926' : '#ffc88c46', x > sx ? x : x + w * 0.65, top, w * 0.35, y + 90 - top);
      for (let j = 0; j < 10; j++) {
        if (random() < (night ? 0.55 : 0.3)) {
          rect(
            gold,
            x + w * (0.18 + (j % 3) * 0.24),
            top + (4 + 7 * Math.floor(j / 3)) * scale,
            1.6 * scale,
            3 * scale
          );
        }
      }
      x += 0.94 * w;
    }
  }

  function aqueduct(y: number, size: number, color: Paint) {
    ctx.save();
    ctx.translate(-40, y);
    if (size > 1) ctx.transform(1, -0.043, 0, 1, 0, 0);
    ctx.scale(size, size);
    for (let x = 0; x < 1250 / size; x += 99) {
      ctx.save();
      ctx.translate(x, 0);
      path(color, 'M0 0H100V300H88V66C88 1 12 1 12 66V300H0Z M-4 57H16V63H-4Z M84 57H100V63H84Z');
      path('#170e3828', 'M12 66C12 1 88 1 88 66C88 19 12 19 12 66');
      rect(color, 0, -8, 100, 2);
      for (let i = 0; i < 99; i += 11) rect(color, i, -7, 2, 8);
      ctx.restore();
    }
    rect(night ? '#99f1fa6b' : '#ffdda16b', 0, 1, 1250 / size, 2);
    ctx.restore();
  }

  village(
    352,
    0.87,
    night ? gradient(248, 372, '#405985', '#6bb5c5') : gradient(228, 399, '#936380', '#d8959c')
  );
  aqueduct(
    349,
    0.69,
    night ? gradient(345, 414, '#445187', '#71afb6') : gradient(345, 432, '#936689', '#d69592')
  );
  const stone = night ? '#344877' : '#655276';
  const shade = night ? '#2a3761' : '#514563';
  const lit = night ? '#526997' : '#a6747b';

  function tower(x: number, y: number, s: number, mill = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, Math.abs(s));
    // Brick shaft with copper edging, a narrow gallery and a steeple.
    rect(stone, -29, 0, 58, 700);
    rect(shade, -42, 0, 14, 700);
    rect(lit, 25, 0, 4, 700);
    for (const h of [59, 71, 159, 269]) {
      rect(shade, -47, h, 81, 6);
      rect(lit, -31, h, 65, 2);
    }
    for (let h = 91; h < 253; h += 32) {
      for (let col = -16; col < 25; col += 13) {
        rect(shade, col - 2, h, 8, 18);
        disk(shade, col + 2, h, 4);
        if (random() < 0.47) {
          rect(gold, col, h, 4, 14);
          rect(shade, col, h + 5, 4, 2);
        }
      }
    }
    path(shade, 'M-46 1Q-30 -14 -8 -77Q3 -24 35 1Z');
    path(stone, 'M-31 1Q-15 -16 -8 -77 Q5 -30 35 1Z');
    path(lit, 'M-8 -77Q5 -30 35 1H23Q3 -24 -8 -77');
    rect(stone, -9, -93, 2, 24);
    disk(gold, -8, -81, 2);
    path(night ? '#f68b73' : '#af5047', 'M-8 -92Q-23 -86 -43 -95L-34 -88L-45 -84Q-23 -80 -8 -84Z');
    rect(shade, -47, -1, 81, 5);
    rect(lit, -35, -1, 69, 1.5);
    path(shade, 'M-48 58V47H35V58 M-47 47H36', 1.5);
    for (let i = -46; i < 37; i += 7) rect(shade, i, 48, 1.5, 11);
    ctx.translate(-1, 29);
    if (mill) {
      ctx.rotate(-0.48);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        path(night ? '#345587' : lit, 'M0 -24L-16 -36L-29 -97H0Z');
        path(shade, 'M0 -24L-16 -36L-29 -97H0V0 M-21 -60H0 M-24 -76H0 M-18 -46H0', 2.5);
        path('#9fc7d7', 'M-28 -91H0 M-27 -87H0', 2);
      }
      disk(shade, 0, 0, 11);
      disk(gold, 0, 0, 5);
    } else {
      disk(shade, 0, 0, 24);
      disk(lit, 0, 0, 22);
      disk(gradient(-20, 21, '#ffdf97', '#fcaf73'), 0, 0, 19);
      for (let j = 0; j < 12; j++) {
        ctx.rotate(Math.PI / 6);
        rect(stone, -0.9, -18, 1.8, 4);
      }
      path(shade, 'M-7 -9L0 0L12 -7', 2.8);
      disk(shade, 0, 0, 2.7);
    }
    ctx.restore();
  }
  if (night) {
    tower(990, 129, -1.07, true);
    tower(831, 238, -0.59, true);
    tower(112, 256, 0.66);
  } else {
    path(stone, 'M-10 87 Q115 220 246 132 Q313 251 358 237 M-10 124 Q134 237 246 132', 1.4);
    tower(245, 144, 1.02);
    tower(126, 219, 0.69);
    tower(360, 237, 0.405);
  }
  village(414, 1.42, gradient(266, 468, stone, shade));
  if (night) {
    glow(393, 288, 310, '#84edf6');
  } else {
    glow(752, 285, 313, '#ffda99');
  }
  rect(
    night ? gradient(176, 462, '#95fff900', '#7de2ea69') : gradient(148, 448, '#ffad8100', '#ffaf9294'),
    0,
    145,
    1200,
    470
  );
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(night ? -0.95 : 0.92);
  for (const offset of [-61, -23, -9, 47]) {
    const light = gradient(28, 612, '#fff7e500', night ? '#c5fdff12' : '#fff8b91c', '#fff9da00');
    path(light, `M${offset} 14L${2.5 * offset} 610H${2.5 * offset + 46}L${offset + 12} 14`);
  }
  ctx.restore();
  village(523, 1.58, gradient(378, 525, stone, '#262940'));
  rect(
    night ? gradient(275, 508, '#a9d6ff00', '#94ecff72') : gradient(265, 490, '#ffe7c000', '#ffb19290'),
    0,
    250,
    1200,
    368
  );
  aqueduct(448, 1.35, night ? '#384978' : '#805e7b');
  ridge(557, 1.87, night ? '#1a1f45' : '#35334f');
  rect(gradient(425, 610, '#13133300', '#181832b8'), 0, 358, 1200, 250);
  // Soft edge shading unifies the stage without darkening the central play area.
  const edge = ctx.createLinearGradient(0, 0, 1200, 0);
  edge.addColorStop(0, '#16152f45');
  edge.addColorStop(0.21, '#16152f00');
  edge.addColorStop(0.76, '#16152f00');
  edge.addColorStop(1, '#16152f45');
  rect(edge, 0, 0, 1200, 600);
  ctx.restore();
}

// The lee sides of the islands and balloons share the same sea-green shadows.
function drawCloudIslands({ ctx, random, gradient, rect, disk, glow, path }: Brushes) {
  rect(gradient(0, 460, '#328fa4', '#76d5c7', '#ffe8ac', '#ffcd8c', '#77b6b0'), 0, 0, 1200, 600);
  const sun = 395;
  glow(sun, 176, 305, '#fff896');
  disk('#ffffbf66', sun, 176, 62);
  disk(gradient(120, 235, '#ffffef', '#fff8ad'), sun, 176, 54);
  for (let x = -780; x <= 980; x += 80) {
    const edge = sun + x;
    const w = 12 + random() * 54;
    path('#fffae51a', `M${sun} 167L${edge} 570h${w}Z`);
  }
  // Wind-swept clouds over the sea of mist.
  for (let i = 0; i < 24; i++) {
    const x = random() * 1250,
      y = random() * 230 + 26;
    const span = 30 + random() * 125;
    path('#fffdcd40', `M${x - span} ${y}q${span} -8 ${span * 2.4} -5q${-span * 0.56} 4 ${-span * 2.4} 5`);
  }
  function cloudbank(y: number, height: number, light: string, shadow: string) {
    const body = gradient(y - height * 1.5, y + 54, light, shadow);
    let d = 'M-110 650';
    let x = -110;
    while (x < 1270) {
      const r = height * (0.38 + random() * 0.73);
      const top = y + height * (Math.sin(x * 0.013) * 0.33 + Math.cos(x * 0.027) * 0.19);
      d += `L${x} ${top} c${-0.2 * r} ${-0.44 * r} ${0.18 * r} ${-0.68 * r} ${0.45 * r} ${-0.63 * r}`;
      d += `c${0.45 * r} ${-0.82 * r} ${1.42 * r} ${-0.44 * r} ${1.49 * r} ${0.03 * r} q${0.6 * r} ${-0.06 * r} ${0.7 * r} ${0.6 * r}`;
      x += 2.1 * r;
    }
    d += 'L1300 650Z';
    path('#fffde384', d, 3);
    path(body, d);
  }
  cloudbank(280, 50, '#fffbd7', '#ffc68e');
  cloudbank(342, 63, '#fff4bb', '#ecb083');

  function island(x: number, y: number, scale: number, alpha: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    // Fractured basalt underside with a small waterfall evaporating into the mist.
    const d =
      'M-108 0L-99 24L-78 30L-64 55L-48 58L-36 86L-24 74L-12 103L15 94L33 67L55 64L76 29L92 25L108 -2Z';
    path(gradient(0, 108, '#376876', '#538e92', '#a8cabc'), d);
    path(
      '#396474',
      'M-85 0L-65 41L-52 34L-36 86L-24 74L-19 41L-3 64L-12 104L23 49L13 27L45 47L51 15L75 24L80 0Z'
    );
    path(
      '#ffecad88',
      'M105 -1L91 24L73 30L56 59L44 60L66 20L85 12L89 0Z M-8 105L11 60L8 86Z M-41 10L-32 35L-31 10Z'
    );
    path(
      gradient(8, 137, '#c0ffff', '#a3eddf99', '#abfffa00'),
      'M-69 -6L-65 161H-57L-55 -4M-53 -3L-51 120L-48 119V-5Z'
    );
    path(
      '#6c9f76',
      'M-111 0Q-90 -13 -53 -9Q9 -23 108 -5L104 4Q64 6 52 14Q37 4 3 6L-4 16Q-28 9 -43 8L-55 0L-77 9Z'
    );
    path('#ddeb91', 'M-109 -2Q-76 -13 -46 -11Q-5 -21 111 -6Q73 0 52 0L30 -5L19 -1L-16 -5L-33 -1L-63 -5Z');
    for (let i = 0; i < 21; i++) {
      const tx = random() * 179 - 94;
      const h = 14 + random() * 29;
      path(i % 2 ? '#2b716d' : '#408e72', `M${tx - 8} -8l8 ${-h}l7 ${h}Z`);
      path('#a5c879', `M${tx} ${-h - 8}l7 ${h}h-3Z`);
    }
    // A lighthouse and its keeper's cottage.
    path('#d3a376', 'M-6 -10L1 -79H24L31 -10Z M30 -10V-32H62V-10Z');
    path('#fff1c5', 'M13 -78H24L31 -10H15Z M47 -32H62V-10H47Z');
    path('#aa5649', 'M24 -32L41 -49L68 -32Z M-2 -47L0 -59H25L27 -47Z');
    path(
      '#285264',
      'M-4 -76H29V-83H-4Z M-3 -99L11 -112L28 -99Z M-1 -83V-99H26V-83Z M9 -10V-26H17V-10Z M38 -15V-25H44V-15Z'
    );
    path('#ffffcc', 'M3 -86V-97H10V-86Z M14 -86V-97H22V-86Z');
    glow(18, -91, 21, '#ffffc3');
    path('#436666', 'M11 -108V-129', 1.8);
    path('#cc604f', 'M11 -129L36 -125L11 -119Z');
    ctx.restore();
  }
  island(395, 276, 0.39, 0.4);
  island(294, 320, 0.25, 0.32);
  cloudbank(423, 82, '#fffde5', '#6aada4');
  island(163, 314, 0.96, 0.94);
  cloudbank(480, 58, '#ffefba', '#7eafb0');
  cloudbank(555, 98, '#a9d7bf', '#41647b');

  function balloon(x: number, y: number, scale: number, alpha: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.rotate(-0.085);
    ctx.globalAlpha = alpha;
    const hull = 'M0 -62C-72 -62 -68 10 -37 42L-14 70H14L37 42C68 10 72 -62 0 -62';
    path('#ffefb5', hull, 3.5);
    path(gradient(-64, 70, '#ffd678', '#ffeebc', '#db9657', '#584960'), hull);
    for (const sign of [1, -1]) {
      ctx.save();
      ctx.scale(sign, 1);
      path(
        gradient(-62, 69, '#ffbb6f', '#ec6650', '#8e4657', '#57475f'),
        'M0 -62C53 -57 54 -11 35 27L10 70H5C22 18 35 -55 0 -62'
      );
      path('#8a5b59', 'M52 -3Q38 23 26 6Q15 25 0 9V13Q15 29 26 10Q38 27 52 1Z');
      path('#ffe08a', 'M52 -3Q38 23 26 6Q15 25 0 9', 2);
      path('#745058', 'M27 8L12 69 M-14 68L-11 92 M-13 70L8 93', 1.5);
      disk('#ffe491', 26, 7, 3.5);
      ctx.restore();
    }
    path('#fffdcd83', 'M9 -60Q48 -53 51 -14Q53 -49 9 -60Z');
    path('#64485a', 'M-18 66H18V71H-18Z M-13 88H13L10 105H-10Z');
    rect('#ca8355', -13, 90, 26, 4);
    glow(0, 70, 16, '#fff4a6');
    ctx.restore();
  }
  balloon(221, 111, 0.92, 1);
  balloon(318, 183, 0.35, 0.74);
  balloon(1014, 70, 0.46, 0.7);
  for (let i = 0; i < 7; i++) {
    ctx.save();
    ctx.translate(451 + i * 15, 135 - i * 3 + random() * 20);
    ctx.rotate((random() - 0.5) * 0.75);
    path('#576766', 'M-7 -3Q-3 -3 0 0Q3 -4 7 -3Q3 -2 0 2Q-3 -1 -7 -3');
    ctx.restore();
  }
  rect(gradient(380, 540, '#26384500', '#4f488345'), 0, 380, 1200, 220);
}

// Fine vertical rays keep the aurora translucent over the stars.
function drawAuroraExpress({ ctx, random, gradient, rect, disk, glow, path }: Brushes) {
  rect(gradient(0, 518, '#10173e', '#292667', '#665497', '#b997c7', '#4a729d'), 0, 0, 1200, 600);
  for (let i = 0; i < 460; i++) {
    const x = random() * 1200,
      y = random() * 280,
      r = 0.35 + random() ** 7 * 1.25;
    disk('#fffcffb0', x, y, r);
    if (r > 1.38) {
      rect('#ffdfff99', x - 0.4, y - 5, 0.8, 10);
      rect('#ffdfff99', x - 3, y - 0.4, 6, 0.8);
    }
  }
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.transform(1, 0, -0.22, 1, 0, 0);
  for (const band of [0, 1]) {
    const color = band ? '#3be7c8' : '#935bff';
    const light = gradient(-132, 0, color + '00', color + '14', color + '60', color + 'b9', color + '00');
    let knots = 0;
    for (let x = 0; x < 1390; x += 2) {
      const t = x + band * 163;
      const y = 71 + band * 54 + 51 * Math.sin(t / 122) + 21 * Math.cos(t / 65) + 9 * Math.sin(t / 29);
      knots = knots * 0.94 + random() * 0.06;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, knots * 1.77 + 0.25);
      // Gradients use local coordinates, so each thread follows the folds of the curtain.
      ctx.globalAlpha = (0.6 + random() * 0.22) * (0.58 + 0.42 * Math.sin(t / 113));
      rect(light, 0, -132, 2.15, 132);
      ctx.restore();
    }
  }
  ctx.restore();
  glow(175, 104, 170, '#89cbf9');
  const moon = 'M0 -42A42 42 0 1 0 40 11A37 37 0 0 1 0 -42';
  ctx.save();
  ctx.translate(175, 104);
  ctx.rotate(-0.3);
  path('#c5f5ff', moon);
  ctx.restore();

  // Snowfields seen behind the valley railway.
  for (let layer = 0; layer < 2; layer++) {
    let x = -85;
    const base = layer ? 411 : 342;
    const rock = gradient(
      base - 160,
      base + 36,
      layer ? '#4a4c8b' : '#7c7ab6',
      layer ? '#8787b7' : '#a4c4d9'
    );
    while (x < 1210) {
      const h = 51 + 54 * Math.sin(x * 0.007 + layer) ** 2 + random() * 57 - layer * 27;
      const y = base - h;
      const w = 63 + random() * 42;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(w * 0.01, h * 0.01);
      ctx.transform(1, 0, Math.sin(x / 47) * 0.34, 1, 0, 0);
      path(rock, 'M-186 139L-114 68L-87 71L-43 37L-38 41L0 0L57 44L70 39L173 139Z');
      path(
        '#e2e7f366',
        'M-43 37L-38 41L0 0L57 44L30 31L8 19L16 30L-5 17L-33 56L-28 45L-46 56L-31 41L-49 45L-65 54Z'
      );
      path('#1f42804d', 'M0 0L57 44L70 39L173 139L19 139L-16 88L11 58L-2 52L9 41L-4 29L-4 19L18 31Z');
      ctx.restore();
      x += 63 + random() * 125;
    }
    rect(gradient(base - 62, base + 64, '#93bfe100', '#8dbadb'), 0, base - 63, 1200, 360);
  }
  for (let i = 0; i < 160; i++) {
    const x = random() * 1200,
      y = 396 + 18 * Math.sin(x / 141) + random() * 29;
    rect('#e9cea9bc', x, y, 2, 1.5);
  }

  ctx.save();
  ctx.translate(-12, 454);
  ctx.transform(1, -0.043, 0, 1, 0, 0);
  const iron = '#32385e';
  for (let i = 0; i < 13; i++) {
    ctx.save();
    ctx.translate(106 * i, 0);
    path('#48567e', 'M0 0H107V16H0Z M-8 17H8V178H-8Z M0 16L40 29L0 32Z');
    path(iron, 'M-7 15V173H-13V15H16V23L0 44V171H-3V22Z');
    path(iron, 'M0 70Q53 -24 107 70Q53 -8 0 70');
    for (let j = 0; j < 106; j += 13) rect(iron, j, 13, 2, 43 * (1 - j / 53) ** 2 + 8);
    ctx.restore();
  }
  rect(iron, 0, 0, 1300, 5);
  rect('#99a0c9', 0, 5, 1300, 1);
  for (let i = 0; i < 1300; i += 14) rect(iron, i, -6, 2, 6);
  rect(iron, 0, -7, 1300, 1);

  ctx.translate(724, -6);
  for (let i = 0; i < 24; i++) {
    const x = -i * 9 + random() * 8,
      y = -31 - 26 * (1 - Math.exp(-i * 0.25)) - random() * 13;
    disk('#fdeffe33', x, y, 6 + random() * i * 0.65);
  }
  for (let i = 1; i <= 5; i++) {
    const x = -i * 58 - 43;
    rect(iron, x, -18, 54, 17);
    rect(iron, x - 2, -19, 58, 3);
    rect('#c68a92', x, -16, 54, 2);
    for (let j = 0; j < 6; j++) rect('#ffde9c', x + 4 + 8 * j, -12, 5, 6);
    rect(iron, x + 54, -4, 5, 4);
  }
  path(iron, 'M-42 -3V-23H-22V-16H-2V-26H-6V-30H9V-26H5V-16H13V-7L21 0H-43Z');
  rect('#ffcf85', -38, -19, 11, 8);
  for (let x = -35; x < 9; x += 15) disk(iron, x, 0, 6);
  path('#ffe2ae55', 'M13 -12L96 -24L92 -3Z');
  glow(13, -12, 36, '#ffbd75');
  disk('#fffadb', 13, -12, 3.1);
  ctx.restore();
  rect(gradient(319, 526, '#9271b000', '#8ba5cc67', '#353a8170'), 0, 319, 1200, 260);
  // Dark spruce silhouettes at the edge of the valley.
  for (let x = 0; x < 1210; x += 6) {
    const y = 480 + 25 * Math.sin(x / 77) + random() * 29;
    path('#33355db0', `M${x} ${y}l-11 43h6l-10 31h30l-10 -31h6Z`);
  }
}
