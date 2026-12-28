type Brush = CanvasRenderingContext2D;
type Ink = string | CanvasGradient;
type Dice = () => number;
const TAU = Math.PI * 2;

function wash(c: Brush, top: number, bottom: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function rect(c: Brush, ink: Ink, x: number, y: number, w: number, h: number) {
  c.fillStyle = ink;
  c.fillRect(x, y, w, h);
}

function disc(c: Brush, ink: Ink, x: number, y: number, r: number, h = r) {
  c.beginPath();
  c.ellipse(x, y, r, h, 0, 0, TAU);
  c.fillStyle = ink;
  c.fill();
}

function glow(c: Brush, ink: string, x: number, y: number, radius: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, ink);
  g.addColorStop(1, ink.slice(0, 7) + '00');
  rect(c, g, x - radius, y - radius, radius * 2, radius * 2);
}

function paint(c: Brush, ink: Ink, d: string, width = 0) {
  const p = new Path2D(d);
  if (width) {
    c.lineWidth = width;
    c.strokeStyle = ink;
    c.stroke(p);
  } else {
    c.fillStyle = ink;
    c.fill(p);
  }
}

function ring(c: Brush, ink: string, r: number, weight = 1) {
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.lineWidth = weight;
  c.strokeStyle = ink;
  c.stroke();
}

function stars(c: Brush, roll: Dice, n: number, height: number, ink = '#fff7cb96') {
  for (let i = 0; i < n; i++) {
    const x = roll() * 1200;
    const y = roll() * height;
    const r = 0.4 + roll() * 1.2;
    disc(c, ink, x, y, r);
    if (i % 12 === 0) {
      disc(c, ink, x, y, r * 3, 0.6);
      disc(c, ink, x, y, 0.6, r * 4);
    }
  }
}

function coast(c: Brush, roll: Dice) {
  rect(c, wash(c, 0, 344, '#152155', '#254b86', '#2b93ae', '#83d7c9'), 0, 0, 1200, 345);
  stars(c, roll, 184, 249);
  c.save();
  c.translate(749, 95);
  glow(c, '#7cfffacf', 0, 0, 214);
  ring(c, '#d2fff733', 73);
  ring(c, '#d2fff74a', 66);
  paint(c, '#dcfff6', 'M-4 -56A56 56 0 1 0 55 10A47 47 0 0 1 -4 -56Z');
  disc(c, '#d3fff5', 28, -18, 4);
  c.restore();
  for (let i = 0; i < 46; i++) {
    const x = roll() * 1200;
    const y = 74 + roll() * 186;
    paint(c, '#acedfc22', `M${x - 88} ${y}l121 -8 122 1 -62 8 -124 -2Z`);
  }
  paint(
    c,
    '#3e91aa',
    'M0 241L91 175 182 236 336 223 405 265 522 261 645 318 846 229 890 228 919 188 1134 190 1200 154V345H0Z'
  );
  paint(
    c,
    '#266487',
    'M0 212L174 228 233 292 318 289 336 256 360 229 405 233 440 278 483 290 512 331 583 337 630 345H0Z'
  );
  // Lighthouse on the far promontory.
  c.save();
  c.translate(382, 130);
  paint(c, '#34517a', 'M-12 8H12L23 107H-25Z M-20 4H20V10H-20Z M-18 -17L0 -32L18 -17Z');
  paint(c, '#254062', 'M0 -29V-43M-19 5V-5H19V5M-14 -4V6M14 -4V6', 2);
  disc(c, '#ffdc93', 0, -43, 2.5);
  paint(c, '#74a9be', 'M-12 11H-4L-6 100H-22Z');
  paint(c, '#b0dcdd', 'M-12 11H12L13 22H-13Z M-16 51H16L17 65H-17Z');
  rect(c, '#1d4265', -14, -17, 28, 22);
  rect(c, '#ffe7ac', -10, -15, 20, 17);
  glow(c, '#ffcd78bc', 1, -6, 47);
  const beam = c.createLinearGradient(0, 0, 353, 0);
  beam.addColorStop(0, '#ffe7aa4d');
  beam.addColorStop(1, '#ffe7aa00');
  paint(c, beam, 'M5 -13L399 -112L377 3L5 -2Z');
  for (let y = 32; y < 97; y += 42) rect(c, '#173960', -4, y, 6, 11);
  c.restore();
  for (const [x, y, s] of [
    [528, 94, 1],
    [553, 103, 0.72],
    [581, 79, 1.36],
    [604, 75, 0.68],
    [816, 132, 1],
    [845, 116, 0.7],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    paint(c, '#183d65', 'M-12 -5Q-5 -6 0 -1Q8 -6 13 -4Q6 -4 0 2Q-5 -3 -12 -5');
    c.restore();
  }
  rect(c, wash(c, 344, 600, '#56acae', '#27758e', '#183c66', '#0e1b40'), 0, 344, 1200, 256);
  for (let i = 0; i < 280; i++) {
    const d = roll() ** 2;
    const x = i % 4 === 0 ? 749 + (roll() - 0.5) * (82 + d * 295) : roll() * 1200;
    disc(c, i % 4 === 0 ? '#bcffe886' : '#9af8e834', x, 345 + d * 246, 6 + roll() * 37, 0.5 + d * 1.5);
  }
  // Natural arches have irregular facets on both slopes and a reflected foot.
  for (const [x, y, s] of [
    [1040, 179, -0.62],
    [1223, 63, -1.14],
    [-15, 96, 1],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(s, Math.abs(s));
    const arch =
      'M-50 -30L32 -11L73 34L94 39L113 77L203 99L243 139L250 209L281 274H207L204 189L174 158L137 162L114 181L90 274H-50Z';
    c.save();
    c.translate(0, 548);
    c.scale(1, -1);
    paint(c, '#132b545e', arch);
    c.restore();
    paint(c, wash(c, 14, 282, '#152a51', '#164065', '#18335a'), arch);
    paint(
      c,
      '#286487',
      'M32 -11L73 34L94 39L113 77L203 99L243 139L250 209L281 274H253L223 165L198 129L167 112L181 135L101 97L62 44L74 82Z M87 176L138 148L114 181L90 274H53L82 221Z'
    );
    paint(c, '#62c5bf', 'M18 -15L37 -12L74 30L101 37L119 72L201 95L243 139L193 104L105 84L87 44L64 39Z');
    paint(c, '#102746a8', 'M-31 113L37 171L25 233L10 197L6 238L29 274H-31Z M-8 26L36 91L18 65L50 161L1 103Z');
    for (let i = 0; i < 16; i++)
      disc(c, '#9ef8e980', roll() * 281, 274 + roll() * 18, roll() * 35, 1 + roll());
    c.restore();
  }
}

function desert(c: Brush, roll: Dice) {
  rect(c, wash(c, 0, 467, '#613866', '#ce6878', '#ffaf6d', '#ffcd87', '#b75a64'), 0, 0, 1200, 600);
  glow(c, '#ffb854bd', 436, 128, 276);
  disc(c, '#ffd99b51', 436, 128, 86);
  disc(c, wash(c, 60, 196, '#fff0c0', '#ffc06e'), 436, 128, 68);
  for (let i = 0; i < 49; i++) {
    const x = roll() * 1420 - 120,
      y = roll() * 199 + 20;
    paint(c, i % 3 ? '#ffde991f' : '#a83f581f', `M${x} ${y}l225 -6 -163 11 -82 -4Z`);
  }
  for (let i = 0; i < 38; i++) {
    const x = i * 32,
      y = 218 + roll() * 78 + 44 * Math.sin(i * 0.58);
    const w = 12 + roll() * 23;
    rect(c, '#cf6c68', x - w, y, 2 * w, 185);
    if (i % 3 === 0) {
      disc(c, '#cf6c68', x, y, w, w * 1.26);
      rect(c, '#cf6c68', x - 1, y - 2 * w, 2, w);
    }
    for (let j = -1; j <= 1; j++) rect(c, '#90436570', x + j * w * 0.56 - 2, y + 8, 5, 15);
  }
  // Crystal minarets with bands of reflected sunset.
  for (const [x, y, s] of [
    [60, 141, 0.88],
    [316, 164, 0.52],
    [1022, 113, 0.85],
    [150, 104, 1.12],
    [849, 88, 1.32],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    paint(c, '#754060', 'M-24 56L-49 340H49L24 56Z M-24 70L-46 49H46L24 70Z');
    paint(c, '#b85565', 'M-24 66L-45 317H-21L-12 66Z M-44 52L-22 69H4L-19 52Z');
    for (const dir of [-1, 1]) {
      c.save();
      c.scale(dir, 1);
      paint(c, '#533459', 'M16 52Q59 12 27 -42Q77 3 42 52Z');
      paint(c, '#ffc580', 'M42 52Q77 3 27 -42Q80 -3 45 52Z M21 77L34 219L25 199Z');
      paint(c, '#ffd589', 'M12 53Q57 4 32 -33', 1.4);
      c.restore();
    }
    paint(c, '#ffce8a', 'M-46 49H46V54H-46Z M-29 67H29V71H-29Z M-30 126H30V130H-30Z');
    paint(c, '#4d3256', 'M-9 136L0 101L9 136L0 193Z');
    paint(c, '#be6a68', 'M-7 136L0 111V177Z');
    ring(c, '#ffd58d88', 32);
    ring(c, '#ffd58d4a', 36);
    for (let j = 0; j < 20; j++) {
      const a = (TAU * j) / 20;
      disc(c, '#ffe291ba', Math.sin(a) * 36, Math.cos(a) * 36, j % 5 ? 1 : 2.5);
    }
    paint(c, '#ffe4a2', 'M0 -48L22 0L0 45L-22 0Z');
    paint(c, '#f09476', 'M0 -43L20 0H0Z M0 41L-20 0H0Z');
    paint(c, '#c94b76', 'M0 41L20 0H0Z');
    paint(c, '#fff2c8', 'M0 -43L-20 0H0Z');
    glow(c, '#ffac5b87', 0, 1, 82);
    c.restore();
  }
  paint(c, '#ffea9f24', 'M430 134L846 79L843 92Z M849 87L1200 6V49Z M847 92L1200 196V237Z');
  for (let i = 0; i < 5; i++) {
    const y = 266 + 51 * i;
    const col = ['#d97364', '#b75362', '#92435f', '#6d3456', '#452951'][i];
    c.save();
    c.translate(i % 2 ? 1200 : 0, y);
    if (i % 2) c.scale(-1, 1);
    paint(c, col, 'M-4 -46C225 -74 286 114 607 11C874 -74 969 14 1207 -30V420H-4Z');
    paint(
      c,
      '#ffba72a1',
      'M-4 -46C225 -74 286 114 607 11C874 -74 969 14 1207 -30C882 38 845 -45 657 9C382 110 239 -41 -4 -46'
    );
    for (let j = 0; j < 45; j++) disc(c, '#ffd8773b', roll() * 1200, roll() * 45 + 37, 4 + roll() * 24, 0.8);
    c.restore();
    if (i === 1) {
      for (const [x, y, s] of [
        [242, 381, 0.5],
        [210, 374, 0.81],
        [1075, 367, -0.84],
        [1108, 366, 1.2],
        [1151, 364, -0.57],
      ]) {
        c.save();
        c.translate(x, y);
        c.scale(s, Math.abs(s));
        paint(
          c,
          '#76415c',
          'M-8 8Q-12 -30 10 -68Q-3 -30 5 8Z M8 -66Q-17 -98 -42 -56Q-19 -74 8 -66Q-17 -74 -17 -37Q-7 -58 9 -65Q26 -65 35 -39Q41 -70 9 -67Q30 -76 59 -59Q37 -96 9 -68Q27 -86 31 -99Q10 -94 9 -68Q-3 -95 -27 -95Q-7 -85 8 -66'
        );
        c.restore();
      }
    }
  }
}

function forest(c: Brush, roll: Dice) {
  rect(c, wash(c, 0, 520, '#b8e6ae', '#57b595', '#206775', '#14304b'), 0, 0, 1200, 600);
  for (let i = 0; i < 18; i++) {
    const x = i * 72 + roll() * 85;
    paint(c, '#16747540', `M${x} -13l14 0 61 530 -121 0 35 -288 -96 -173 101 144Z`);
  }
  for (let i = 0; i < 260; i++) disc(c, '#236c685e', roll() * 1200, 173 + roll() * 330, 16 + roll() * 63, 30);
  for (const x of [489, 541, 718, 910]) {
    paint(c, '#ffffba26', `M${x} 0l-296 493h${41 + (x % 102)}l211 -493Z`);
  }
  for (const dir of [1, -1]) {
    c.save();
    c.translate(dir === 1 ? 0 : 1200, 0);
    c.scale(dir, 1);
    paint(
      c,
      '#154151',
      'M0 0H125L113 149Q162 104 298 92L360 26L316 101Q167 128 114 222Q102 334 260 499L0 558Z'
    );
    paint(c, '#226256', 'M98 0L111 6L104 176Q147 123 217 110Q99 159 98 246L131 338L84 263Z');
    paint(c, '#0f3149', 'M0 81L36 140L53 318L177 454L0 533Z');
    c.restore();
  }
  // The loom houses hang like bobbins from the great canopy.
  for (const [x, y, s] of [
    [488, 179, 0.52],
    [1000, 209, 0.64],
    [792, 132, 0.93],
    [291, 158, 1.12],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    paint(c, '#1d4d52', 'M-24 -230V-32M24 -230V-32M0 -230V-55', 2.3);
    paint(
      c,
      '#193c50',
      'M0 -76Q-14 -30 -80 -1L-62 6L-48 74Q-18 90 0 129Q18 90 48 74L62 6L80 -1Q14 -30 0 -76Z'
    );
    paint(c, '#a95543', 'M-82 0Q-31 -23 0 -71Q31 -23 82 0L71 7H-71Z');
    paint(c, '#c9824c', 'M-79 -1Q-31 -23 0 -71L-23 -2Z M31 -3L2 -66L54 -3Z');
    paint(c, '#e9b669', 'M-82 0H82V4H-82Z M-58 64H58V69H-58Z M-44 -27H44L38 -23H-38Z');
    for (let j = -2; j <= 2; j++) {
      rect(c, '#82504a', j * 21 - 9, 9, 18, 53);
      rect(c, '#fdb56d', j * 21 - 6, 18, 12, 30);
      rect(c, '#573646', j * 21 - 6, 32, 12, 2);
      rect(c, '#573646', j * 21 - 1, 16, 2, 32);
      glow(c, '#ffb75957', j * 21, 33, 29);
    }
    paint(c, '#9c634c', 'M-47 73H47L0 98Z');
    paint(c, '#e6a659', 'M-25 103H25M-14 110H14M0 110V148', 3);
    rect(c, '#e6a659', -12, 116, 24, 2);
    rect(c, '#e6a659', -12, 133, 24, 2);
    for (let j = 0; j < 5; j++) {
      const sy = j * 3 + 119;
      paint(c, j % 2 ? '#ed976a' : '#c9525c', `M-9 ${sy}l18 1`, 3);
    }
    paint(c, '#faa655ba', 'M9 121Q30 134 12 159Q-1 173 28 190', 1.6);
    disc(c, '#693c41', 0, -27, 13);
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8;
      paint(c, '#ffc880', `M0 -27l${Math.sin(a) * 11} ${Math.cos(a) * 11}`, 1.5);
    }
    disc(c, '#e5a759', 0, -27, 4);
    disc(c, '#ffc777', 0, 146, 5, 9);
    glow(c, '#ffd55b84', 0, 146, 22);
    c.restore();
  }
  paint(
    c,
    '#16434e',
    'M370 152Q561 315 729 135 M370 159Q561 342 729 142 M858 134Q905 258 953 213 M341 183Q416 246 458 180',
    2
  );
  for (let i = 0; i < 18; i++) {
    const x = roll() * 1200,
      h = 32 + roll() * 109;
    paint(c, '#215749', `M${x} 0q12 46 0 ${h}`, 2);
    for (let j = 12; j < h; j += 11) disc(c, '#2d7759', x + 7 + Math.sin(j) * 5, j, 5, 8);
  }
  for (const [y, ink] of [
    [-25, '#408653'],
    [-41, '#185449'],
    [425, '#184550'],
    [512, '#123248'],
  ] as const) {
    for (let i = 0; i < 63; i++) {
      const x = roll() * 1200;
      const gap = 146 * Math.sin((Math.PI * x) / 1200) ** 6;
      const h = y + roll() * 41 + (y < 0 ? -gap * 0.42 : gap);
      const r = roll() * 68 + 20;
      disc(c, ink, x, h, r, r * 0.59);
      for (let j = 0; j < 12; j++)
        disc(c, ink, x + (roll() - 0.5) * 2 * r, h + (roll() - 0.5) * r, 4 + roll() * 13, 9);
    }
  }
  glow(c, '#ffffbd94', 615, 34, 198);
  stars(c, roll, 74, 444);
}

function glacier(c: Brush, roll: Dice) {
  rect(c, wash(c, 0, 483, '#14194f', '#2e438c', '#ba9ee3', '#608bd1', '#213465'), 0, 0, 1200, 600);
  stars(c, roll, 208, 238);
  // Overlapping curtains of aurora. Draw individual folds on the ridges.
  for (let row = 0; row < 2; row++) {
    const edge = (x: number) =>
      64 + row * 45 + 38 * Math.cos(x / 114 + row * 2) + 14 * Math.sin(x / 47 + row);
    const tint = row ? '#86ffd9' : '#c497ff';
    const ribbon = new Path2D();
    ribbon.moveTo(-80, -132);
    for (let x = -80; x <= 1300; x += 3) {
      const y = edge(x);
      ribbon.lineTo(x, y);
      const h = 36 + roll() * 98;
      const shade = wash(c, y - h, y, tint + '00', tint + '49');
      paint(c, shade, `M${x} ${y}l${h * 0.27} ${-h}`, 1 + roll() * 5);
    }
    ribbon.lineTo(1400, -132);
    ribbon.closePath();
    c.fillStyle = wash(c, 0, 178, tint + '00', tint + '75');
    c.fill(ribbon);
    c.strokeStyle = tint + '80';
    c.lineWidth = 2;
    c.stroke(ribbon);
  }
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < 11; i++) {
      c.save();
      c.translate(i * 143 + roll() * 88 - 60, 152 + layer * 106 + roll() * 104);
      const scale = 0.52 + roll() * 0.72;
      c.scale(scale, scale);
      paint(c, layer ? '#36508d' : '#697cc3', 'M-530 662L-58 60L-45 58L0 0L42 62L57 68L498 662Z');
      paint(
        c,
        layer ? '#6689c5' : '#9da9e0',
        'M-508 662L-58 60L-45 58L0 0L-15 72L-38 80L-33 99L-63 137L-65 129L-258 662Z'
      );
      paint(
        c,
        '#dbe8ffb8',
        'M-128 153L-58 60L-45 58L0 0L42 62L57 68L86 107L26 62L4 34L10 74L-12 48L-38 90L-48 81L-74 114L-72 100Z'
      );
      c.restore();
    }
  }
  for (const [x, y, s] of [
    [487, 114, 0.46],
    [680, 132, 0.84],
    [928, 38, 1.06],
    [255, 64, 1.28],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    // Tapered streams break into upward-curving droplets beneath the ice.
    for (let side = -1; side <= 1; side++) {
      c.save();
      c.translate(side * 23, 0);
      const top = 14 + Math.abs(side) * 44;
      paint(
        c,
        wash(c, top, 420, '#b5eaff', '#4edbed', '#477fef00'),
        `M0 ${top}Q15 177 25 433H-17Q7 191 0 ${top}`
      );
      paint(
        c,
        wash(c, top, 372, '#cdffffbb', '#cdffff00'),
        `M0 ${top}Q7 126 -2 378 M3 ${top + 55}L13 344`,
        1.8
      );
      for (let i = 0; i < 21; i++) {
        const ty = roll() * 131 + top;
        const dx = roll() * 54 - 27;
        disc(c, '#c6ffffc7', dx, ty, roll() * 2, 2 + roll() * 5);
      }
      c.restore();
    }
    glow(c, '#77ffffff', 0, 103, 45);
    paint(c, '#2a538b', 'M-80 44L-27 109H15L75 43L44 28L32 -2L-4 18L-22 3L-59 36Z');
    paint(c, '#5685bd', 'M-80 44L-27 109L-39 64L18 77L34 47Z');
    paint(c, '#d6f9ff', 'M-80 44L-59 36L-22 3L-4 18L32 -2L44 28L75 43L15 51L-10 42L-20 58Z');
    paint(c, '#77c8e7', 'M-78 43L-44 39L-22 3L-23 34L0 35L32 -2L10 41L52 39L15 51L-10 42L-20 58Z');
    paint(c, '#8fd7ec', 'M-68 54L-59 90L-52 63Z M41 79L45 118L57 59Z M-28 109L-19 136L-13 109Z');
    c.restore();
  }
  rect(c, wash(c, 295, 554, '#4a70bd00', '#487ad7a3', '#1a3374'), 0, 295, 1200, 305);
  for (const dir of [1, -1]) {
    c.save();
    c.translate(dir === 1 ? 0 : 1200, 0);
    c.scale(dir, 1);
    paint(c, '#253566', 'M0 58L92 178L129 326L245 438L399 607H0Z');
    paint(c, '#4d6baa', 'M49 125L92 178L129 326L245 438L162 411L120 339L99 337Z');
    paint(
      c,
      '#99b5e3',
      'M0 58L92 178L103 216L47 141L36 151Z M112 281L129 326L245 438L159 376L153 391L124 347Z'
    );
    c.restore();
  }
}

function finale(c: Brush, roll: Dice) {
  rect(c, wash(c, 0, 541, '#16153d', '#383475', '#754f91', '#ce7880', '#3c2459'), 0, 0, 1200, 600);
  stars(c, roll, 246, 416);
  c.save();
  c.translate(600, 206);
  glow(c, '#fdb87d67', 0, 0, 368);
  const brass = '#f7be78aa';
  const shadow = '#3d2856';
  disc(c, wash(c, -195, 195, '#252456', '#59417b', '#97618a'), 0, 0, 183);
  ring(c, shadow, 193, 20);
  ring(c, brass, 201, 2);
  ring(c, brass, 184, 3);
  ring(c, brass, 149, 2);
  ring(c, brass, 146);
  ring(c, brass, 97);
  for (let i = 0; i < 60; i++) {
    c.rotate(TAU / 60);
    if (i % 5 === 0) {
      paint(c, brass, 'M-5 -175L0 -180L5 -175L0 -150Z');
      paint(c, shadow, 'M-7 -202V-219L0 -236L7 -219V-202Z');
      paint(c, brass, 'M-3 -213L0 -224L3 -213Z');
      paint(c, '#ffc27f38', 'M0 -142Q-93 -100 0 -41Q93 -100 0 -142Z', 1.45);
    } else rect(c, brass, -1, -176, 2, 9);
    disc(c, brass, 0, -193, 1.6);
  }
  for (let i = 0; i < 16; i++) {
    c.rotate(TAU / 16);
    paint(c, '#ffbe8547', 'M0 -106L9 -42L0 -23L-9 -42Z');
  }
  paint(
    c,
    shadow,
    'M-78 -57L-67 -56L0 -6L93 -110L109 -115L103 -100L7 0L28 18L15 20L1 8L-14 27L-24 24L-6 2L-72 -42Z'
  );
  paint(c, brass, 'M-76 -55L0 1L107 -112', 2.5);
  disc(c, shadow, 0, 0, 18);
  disc(c, brass, 0, 0, 13);
  glow(c, '#ffbd5882', 0, 0, 82);
  // Tilted elliptical orbits sweep behind both wings of the theatre.
  for (const [angle, r, h, planet] of [
    [0.28, 481, 109, -0.42],
    [-0.31, 427, 122, 3.46],
    [-0.16, 382, 155, 0.57],
  ]) {
    c.save();
    c.rotate(angle);
    c.beginPath();
    c.ellipse(0, 0, r, h, 0, 0, TAU);
    c.strokeStyle = '#ffda9566';
    c.lineWidth = 1.5;
    c.stroke();
    c.translate(r * Math.cos(planet), h * Math.sin(planet));
    disc(c, wash(c, -28, 28, '#ffdba0', '#d2876c', '#62385f', '#2b2558'), 0, 0, 28);
    paint(c, '#ffdf9e99', 'M-27 -6C-69 6 -28 12 10 3Q70 -8 27 -10', 3);
    c.restore();
  }
  c.restore();
  for (const dir of [1, -1]) {
    c.save();
    c.translate(dir === 1 ? 0 : 1200, 0);
    c.scale(dir, 1);
    for (let i = 0; i < 8; i++) {
      const x = 192 + i * 126,
        h = 48 + roll() * 119;
      rect(c, '#ffde855c', x, 0, 1, h);
      disc(c, '#ffd6939e', x, h, 3.2);
    }
    paint(c, '#231e43', 'M0 0H144V400L495 462L564 600H0Z');
    for (let i = 0; i < 4; i++) {
      const x = 36 + i * 23;
      rect(c, '#604062', x, 0, 16, 418);
      rect(c, '#da926b', x, 0, 3, 418);
    }
    paint(c, '#381836', 'M0 0H353Q282 97 71 213Q91 336 163 453H0Z');
    for (let j = 0; j < 5; j++) {
      const x = 333 - j * 67;
      const start = 76 - j * 17;
      paint(
        c,
        wash(c, 0, 381, '#7a2345', '#4c1841', '#a13650', '#53173b'),
        `M${x} 0 Q${x - 58} 103 ${start} 211L${start + 66} 437L${start + 23} 410L${start - 12} 211Q${x - 104} 78 ${x - 21} 0Z`
      );
    }
    paint(c, '#eaae6f', 'M337 0Q279 97 71 213L147 435M0 201L76 220M0 209L76 228', 3);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(0, 327 + 73 * i);
      paint(c, wash(c, 0, 173, '#76405f', '#331d47', '#211b3f'), 'M0 0Q331 29 575 162V301H0Z');
      paint(c, '#efae727c', 'M0 0Q331 29 575 162', 3);
      for (let j = 0; j < 30; j++) {
        const x = j * 17 + 22;
        disc(c, '#ffbe7e85', x, 21 + x * 0.067 + x * x * 0.00037, 2.4, 3.5);
      }
      c.restore();
    }
    c.restore();
  }
}

/** Rendered only while the scene builds its cached backdrop. */
export function drawScenery(c: Brush, id: number) {
  let seed = id + 236;
  const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const paintSet = [coast, desert, forest, glacier, finale][id - 16];
  paintSet(c, roll);
  // Keep pale echoes legible over the lower part of every set.
  rect(c, wash(c, 240, 578, '#17163000', '#15163025', '#13142f92', '#0c122fd6'), 0, 240, 1200, 360);
  c.restore();
}
