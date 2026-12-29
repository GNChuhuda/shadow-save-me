// Logical pixels and seconds. Rendering and input do not depend on the simulation rate.
export const WIDTH = 360;
export const HEIGHT = 500;
export const LINE = 65;
export const RADII = [13, 17, 21, 27, 34, 42, 51, 62, 75, 91] as const;
export const DELAY = 0.65;
export const COOLDOWN = 0.95;
export const CHAIN_TIME = 1.3;
export const DANGER_TIME = 2.5;

const HZ = 120;
const GRAVITY = 1650;
const MAX_SPEED = 1040;
const TOP = RADII.length - 1;

export interface Ball {
  id: number;
  level: number;
  shadow: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  age: number;
}

export interface DropEvent {
  type: 'merge' | 'clear' | 'shadow' | 'over';
  x: number;
  y: number;
  level: number;
  points: number;
  combo: number;
  mixed: boolean;
}

interface Pending {
  x: number;
  level: number;
  remaining: number;
}

function clamp(x: number, radius: number) {
  return Math.max(radius, Math.min(WIDTH - radius, x));
}

function contain(b: Ball) {
  if (b.x < b.r || b.x > WIDTH - b.r) {
    const sign = b.x < b.r ? 1 : -1;
    b.x = clamp(b.x, b.r);
    if (sign * b.vx < 0) b.vx *= -0.28;
  }
  if (b.y > HEIGHT - b.r) {
    b.y = HEIGHT - b.r;
    if (b.vy > 0) b.vy = b.vy > 75 ? -0.16 * b.vy : 0;
  }
}

// Project the overlap separately from the impulse so stacks don't gain energy.
// Inverse mass is proportional to 1/r². The small horizontal bias breaks an
// otherwise perfectly balanced vertical tower dropped at the exact midpoint.
function separate(a: Ball, b: Ball, dx: number, dy: number, d: number, stack: boolean) {
  const nx = d ? dx / d : 1;
  const ny = d ? dy / d : 0;
  // The final support passes propagate floor constraints up a tall stack.
  const bottom = stack && Math.abs(ny) > 0.65 ? 0.08 : 1;
  const massA = (ny > 0 ? bottom : 1) * a.r * a.r;
  const massB = (ny < 0 ? bottom : 1) * b.r * b.r;
  const wa = massB / (massA + massB);
  const wb = 1 - wa;
  const overlap = a.r + b.r - d;
  a.x -= nx * overlap * wa;
  a.y -= ny * overlap * wa;
  b.x += nx * overlap * wb;
  b.y += ny * overlap * wb;
  const speed = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (speed <= 0) return;
  const impulse = speed > 85 ? speed * 1.13 : speed;
  const slip = Math.abs(nx) < 0.001 && speed > 100 ? (a.id % 2 ? 8 : -8) : 0;
  a.vx -= (impulse * nx + slip) * wa;
  a.vy -= impulse * ny * wa;
  b.vx += (impulse * nx + slip) * wb;
  b.vy += impulse * ny * wb;
}

export class DropGame {
  readonly balls: Ball[] = [];
  current: number;
  next: number;
  pending: Pending | null = null;
  score = 0;
  stars = 0;
  leftStar = true;

  // A charged sweep removes the three highest settled pieces, never a falling pair.
  sweep(): Ball[] {
    if (this.over || this.stars < 3) return [];
    const targets = this.balls
      .filter((b) => b.age > 0.45)
      .sort((a, b) => a.y - a.r - (b.y - b.r))
      .slice(0, 3);
    if (!targets.length) return [];
    for (const ball of targets) this.balls.splice(this.balls.indexOf(ball), 1);
    this.stars = 0;
    this.danger = 0;
    return targets;
  }
  combo = 0;
  bestCombo = 0;
  highest = 0;
  over = false;

  private seed: number;
  private bag: number[] = [];
  private serial = 0;
  private ticks = 0;
  private remainder = 0;
  private danger = 0;
  private lastDrop = -Infinity;
  private lastMerge = -Infinity;

  constructor(seed = Math.random() * 0x100000000) {
    this.seed = seed >>> 0;
    this.current = this.draw();
    this.next = this.draw();
  }

  get time() {
    return this.ticks / HZ;
  }
  get ready() {
    return !this.over && !this.pending && this.ticks - this.lastDrop >= COOLDOWN * HZ;
  }
  get warning() {
    return this.danger / (DANGER_TIME * HZ);
  }

  // A shuffled bag bounds long droughts of any one of the four starter levels.
  private draw() {
    if (!this.bag.length) this.bag = [0, 0, 0, 1, 1, 1, 2, 2, 3, 3];
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    const i = Math.floor((this.seed / 0x100000000) * this.bag.length);
    return this.bag.splice(i, 1)[0];
  }

  clampX(x: number) {
    return clamp(Number.isFinite(x) ? x : WIDTH / 2, RADII[this.current]);
  }

  drop(x: number): boolean {
    if (!this.ready || !Number.isFinite(x)) return false;
    this.lastDrop = this.ticks;
    x = this.clampX(x);
    this.spawn(x, this.current, false);
    this.pending = { x: WIDTH - x, level: this.current, remaining: DELAY };
    this.current = this.next;
    this.next = this.draw();
    return true;
  }

  private spawn(x: number, level: number, shadow: boolean) {
    const r = RADII[level];
    let y = 0;
    // The upper edge is open. Never spawn inside a piece during a rescue.
    for (const b of this.balls) {
      const clearance = (r + b.r) ** 2 - (x - b.x) ** 2;
      if (clearance > 0) y = Math.min(y, b.y - Math.sqrt(clearance));
    }
    this.highest = Math.max(this.highest, level);
    this.balls.push({ id: ++this.serial, x, y, level, r, shadow, vx: 0, vy: 95, angle: 0, age: 0 });
    return y;
  }

  private merge(i: number, j: number, events: DropEvent[]) {
    const a = this.balls[i],
      b = this.balls[j];
    const clear = a.level === TOP;
    const level = clear ? TOP : a.level + 1;
    const r = RADII[level];
    const x = clamp((a.x + b.x) / 2, r);
    const y = Math.min((a.y + b.y) / 2, HEIGHT - r);
    const mixed = a.shadow !== b.shadow;
    this.lastMerge = this.ticks;
    this.combo++;
    this.bestCombo = Math.max(this.combo, this.bestCombo);
    this.highest = Math.max(this.highest, level);
    const hit = mixed && this.stars < 3 && (this.leftStar ? x < WIDTH * 0.4 : x > WIDTH * 0.6);
    if (hit) {
      this.leftStar = !this.leftStar;
      this.stars++;
    }
    const points = (hit ? 30 : mixed ? 15 : 10) * 2 ** a.level * Math.min(8, this.combo);
    this.score += points;
    events.push({ type: clear ? 'clear' : 'merge', x, y, level, points, combo: this.combo, mixed });
    this.balls.splice(j, 1);
    if (clear) {
      this.balls.splice(i, 1);
    } else {
      this.balls[i] = {
        id: ++this.serial,
        level,
        r,
        x,
        y,
        shadow: a.shadow && b.shadow,
        vx: (a.vx + b.vx) * 0.42,
        vy: -62,
        angle: 0,
        age: 0,
      };
    }
  }

  private solve(events: DropEvent[], stack: boolean) {
    const balls = this.balls;
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j];
        const dx = b.x - a.x,
          dy = b.y - a.y;
        const sum = a.r + b.r;
        if (Math.abs(dx) > sum || Math.abs(dy) > sum) continue;
        const sq = dx * dx + dy * dy;
        if (sq > sum * sum) continue;
        // Let a new piece pop into view before its next chain reaction.
        if (a.level === b.level && a.age > 0.06 && b.age > 0.06) {
          this.merge(i, j, events);
          i--;
          break;
        }
        separate(a, b, dx, dy, Math.sqrt(sq), stack);
      }
    }
    for (const b of balls) contain(b);
  }

  private tick(events: DropEvent[]) {
    this.ticks++;
    if (this.ticks - this.lastMerge > CHAIN_TIME * HZ) this.combo = 0;
    for (const b of this.balls) {
      b.age += 1 / HZ;
      b.vy = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, b.vy + GRAVITY / HZ));
      b.vx = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, b.vx));
      b.vx *= b.y + b.r >= HEIGHT - 0.05 ? 0.975 : 0.997;
      if (Math.abs(b.vx) < 0.15) b.vx = 0;
      b.x += b.vx / HZ;
      b.y += b.vy / HZ;
      b.angle += b.vx / (b.r * HZ);
      contain(b);
    }
    for (let pass = 0; pass < 6; pass++) this.solve(events, pass >= 4);
    if (this.pending) {
      const left = DELAY * HZ - (this.ticks - this.lastDrop);
      if (left > 0) this.pending.remaining = left / HZ;
      else {
        const { x, level } = this.pending;
        this.pending = null;
        const y = this.spawn(x, level, true);
        events.push({ type: 'shadow', x, y, level, points: 0, combo: this.combo, mixed: false });
      }
    }
    // Only a sustained, resting overflow counts. New arrivals cross the line freely.
    const high = this.balls.find((b) => b.y - b.r < LINE && b.age > 0.45);
    if (!high) this.danger = 0;
    else if (++this.danger >= DANGER_TIME * HZ) {
      this.over = true;
      const { x, y, level } = high;
      events.push({ type: 'over', x, y, level, points: 0, combo: this.combo, mixed: false });
    }
  }

  step(seconds: number): DropEvent[] {
    const events: DropEvent[] = [];
    if (this.over || !Number.isFinite(seconds) || seconds <= 0) return events;
    this.remainder += seconds * HZ;
    const ticks = Math.floor(this.remainder + 1e-8);
    this.remainder -= ticks;
    for (let n = 0; n < ticks && !this.over; n++) this.tick(events);
    return events;
  }
}
