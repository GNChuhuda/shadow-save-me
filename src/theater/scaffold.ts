import type { TheaterLevel } from './levels';

type Paint = string | CanvasGradient;

/** Architectural foreground. Every detail is clipped to a solid collision slab. */
export function drawScaffold(ctx: CanvasRenderingContext2D, level: TheaterLevel): void {
  const island = level.number === 13;
  const railway = level.number === 14;
  const night = level.number === 12 || railway;
  const ink = '#12132b';
  const iron = island ? '#1d4e5b' : railway ? '#443969' : night ? '#334776' : '#4e4667';
  const rim = island ? '#78b2af' : railway ? '#9179be' : night ? '#6684ac' : '#987384';
  const bronze = night ? '#97655a' : '#ac6151';
  const brass = night ? '#e9a46d' : '#ffc277';

  function wash(y: number, height: number, ...stops: string[]): CanvasGradient {
    const g = ctx.createLinearGradient(0, y, 0, y + height);
    stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
    return g;
  }

  function box(x: number, y: number, w: number, h: number, color: Paint) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function circle(x: number, y: number, radius: number, color: Paint) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function shape(d: string, color: Paint, lineWidth = 0) {
    if (lineWidth) {
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.stroke(new Path2D(d));
    } else {
      ctx.fillStyle = color;
      ctx.fill(new Path2D(d));
    }
  }

  function stud(x: number, y: number) {
    circle(x, y + 0.7, 2.75, ink);
    circle(x, y, 2.1, bronze);
    circle(x - 0.5, y - 0.5, 1.4, brass);
  }

  // Glazed lancets, with the mullions catching the last light from below.
  function gallery(width: number, top: number) {
    const count = Math.max(1, Math.round((width - 38) / 68));
    const span = (width - 38) / count;
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.translate(19 + (i + 0.5) * span, top);
      ctx.scale(span / 68, 1);
      const arch = 'M-24 242V48Q-24 21 0 10Q24 21 24 48V242Z';
      shape(arch, rim, 12);
      shape(arch, ink, 10);
      shape(arch, wash(12, 156, night ? '#efaa65' : '#d28469', night ? '#45588e' : '#6c5068', '#1a1a37'));
      shape('M-24 45Q-24 21 0 10Q24 21 24 45Q17 31 0 23Q-17 31 -24 45Z', '#3016378c');
      shape('M-9 17V193M9 17V193M-24 50H24M-24 84H24M-24 118H24M-24 152H24 M-23 29L0 50L23 29', ink, 3.2);
      box(-34, 45, 11, 7, ink);
      box(-34, 45, 11, 1, rim);
      box(23, 45, 11, 7, ink);
      box(23, 45, 11, 1, rim);
      ctx.restore();
    }
  }

  function truss(width: number) {
    box(0, 43, width, 108, ink);
    for (const y of [57, 74]) {
      box(0, y, width, 13, wash(y, 13, '#90555b', '#573649', '#301d37'));
      box(0, y + 1, width, 1, '#bc7463');
    }
    const units = Math.max(1, Math.round(width / 90));
    const span = width / units;
    for (let i = 0; i < units; i++) {
      ctx.save();
      ctx.translate(i * span, 0);
      ctx.scale(span / 90, 1);
      if (i % 2) {
        ctx.translate(90, 0);
        ctx.scale(-1, 1);
      }
      shape('M0 26L90 106', ink, 25);
      shape('M0 26L90 106', iron, 17);
      shape('M8 41L85 109', rim, 1.5);
      box(-10, 25, 20, 88, ink);
      box(-7, 25, 14, 88, iron);
      box(-7, 25, 1.2, 88, rim);
      stud(0, 40);
      stud(0, 94);
      ctx.restore();
    }
    box(0, 100, width, 12, ink);
    box(0, 100, width, 2, rim);
  }

  // The recessed dial of the bell tower becomes an air turbine on the night stage.
  function mechanism(width: number) {
    ctx.save();
    ctx.translate(width / 2, 151);
    const scale = Math.min(1, width / 248);
    ctx.scale(scale, scale);
    circle(0, 6, 99, '#101125aa');
    circle(0, 0, 97, ink);
    circle(0, 0, 94, wash(-94, 188, rim, iron, ink));
    circle(0, 0, 89, ink);
    circle(0, 0, 85, wash(-85, 170, bronze, '#62394c', '#382440'));
    circle(0, 0, 81, wash(-81, 162, brass, bronze, '#634054'));
    circle(0, 0, 79, ink);
    circle(
      0,
      0,
      74,
      island
        ? wash(-74, 148, '#224959', '#417776')
        : night
          ? wash(-74, 148, '#23385f', '#48829b')
          : wash(-74, 148, '#b57666', '#794a58')
    );
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      stud(0, -85);
      if (night) {
        shape(
          'M-8 -9C-28 -22 -29 -52 -18 -70 Q-7 -74 8 -72Q-12 -40 4 -9Z',
          wash(-73, 60, '#5f7fa1', '#223757', '#171936')
        );
        shape('M-18 -70Q-7 -74 8 -72Q-12 -40 4 -9Q-18 -42 2 -70Z', '#86adc9');
      } else {
        box(-2.2, -72, 4.4, 13, ink);
        for (let j = 0; j < 5; j++) {
          ctx.rotate(Math.PI / 30);
          box(-1, -71, 2, 5, ink);
        }
        ctx.rotate(-Math.PI / 6);
        shape('M-1 -49L0 -57L1 -49L0 -24Z', '#ffc27a78');
      }
    }
    if (island) {
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        const tip = i % 2 ? 67 : 37;
        shape(`M-9 -9L0 ${-tip}L9 -9L0 0Z`, '#ca8c5d');
        shape(`M-9 -9L0 ${-tip}V0Z`, '#ffdf98');
      }
    } else if (night) {
      circle(0, 0, 22, ink);
      circle(0, 0, 19, wash(-19, 38, brass, bronze, '#4c3048'));
    } else {
      shape('M-4 4L-38 -27L5 -3L46 -39L4 4L-12 13Z', ink);
      shape('M-8 -1L-38 -27L0 -4L46 -39L5 0Z', '#db9464');
    }
    circle(0, 0, 10, ink);
    circle(0, 0, 6, bronze);
    circle(-1, -1, 4, brass);
    ctx.restore();
  }

  function pillar(x: number, sign: number) {
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(sign, 1);
    box(0, 0, 20, 600, ink);
    box(1.8, 0, 12, 600, iron);
    box(2, 0, 2.1, 600, rim);
    box(11, 0, 2.5, 600, '#22172e');
    box(20, 0, 9, 600, '#141128');
    box(21, 0, 6, 600, bronze);
    box(22, 0, 1.4, 600, '#e4a073');
    box(26, 0, 2, 600, '#592f43');
    for (let y = 67; y < 600; y += 88) {
      box(0, y, 17, 16, ink);
      box(1, y + 2, 14, 10, iron);
      box(1, y + 2, 14, 1, rim);
      stud(8, y + 7);
      box(17, y + 4, 14, 8, ink);
      box(18, y + 5, 12, 5, wash(y + 5, 5, brass, bronze, '#582742'));
    }
    shape('M0 17H77L15 81H0Z', ink);
    shape('M3 22H68L18 71H3Z', iron);
    shape('M18 31H50L18 59Z', ink);
    shape('M19 68L63 24H66L18 72Z', rim);
    shape('M19 31H48L45 35H19Z', '#342237');
    stud(10, 61);
    stud(57, 28);
    ctx.restore();
  }

  function roof(width: number) {
    const cap = railway ? '#cec9fa' : night ? '#9de7ed' : '#ffdc99';
    const boards = railway ? '#726799' : night ? '#487d89' : '#b66e4b';
    const segments = Math.max(1, Math.round(width / 47));
    const span = width / segments;
    box(0, 0, width, 27, ink);
    box(0, 2, width, 9, wash(2, 9, cap, boards));
    box(0, 14, width, 10, wash(14, 10, iron, ink));
    for (let i = 0; i <= segments; i++) {
      const x = i * span;
      const tilt = (x / width - 0.5) * 9;
      shape(`M${x - tilt} 1L${x} 11`, '#311d31a1', 1.6);
      shape(`M${x - tilt + 1.5} 1L${x + 2} 11`, '#fff8d471', 1);
      box(x - 1, 14, 2, 10, ink);
      stud(x + 6, 19);
      stud(x - 6, 19);
    }
    box(0, 0, width, 2.6, night ? '#defcfd' : '#fff5ce');
    box(0, 11, width, 1.4, cap);
    for (const side of [1, -1]) {
      ctx.save();
      ctx.translate(side === 1 ? 0 : width, 0);
      ctx.scale(side, 1);
      shape('M0 0H29L22 13H0V27H22L0 48Z', brass);
      shape('M2 1H25L20 10H2Z', bronze);
      shape('M0 0H28L26 3H0Z', '#fff3bb');
      shape('M0 26H23L19 29H4V44L0 48Z', bronze);
      box(0, 11, 3, 24, cap);
      stud(9, 6);
      ctx.restore();
    }
  }

  for (const [i, platform] of level.platforms.entries()) {
    const { left, right, top } = platform;
    const width = right - left;
    ctx.save();
    ctx.translate(left, top);
    ctx.beginPath();
    ctx.rect(0, 0, width, 600 - top);
    ctx.clip();
    box(0, 0, width, 600, wash(0, 380, ink, iron, '#221f3b'));
    for (let j = 0; j < 15; j++) {
      for (let x = -28 * (j % 2); x < width; x += 56) {
        box(x, 30 * j, 55, 29, '#0000182a');
        box(x, 30 * j, 55, 1, '#fff3cf12');
      }
    }
    if (railway ? top >= 470 : i === 0) {
      truss(width);
    } else if (!railway && i === 1) {
      gallery(width, 243);
      mechanism(width);
    } else {
      gallery(width, 35);
      box(0, 202, width, 10, ink);
      box(0, 203, width, 2, rim);
      gallery(width, 216);
    }
    pillar(0, 1);
    pillar(width, -1);
    box(0, 25, width, 42, wash(25, 42, '#110d2499', '#110d2400'));
    roof(width);
    box(0, 24, width, 600, wash(400 - top, 200, '#15133000', '#12132cbb'));
    ctx.restore();
  }
}
