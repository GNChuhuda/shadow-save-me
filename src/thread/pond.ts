// The pond uses logical coordinates. A sample is a real position, not a replayed input.
export const WIDTH = 360,
  HEIGHT = 510,
  HZ = 60,
  DELAY = 1.6,
  TANK = 28,
  SPEED = 365;
const STEPS = Math.round(HZ * DELAY);
export interface Point {
  x: number;
  y: number;
}
export interface Pose extends Point {
  angle: number;
}
export interface Drift extends Point {
  id: number;
  born: number;
  kind: 'firefly' | 'ink';
  vx: number;
  vy: number;
}
export type Pulse = Point & {
  kind: 'firefly' | 'ink' | 'knot' | 'sync';
  points: number;
  time: number;
  loop?: Point[];
};

const sq = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const cross = (a: Point, b: Point, p: Point) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);

// Only the bright part of the chord catches lights. A contracted thread is safe.
export function touches(a: Point, b: Point, p: Point, r = 12) {
  const d = sq(a, b);
  if (d < 36 ** 2) return false;
  const dot = (p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y);
  const edge = 12 * Math.sqrt(d);
  return dot >= edge && dot <= d - edge && cross(a, b, p) ** 2 <= r * r * d;
}

// Close only where the head returns to a previous piece of its own wake.
// The last few samples are adjacent to the head and cannot form a real knot.
export function knot(path: readonly Point[], lotus: Point): Point[] | undefined {
  const p = path.at(-1);
  if (!p) return;
  for (let i = path.length - 12; i >= 0; i--) {
    if (sq(path[i], p) > 16 ** 2) continue;
    let area = 0,
      inside = false;
    for (let j = i; j < path.length; j++) {
      const a = path[j],
        b = path[j + 1] ?? path[i];
      area += a.x * b.y - a.y * b.x;
      if (
        a.y > lotus.y !== b.y > lotus.y &&
        lotus.x < ((b.x - a.x) * (lotus.y - a.y)) / (b.y - a.y) + a.x
      )
        inside = !inside;
    }
    if (inside && Math.abs(area) > 1500) return path.slice(i);
  }
}
function initialPose(t: number): Pose {
  return {
    x: 78 + 184 * t + 48 * Math.sin(t * Math.PI),
    y: 159 + 167 * t - 67 * Math.sin(t * Math.PI),
    angle: Math.atan2(
      167 - 67 * Math.PI * Math.cos(t * Math.PI),
      184 + 48 * Math.PI * Math.cos(t * Math.PI)
    ),
  };
}

export class Pond {
  readonly wake: Pose[] = Array.from({ length: STEPS + 1 }, (_, i) => initialPose(i / STEPS));
  readonly lights: Drift[] = [];
  lotus: Point = { x: 125, y: 310 };
  blooming = true;
  target: Point = { ...this.head };
  score = 0;
  combo = 0;
  bestCombo = 0;
  caught = 0;
  knots = 0;
  syncs = 0;
  rings?: { violet: Point; gold: Point; until: number };
  get arrival() {
    const pair = this.rings;
    if (!pair) return;
    const index = this.wake.findIndex((p) => sq(p, pair.violet) <= 31 ** 2);
    return index < 0 ? undefined : index / HZ;
  }
  energy = TANK;
  active = false;
  over = false;
  private clock = 0;
  private debt = 0;
  private id = 0;
  private lastCatch = -100;
  private nextInk = 10;
  private nextLotus = 0;
  private nextRings = 16;
  private newWake = 1;
  private seed: number;
  constructor(seed = Math.random() * 0x100000000) {
    this.seed = seed >>> 0;
    for (const [x, y] of [
      [107, 83],
      [279, 115],
      [148, 219],
      [292, 244],
      [55, 402],
      [227, 428],
    ])
      this.spawn('firefly', { x, y });
  }
  get head() {
    return this.wake[this.wake.length - 1];
  }
  get echo() {
    return this.wake[0];
  }
  get time() {
    return this.clock / HZ;
  }
  get tier() {
    return Math.min(5, Math.floor(this.time / 25));
  }
  get multiplier() {
    return Math.min(6, 1 + Math.floor(Math.max(0, this.combo - 1) / 3));
  }
  get grace() {
    return Math.max(0, this.lastCatch + 2.6 - this.time);
  }
  private roll() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 0x100000000;
  }
  private vacant(margin: number) {
    let best = 0,
      point = { x: WIDTH / 2, y: HEIGHT / 2 };
    for (let i = 0; i < 32; i++) {
      const p = {
        x: margin + this.roll() * (WIDTH - margin * 2),
        y: margin + this.roll() * (HEIGHT - margin * 2),
      };
      if (touches(this.head, this.echo, p, 25)) continue;
      const space = Math.min(
        sq(p, this.head),
        sq(p, this.echo),
        sq(p, this.lotus),
        ...(this.rings ? [sq(p, this.rings.violet), sq(p, this.rings.gold)] : []),
        ...this.lights.map((o) => sq(o, p))
      );
      if (space > best) {
        point = p;
        best = space;
      }
      if (best > 76 ** 2) break;
    }
    return point;
  }
  private spawn(kind: Drift['kind'], p = this.vacant(33)) {
    const angle = this.roll() * 2 * Math.PI;
    const speed = kind === 'ink' ? 5 + this.tier * 2 : 8 + this.roll() * 9 + this.tier * 3;
    this.lights.push({
      ...p,
      id: ++this.id,
      born: this.clock === 0 ? -3 : this.time,
      kind,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
    });
  }
  steer(x: number, y: number) {
    if (this.over || !Number.isFinite(x) || !Number.isFinite(y)) return;
    this.active = true;
    this.target = { x: clamp(x, 14, WIDTH - 14), y: clamp(y, 14, HEIGHT - 14) };
  }
  private ringChallenge(out: Pulse[]) {
    if (!this.rings && this.time >= this.nextRings) {
      this.blooming = false;
      const y = 100 + this.roll() * 95,
        x = 76 + this.roll() * 55;
      const violet = { x, y },
        gold = { x: WIDTH - x, y: HEIGHT - y };
      if (this.roll() < 0.5) [violet.x, gold.x] = [gold.x, violet.x];
      this.rings =
        this.roll() < 0.5
          ? { violet, gold, until: this.time + 10 }
          : { violet: gold, gold: violet, until: this.time + 10 };
      for (let i = this.lights.length - 1; i >= 0; i--) {
        const o = this.lights[i];
        if (Math.min(sq(o, violet), sq(o, gold)) < 48 ** 2) this.lights.splice(i, 1);
      }
    }
    if (!this.rings) return;
    const { gold, violet, until } = this.rings;
    const sync = sq(this.head, gold) <= 31 ** 2 && sq(this.echo, violet) <= 31 ** 2;
    if (sync) {
      const points = 600 * this.multiplier;
      this.score += points;
      this.syncs++;
      this.energy = Math.min(TANK, this.energy + 8);
      this.lastCatch = this.time;
      out.push({ ...gold, kind: 'sync', points, time: this.time });
    }
    if (sync || this.time >= until) {
      this.rings = undefined;
      this.nextLotus = this.time + 2;
      this.nextRings = this.time + 18;
      this.newWake = 0;
    }
  }
  private tick(out: Pulse[]) {
    this.clock++;
    const previous = this.head;
    const d = Math.sqrt(sq(this.target, previous));
    const ratio = d > 0 ? Math.min(1, SPEED / HZ / d) : 0;
    const dx = (this.target.x - previous.x) * ratio,
      dy = (this.target.y - previous.y) * ratio;
    const angle = d > 0.05 ? Math.atan2(dy, dx) : previous.angle;
    this.wake.shift();
    this.wake.push({ x: previous.x + dx, y: previous.y + dy, angle });
    this.newWake = Math.min(STEPS + 1, this.newWake + 1);
    const now = this.time;
    this.energy -= (1 + this.tier * 0.065) / HZ;
    if (!this.grace) this.combo = 0;
    this.ringChallenge(out);
    if (!this.rings && !this.blooming && now >= this.nextLotus) {
      this.lotus = this.vacant(70);
      this.blooming = true;
    }
    if (this.blooming && d > 0.05 && this.newWake > 12) {
      const loop = knot(this.wake.slice(-this.newWake), this.lotus);
      if (loop) {
        this.knots++;
        const points = 350 * this.multiplier;
        this.score += points;
        this.energy = Math.min(TANK, this.energy + 6);
        this.lastCatch = now;
        this.blooming = false;
        this.nextLotus = now + 5;
        // A successful knot keeps a full grace period before changing the objective.
        this.nextRings = Math.max(this.nextRings, now + 5);
        this.newWake = 0;
        out.push({ ...this.lotus, kind: 'knot', points, time: now, loop });
        for (let i = this.lights.length - 1; i >= 0; i--)
          if (this.lights[i].kind === 'ink') this.lights.splice(i, 1);
        this.nextInk = Math.max(this.nextInk, now + 4);
      }
    }
    if (now >= this.nextInk) {
      if (this.lights.filter((o) => o.kind === 'ink').length < 1 + Math.floor(this.tier / 2))
        this.spawn('ink');
      this.nextInk = now + Math.max(3.5, 7 - this.tier * 0.7);
    }
    for (let i = this.lights.length - 1; i >= 0; i--) {
      const o = this.lights[i];
      o.x += o.vx / HZ;
      o.y += o.vy / HZ;
      if (o.x < 24 || o.x > WIDTH - 24) o.vx *= -1;
      if (o.y < 28 || o.y > HEIGHT - 28) o.vy *= -1;
      const ink = o.kind === 'ink',
        age = now - o.born;
      if (ink && age > 11) {
        this.lights.splice(i, 1);
        continue;
      }
      if (age < (ink ? 1.6 : 0.28) || !touches(this.head, this.echo, o, ink ? 10 : 14)) continue;
      this.lights.splice(i, 1);
      if (ink) {
        this.energy -= 3;
        this.combo = 0;
        this.lastCatch = -100;
        out.push({ kind: o.kind, x: o.x, y: o.y, points: 0, time: now });
      } else {
        this.caught++;
        this.combo++;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.lastCatch = now;
        const points = 50 * this.multiplier;
        this.score += points;
        this.energy = Math.min(TANK, this.energy + 1.5 - this.tier * 0.13);
        out.push({ kind: o.kind, x: o.x, y: o.y, points, time: now });
      }
    }
    const count = this.lights.filter((o) => o.kind === 'firefly').length;
    for (let i = count; i < 6; i++) this.spawn('firefly');
    if (this.energy <= 1e-8) {
      this.energy = 0;
      this.over = true;
    }
  }
  step(dt: number) {
    const events: Pulse[] = [];
    if (!this.active || this.over || dt <= 0 || !Number.isFinite(dt)) return events;
    this.debt += dt * HZ;
    while (this.debt >= 1 - 1e-8 && !this.over) {
      this.debt--;
      this.tick(events);
    }
    return events;
  }
}
