/** Deep space. Warp a small noise field for the gas, then draw stars at full resolution. */
function randomStream(seed: number): () => number {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const noiseSeed = randomStream(137);
const field = Float32Array.from({ length: 256 * 256 }, () => noiseSeed() * 2 - 1);

function noise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const a = x - ix;
  const b = y - iy;
  const u = a * a * (3 - 2 * a);
  const v = b * b * (3 - 2 * b);
  const left = ix & 255;
  const right = (ix + 1) & 255;
  const top = (iy & 255) << 8;
  const bottom = ((iy + 1) & 255) << 8;
  const upper = field[top + left] * (1 - u) + field[top + right] * u;
  const lower = field[bottom + left] * (1 - u) + field[bottom + right] * u;
  return upper + (lower - upper) * v;
}

function clouds(x: number, y: number): number {
  let value = 0;
  let weight = 0.58;
  for (let i = 0; i < 6; i++) {
    value += noise(x, y) * weight;
    const px = x;
    x = 1.7 * x - 1.2 * y + 13;
    y = 1.2 * px + 1.7 * y;
    weight *= 0.58;
  }
  return value;
}

const falloff = (x: number) => 1 / (1 + x * x);

// Work in short batches on slower devices so the first move never waits for the sky.
function* nebula(ctx: CanvasRenderingContext2D, width: number, height: number, mirrored: boolean) {
  const layer = document.createElement('canvas');
  const scale = Math.min(0.6, 430 / Math.sqrt(width * height));
  layer.width = Math.ceil(width * scale);
  layer.height = Math.ceil(height * scale);
  const paint = layer.getContext('2d', { alpha: false });
  if (!paint) return;
  const image = paint.createImageData(layer.width, layer.height);
  const pixels = image.data;
  const unit = 5 / Math.sqrt(layer.width * layer.height);
  let index = 0;
  for (let row = 0; row < layer.height; row++) {
    if (row % 8 === 0) yield;
    const v = row / layer.height;
    const y = row * unit;
    for (let col = 0; col < layer.width; col++) {
      const u = mirrored ? 1 - col / layer.width : col / layer.width;
      const x = u * layer.width * unit + (mirrored ? 41 : 0);
      const warp = clouds(x, y);
      const gas = clouds(x * 2 + 0.8 * warp, y * 2.8 + warp);
      const grain = noise(x * 27, y * 27);
      const d = v + u * 0.43 - 0.73 + warp * 0.11 + gas * 0.045;
      const band = falloff(6 * d);
      const veil = falloff(18 * d + gas * 2.3);
      const dust = falloff(22 * d + warp * 3.5 - gas * 1.5 - 0.5);
      const center = 1 - 0.86 * falloff((u - 0.5) * 6) * falloff((v - 0.5) * 5);
      const light = center * Math.min(1, v * 5 + 0.14) * (1 - dust * 0.81);
      const volume = Math.max(0, 0.57 + gas * 0.72 + grain * 0.1);
      const mist = light * (band * volume + veil * volume * volume);
      const core = mist * mist * 0.9;
      const blue = Math.min(1, Math.max(0, u * 1.7 - 0.33 + 0.5 * warp));
      const haze = (0.25 + 0.75 * center) * (0.8 + warp * 0.36) * (0.48 + 0.52 * band);
      pixels[index++] = 3 + 12 * haze + mist * (mirrored ? 42 : 49) * (1 - 0.8 * blue) + core * 28;
      pixels[index++] = 6 + 16 * haze + mist * (19 + blue * (mirrored ? 42 : 32)) + core * 31;
      pixels[index++] = 19 + 51 * haze + mist * (mirrored ? 78 : 90) + core * 28;
      pixels[index++] = 255;
    }
  }
  paint.putImageData(image, 0, 0);
  ctx.drawImage(layer, 0, 0, width, height);
}

function glint(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, size * 3);
  halo.addColorStop(0, color);
  halo.addColorStop(0.09, color + '8a');
  halo.addColorStop(0.33, color + '29');
  halo.addColorStop(1, color + '00');
  ctx.fillStyle = halo;
  ctx.fillRect(x - size * 3, y - size * 3, size * 6, size * 6);
  ctx.fillStyle = '#fffdeb';
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + 0.5, y - 0.5, x + size * 0.79, y);
  ctx.quadraticCurveTo(x + 0.5, y + 0.5, x, y + size);
  ctx.quadraticCurveTo(x - 0.5, y + 0.5, x - size * 0.79, y);
  ctx.quadraticCurveTo(x - 0.5, y - 0.5, x, y - size);
  ctx.fill();
}

function stars(ctx: CanvasRenderingContext2D, width: number, height: number, mirrored: boolean): void {
  const random = randomStream(mirrored ? 373 : 841);
  const tints = ['#d8e7ff', '#b1cdff', '#b9a5ff', '#ffdaae', '#99f7ff'];
  const area = width * height;
  const count = Math.min(10500, area / 140);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const u = random();
    const v = i % 2 ? random() : 0.73 - u * 0.43 + (random() + random() - 1) * 0.23;
    const x = (mirrored ? 1 - u : u) * width;
    const y = v * height;
    const power = random() ** 5;
    const size = 0.55 + power * 0.95;
    ctx.fillStyle = tints[Math.floor(random() * tints.length)];
    ctx.globalAlpha = 0.13 + power * 0.45;
    ctx.fillRect(x, y, size, size);
  }
  ctx.globalAlpha = 0.7;
  for (let i = 0; i < Math.min(18, area / 72000); i++) {
    const x = (i % 2 ? 0.75 : 0.04) + random() * 0.21;
    glint(ctx, x * width, (0.11 + random() * 0.78) * height,
      3 + random() ** 2 * 9, tints[i % tints.length]);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

export function mountSky(canvas: HTMLCanvasElement, levelNumber: number): () => void {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return () => {};
  const mirrored = levelNumber === 12;
  let frame = 0;
  let timer = 0;
  let first = true;
  const draw = (): void => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(3200000 / (width * height)));
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    if (!first && canvas.width === w && canvas.height === h) return;
    cancelAnimationFrame(frame);
    first = false;
    canvas.width = w;
    canvas.height = h;
    ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
    ctx.fillStyle = '#090e26';
    ctx.fillRect(0, 0, width, height);
    stars(ctx, width, height, mirrored);
    const gas = nebula(ctx, width, height, mirrored);
    const render = (): void => {
      const deadline = performance.now() + 7;
      while (!gas.next().done) {
        if (performance.now() >= deadline) {
          frame = requestAnimationFrame(render);
          return;
        }
      }
      stars(ctx, width, height, mirrored);
    };
    frame = requestAnimationFrame(render);
  };
  const observer = new ResizeObserver(() => {
    clearTimeout(timer);
    timer = window.setTimeout(draw, 120);
  });
  observer.observe(canvas);
  draw();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
}
