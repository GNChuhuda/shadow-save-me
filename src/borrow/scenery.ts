// Both views share a 1000-unit skyline. Only the depth of the playing plane
// stretches on phones, so circles, roofs and windows keep their proportions.
type C = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
type Roll = () => number;
const tau = Math.PI * 2;

function fade(c: C, top: number, bottom: number, ...stops: string[]) {
  const g = c.createLinearGradient(0, top, 0, bottom);
  stops.forEach((ink, i) => g.addColorStop(i / (stops.length - 1), ink));
  return g;
}

function rect(c: C, ink: Paint, x: number, y: number, w: number, h: number) {
  c.fillStyle = ink;
  c.fillRect(x, y, w, h);
}

function oval(c: C, ink: Paint, x: number, y: number, w: number, h = w) {
  c.fillStyle = ink;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, tau);
  c.fill();
}

function haze(c: C, color: string, x: number, y: number, radius: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  rect(c, g, x - radius, y - radius, radius * 2, radius * 2);
}

function shape(c: C, ink: Paint, d: string, stroke = 0) {
  const p = new Path2D(d);
  if (stroke) {
    c.lineWidth = stroke;
    c.strokeStyle = ink;
    c.stroke(p);
  } else {
    c.fillStyle = ink;
    c.fill(p);
  }
}

function glint(c: C, x: number, y: number, r: number) {
  oval(c, '#fff6ce', x, y, r, 1);
  oval(c, '#fffdf0', x, y, 1.3, r * 1.4);
}

function horizon(c: C, y: number, night: boolean, roll: Roll) {
  const sky = night ? ['#1d2759', '#46449b', '#997bcc', '#ffbb9b'] :
    ['#824c89', '#ec7c81', '#ffac73', '#ffdf91'];
  rect(c, fade(c, 0, y, ...sky), 0, 0, 1000, y + 1);
  const x = night ? 604 : 473;
  const cy = y * (night ? 0.39 : 0.63);
  const r = Math.min(101, y * (night ? 0.235 : 0.347));
  if (night) {
    for (let i = 0; i < 154; i++) oval(c, '#fff2d5a8', roll() * 1000, roll() * y * 0.81, 0.35 + roll());
    c.save();
    c.scale(1, y / 200);
    shape(c, '#8ab8ff22', 'M-5 101C173 133 228-6 525 8C327 23 193 156-5 130Z');
    shape(c, '#aadeff30', 'M70 132C242 113 247 15 515 17Q413 19 309 64Q145 136 70 132');
    shape(c, '#edc3ff28', 'M748 111Q836 5 1005 7L1005 28Q864 30 748 111');
    c.restore();
    haze(c, '#fdb8c577', x, cy, r * 3.9);
    c.save();
    c.translate(x, cy);
    c.scale(r / 40, r / 40);
    shape(c, '#ffdf9f', 'M5-40A40 40 0 1 0 39 12A35 35 0 0 1 5-40');
    shape(c, '#fffad1', 'M5-40A40 40 0 1 0 39 12A38 38 0 1 1 5-40');
    glint(c, 16, -12, 4.8);
    c.restore();
  } else {
    haze(c, '#ffbc64ed', x, cy, r * 3.9);
    oval(c, '#ffed873a', x, cy, 1.32 * r);
    oval(c, '#fff79e55', x, cy, 1.1 * r);
    oval(c, fade(c, cy - r, cy + r, '#fffdd8', '#ffed9c', '#ffcc73'), x, cy, r);
  }
  c.save();
  c.scale(1, y / 200);
  for (let i = 0; i < 29; i++) {
    const px = roll() * 1120 - 60;
    const py = 17 + roll() * 124;
    const w = 20 + roll() * 160;
    oval(c, night ? '#f7c0ff19' : '#ffdfab36', px, py, w, roll() * 3);
  }
  const mountains = night ? ['#7464ab', '#a785bf', '#635599', '#4d4380'] :
    ['#de7977', '#ffb477', '#bf6572', '#8f4e72'];
  shape(c, mountains[0], 'M0 64L104 91L173 77L230 111L290 122L375 164L427 156L524 177L631 127L667 136L784 88L833 102L915 59L1000 76V204H0Z');
  shape(c, mountains[1], 'M173 77L256 133L230 111ZM290 122L309 146L375 164ZM631 127L569 174L524 177ZM784 88L733 125L667 136ZM915 59L894 98L833 102Z');
  shape(c, mountains[2], 'M0 100L65 95L153 135L172 127L242 151L316 148L409 190L515 189L563 185L645 150L715 148L830 117L898 111L1000 74V205H0Z');
  shape(c, mountains[3], 'M0 111L154 158L251 163L316 185L465 202L600 190L734 159L765 162L841 137L928 143L1000 96V201H0Z');
  rect(c, fade(c, 86, 200, '#ffbe9200', night ? '#f699c436' : '#ffcc6e43'), 0, 86, 1000, 114);
  c.restore();
}

// Stagger lit gables and chimneys on the hillsides, leaving the water below
// the sun clear. The two faces share the same eave and ridgeline.
function town(c: C, y: number, night: boolean, roll: Roll) {
  const base = night ? ['#383568', '#454475', '#292d5b'] : ['#6c3f62', '#9d5070', '#583758'];
  const bright = night ? ['#585998', '#786ba5'] : ['#ce696b', '#ee9072'];
  for (let row = 0; row < 2; row++) {
    let x = -40;
    while (x < 1000) {
      const w = (row ? 40 : 21) + roll() * (row ? 47 : 25);
      const riseFactor = (0.09 + Math.abs(465 - x) * 0.00049) * (0.69 + roll() * .73);
      const top = Math.min(y - 9, y * (1 - riseFactor) + row * 24);
      if (night || x < 353 - row * 95 || x > 580 + row * 104) {
        const left = x < 480;
        const front = left ? x + w * .47 : x;
        const back = left ? x : x + w * .53;
        const rise = w * (0.18 + roll() * .31);
        rect(c, base[row ? 2 : 0], back, top - 3, w * .48, y - top + 4);
        rect(c, bright[row], front, top - 3, w * .54, y - top + 4);
        shape(c, base[1], `M${x - 3} ${top}l${w * .27 + 3} ${-rise}h${w * .46}l${w * .27 + 3} ${rise}Z`);
        shape(c, base[0], `M${front} ${top}l${w * .26} ${-rise}l${w * .28} ${rise}Z`);
        rect(c, base[0], x - 2, top, w + 5, 3);
        if (roll() < .5) rect(c, base[0], x + w * .19, top - rise - 6, w * .08, rise + 6);
        for (let yy = top + 7; yy < y - 7; yy += 13) {
          for (let j = 1; j <= 2; j++) {
            rect(c, roll() < .5 ? '#ffd893' : base[0], front + j * w * .16, yy, 3.5, 6);
          }
          if (roll() < .33) rect(c, '#ffc77d', back + w * .25, yy, 3, 6);
        }
      }
      x += w - 1;
    }
  }
}

function beacon(c: C, y: number) {
  const s = y / 210;
  c.save();
  c.translate(802, y);
  c.scale(s, s);
  shape(c, '#50304f', 'M-107 0L-79-14L-52-14L-31-26L52-33L93-12L163-9L178 0Z');
  shape(c, '#ffb86b', 'M-107 0L-80-16L-56-15L-33-28L-13-29L-32-22L-52-11L-79-11Z');
  shape(c, '#663353', 'M-15-135L-27-22H28L15-135Z');
  shape(c, '#f59c6e', 'M-15-135L-27-22H-3L-1-135Z');
  shape(c, '#ffdc8c', 'M-15-135L-27-22H-20L-10-135Z');
  shape(c, '#ae4253', 'M-16-121H-1V-98H-19ZM-22-72H-2V-49H-25Z');
  shape(c, '#482e54', 'M-24-140H24L17-129H-17ZM-23-166L0-184L23-166ZM-18-166H18V-141H-18Z');
  shape(c, '#ffbb61', 'M-22-166L0-184L-9-166Z');
  rect(c, '#fff3a5', -14, -163, 27, 20);
  shape(c, '#553251', 'M-6-166V-142M6-166V-142M-29-138H29V-150H-29V-138M0-181V-192', 2);
  oval(c, '#ffec99', 0, -192, 2.4);
  haze(c, '#ffe37eca', 0, -153, 40);
  for (let i = 0; i < 3; i++) rect(c, '#2f2546', -6, -108 + i * 34, 7, 14);
  c.restore();
}

function water(c: C, h: number, y: number, roll: Roll) {
  rect(c, fade(c, y, h, '#ffbd80', '#f99474', '#d7777a', '#945879', '#5d4672'), 0, y, 1000, h - y);
  const light = fade(c, y, h, '#fff7acb0', '#ffd07567', '#ffc07838', '#ffc07800');
  for (let i = 0; i < 6; i++) {
    const w = 26 + i * 22;
    c.globalAlpha = .43;
    shape(c, light, `M${475 - w} ${y}h${2 * w}L${475 + 2.3 * w} ${h}H${475 - 2.3 * w}Z`);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 560; i++) {
    const d = roll() ** 1.7;
    const x = i % 4 ? roll() * 1000 : 475 + (roll() - .5) * (160 + d * 205);
    const lit = Math.abs(x - 475) < 85 + d * 110;
    const ink = lit ? '#fff6bb8f' : i % 3 ? '#ffd69352' : '#8f49614a';
    oval(c, ink, x, y + d * (h - y), (7 + roll() * 42) * (.45 + d), (0.47 + roll() * 1.25) * (d + .7));
  }
  for (let i = 0; i < 100; i++) {
    const x = roll() * 1000;
    const depth = roll() * (16 + Math.abs(x - 464) * .058);
    if (x < 322 || x > 632) oval(c, '#81395642', x, y + depth, 7 + roll() * 41, roll() * 2);
  }
  for (let i = 0; i < 26; i++) {
    const d = roll();
    oval(c, '#7f486644', 802 + (roll() - .5) * (24 + d * 47), y + 64 * d, 6 + roll() * 24, 1.7);
  }
  rect(c, '#ffecae99', 260, y, 370, 1.6);
  for (const [x, scale] of [[353, .62], [387, .41], [638, .75]]) {
    c.save();
    c.translate(x, y + 6);
    c.scale(scale, scale);
    shape(c, '#a9566a', 'M-17 0H18L12 6H-10ZM0-3H-14L0-35Z');
    shape(c, '#fff3a8', 'M2-3V-29L14-3Z');
    oval(c, '#ffe98498', 4, 9, 25, 1.5);
    c.restore();
  }
}

function tower(c: C, x: number, y: number, scale: number, clock: boolean) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  shape(c, '#272958', 'M-28 0V-101L-37-114H-27V-136L-31-141L-17-153L0-215L17-153L31-141L27-136V-114H37L28-101V0Z');
  shape(c, '#55518d', 'M0-215L17-153L31-141H5ZM-28 0V-101H6V0ZM-27-114V-136H6V-114Z');
  shape(c, '#ffad85', 'M0-215L-16-152L-31-141L-11-151ZM-36-114H5L8-111H-34Z');
  shape(c, '#2b2557', 'M0-209V-227M-30-139H30M-37-113H37', 3);
  oval(c, '#ffcd85', 0, -227, 3);
  for (const dx of [-21, -7, 12]) {
    shape(c, '#ffcc90', `M${dx} -116v-10q4-11 8 0v10Z`);
    rect(c, '#ff9969', dx + 1, -121, 6, 5);
  }
  if (clock) {
    oval(c, '#212354', -9, -78, 15, 17);
    oval(c, '#ffe6a3', -9, -78, 12, 14);
    shape(c, '#634e6f', 'M-15-83L-9-78L-6-88', 2.3);
    haze(c, '#ffb07860', -9, -78, 37);
  }
  for (let i = 0; i < 3; i++) rect(c, '#ffcb89', -22 + 10 * i, -47, 4, 13);
  c.restore();
}

function terrace(c: C, h: number, y: number, roll: Roll) {
  const top = y + 19;
  rect(c, fade(c, y, h, '#a79fd6', '#97a9df', '#8e98cf', '#717cb4', '#53548c'), 0, y, 1000, h - y);
  haze(c, '#ffcaad55', 580, y, 389);
  // Laid slate diamonds recede towards the city. Back and front edges of
  // adjacent tiles share vertices to avoid swimming seams while resizing.
  const rowY = (r: number) => top + 19 * r + 0.54 * r * r;
  for (let r = 0; rowY(r) < h; r++) {
    const a = rowY(r), b = rowY(r + 1), d = rowY(r + 2);
    for (let x = r % 2 ? -60 : 0; x <= 1060; x += 120) {
      const ink = ['#dde9ff0a', '#7286d016', '#44357b12', '#ffdfe814'][Math.floor(roll() * 4)];
      shape(c, ink, `M${x} ${a}L${x + 60} ${b}L${x} ${d}L${x - 60} ${b}Z`);
      shape(c, '#4b539044', `M${x - 60} ${b}L${x} ${a}L${x + 60} ${b}`, 1.4);
      shape(c, '#d5e3ff3b', `M${x} ${a + 2}L${x + 60} ${b + 2}`, 1);
      if (!(r % 4) && !(x % 240)) {
        shape(c, '#d9eaff78', `M${x} ${b - 4}l11 4 -11 4 -11-4Z`);
      }
    }
  }
  // Low crenellated parapet with bevelled stone caps.
  rect(c, '#494377', 0, y - 3, 1000, 22);
  for (let x = -36; x < 1000; x += 98) {
    rect(c, '#625793', x, y - 3, 96, 17);
    rect(c, '#8b7db7', x, y - 6, 96, 9);
    rect(c, '#f8b9ae', x, y - 6, 96, 2);
    if ((x + 36) % 196 === 0) {
      rect(c, '#474075', x, y - 22, 26, 41);
      rect(c, '#62548e', x, y - 22, 17, 41);
      rect(c, '#8a78ac', x - 3, y - 26, 32, 8);
      rect(c, '#ffcfab', x - 3, y - 26, 32, 2);
      shape(c, '#51438940', `M${x} ${top}h26l${(x - 585) * .16} 42h-31Z`);
    }
  }
}

function foreground(c: C, h: number, night: boolean, roll: Roll) {
  const dark = night ? '#191e47' : '#352341';
  rect(c, fade(c, h * .89, h, dark + '00', dark + '7c'), 0, .89 * h, 1000, .11 * h);
  for (const side of [1, -1]) {
    c.save();
    c.translate(side === 1 ? 0 : 1000, h);
    c.scale(side, Math.min(1.5, h / 660));
    if (night) {
      shape(c, '#343367', 'M0-76L182 0H0Z');
      shape(c, '#6c6ba1', 'M0-80L197 0H173L0-70Z');
      shape(c, '#d29aa5', 'M0-81L200 0H194L0-77Z');
      for (let i = 0; i < 8; i++) shape(c, dark, `M${i * 20} ${i * 8 - 69}l-55 80h-6Z`);
    } else {
      shape(c, dark, 'M0-61L31-49L66-53L86-34L130-31L173-13L282 0H0Z');
      shape(c, '#79415a', 'M36-48L65-53L87-34L58-42ZM96-28L132-31L175-13L141-18Z');
    }
    for (let i = 0; i < 32; i++) {
      const x = roll() * 156;
      const len = (1 - x / 199) * (29 + roll() * 76);
      c.save();
      c.translate(x, 3);
      c.rotate(roll() - .41);
      shape(c, i % 6 ? dark : night ? '#444075' : '#6b354f', `M0 0Q-14 ${-len * .48} 3 ${-len}Q12 ${-len * .5} 0 0`);
      c.restore();
    }
    c.restore();
  }
}

export function paintScenery(c: C, level: 21 | 22, height: number): void {
  let state = 487 + level;
  const roll = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const night = level === 22;
  const y = height * .3;
  c.save();
  horizon(c, y, night, roll);
  town(c, y, night, roll);
  if (night) {
    tower(c, 811, y, y / 349, false);
    tower(c, 196, y, y / 267, true);
    terrace(c, height, y, roll);
  } else {
    beacon(c, y);
    water(c, height, y, roll);
  }
  foreground(c, height, night, roll);
  c.restore();
}

export function paintLight(c: C, level: 21 | 22, height: number, t: number): void {
  const y = height * .3;
  c.save();
  if (level === 21) {
    c.save();
    c.translate(802, y - 153 * y / 210);
    c.rotate(.17 * Math.sin(t * .5));
    const beam = c.createLinearGradient(0, 0, -330, 0);
    beam.addColorStop(0, '#ffe79c63');
    beam.addColorStop(1, '#ffdf8400');
    shape(c, beam, 'M0-5L-345-54V46L0 5Z');
    haze(c, '#fffdd59e', 0, 0, 22 + 15 * Math.sin(t * 1.2));
    c.restore();
    for (let i = 0; i < 5; i++) {
      const x = (190 + i * 32 + t * 12) % 1150 - 80;
      const py = y * (.19 + .042 * (i % 3)) + 6 * Math.sin(t + i);
      const wing = 5 * Math.sin(3.6 * t + i * 4) - 3;
      c.save();
      c.translate(x, py);
      c.scale(.55 + i * .12, .7);
      shape(c, '#723d59', `M-11 ${wing}Q-6 -6 0 -2Q5 -7 12 ${wing}Q6 -3 0 2Q-7 -3 -11 ${wing}`);
      c.restore();
    }
    for (let i = 0; i < 94; i++) {
      const phase = t * 1.45 + i * 1.76;
      const d = ((i * 43) % 97) / 97;
      const x = (i % 3 ? 475 + ((i * 53) % 166 - 83) * (1 + d) : i * 139 % 1000) + 8 * Math.sin(phase);
      const py = y + (height - y) * d * .92 + 1.5 * Math.sin(phase * 2);
      const light = (.5 + .5 * Math.cos(phase)) ** 3;
      c.globalAlpha = light * .86;
      if (i % 11 === 0) glint(c, x, py, 4 + d * 2);
      else oval(c, '#fff3b0', x, py, (3 + i % 18) * (.7 + light), .9 + d);
    }
  } else {
    // Broad, soft-edged shadows change direction much more slowly than the birds.
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(i * 430 + 100 * Math.sin(.19 * t + i), height * (.48 + i * .16));
      c.rotate(-.31);
      c.scale(1.5, .49);
      haze(c, '#332f7544', 0, 0, 289);
      c.restore();
    }
    for (let i = 0; i < 20; i++) {
      c.globalAlpha = .46 + .44 * Math.sin(t * 1.44 + 4 * i);
      glint(c, (i * 113 + 51) % 1000, (i * 71 % 105 + 12) / 190 * y, 1.9 + i % 3);
    }
    c.globalAlpha = .8 + .18 * Math.cos(2.3 * t);
    for (const [x, s] of [[196, 267], [811, 349]]) haze(c, '#ffb76c99', x, y * (1 - 121 / s), 42 * y / s);
  }
  c.restore();
}
