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
const MAX_THROW = 170;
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
  omega: number; // rad/s, clockwise in the canvas coordinate system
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

interface Throw {
  readonly x: number;
  readonly level: number;
  readonly vx: number;
}

interface Pending extends Throw {
  remaining: number;
}

function clamp(x: number, radius: number) {
  return Math.max(radius, Math.min(WIDTH - radius, x));
}

// Solid discs have I = m r²/2. A tangential impulse changes the contact
// velocity by three times its effect on the centre. Cap it at sliding friction.
function friction(slip: number, normalSpeed: number) {
  const limit = 0.24 * normalSpeed;
  return Math.max(-limit, Math.min(limit, slip / 3));
}

function contain(b: Ball) {
  if (b.x < b.r || b.x > WIDTH - b.r) {
    const sign = b.x < b.r ? 1 : -1;
    b.x = clamp(b.x, b.r);
    if (sign * b.vx < 0) {
      const grip = friction(b.vy - sign * b.omega * b.r, Math.abs(b.vx));
      b.vy -= grip;
      b.omega += (2 * sign * grip) / b.r;
      b.vx *= -0.28;
    }
  }
  if (b.y > HEIGHT - b.r) {
    b.y = HEIGHT - b.r;
    if (b.vy > 0) {
      const grip = friction(b.vx - b.omega * b.r, b.vy);
      b.vx -= grip;
      b.omega += (2 * grip) / b.r;
      b.vy = b.vy > 75 ? -0.16 * b.vy : 0;
    }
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
  const bias = Math.abs(nx) < 0.001 && speed > 100 ? (a.id % 2 ? 8 : -8) : 0;
  const slip = (a.vy - b.vy) * nx - (a.vx - b.vx) * ny + a.omega * a.r + b.omega * b.r;
  // The two support passes use artificial masses. Applying torque there
  // would make a compressed, stationary pile keep spinning indefinitely.
  const grip = stack ? 0 : friction(slip, impulse);
  const ix = impulse * nx - grip * ny + bias;
  const iy = impulse * ny + grip * nx;
  a.vx -= ix * wa;
  a.vy -= iy * wa;
  b.vx += ix * wb;
  b.vy += iy * wb;
  a.omega -= (2 * grip * wa) / a.r;
  b.omega -= (2 * grip * wb) / b.r;
}

export class DropGame {
  readonly balls: Ball[] = [];
  current: number;
  next: number;
  pending: Pending | null = null;
  previous: Throw | null = null;
  recharge = 0;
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
  private readonly poses: number[] = [];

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
  get canRecall() {
    return !this.over && this.previous !== null && this.recharge === 0;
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

  getPreview(x: number, flick = 0, recall = false) {
    x = this.clampX(x);
    const vx = Number.isFinite(flick) ? MAX_THROW * Math.max(-1, Math.min(1, flick)) : 0;
    const echo = recall && this.canRecall ? this.previous : null;
    return {
      x,
      level: this.current,
      vx,
      shadowX: echo?.x ?? WIDTH - x,
      shadowLevel: echo?.level ?? this.current,
      shadowVx: echo?.vx ?? -vx,
      recall: !!echo,
    };
  }

  drop(x: number, flick = 0, recall = false): boolean {
    if (!this.ready || !Number.isFinite(x)) return false;
    this.lastDrop = this.ticks;
    const shot = this.getPreview(x, flick, recall);
    this.spawn(shot, false);
    this.pending = { x: shot.shadowX, level: shot.shadowLevel, vx: shot.shadowVx, remaining: DELAY };
    // Save the launch, never the mutable ball or its position after landing.
    this.previous = { x: shot.x, level: shot.level, vx: shot.vx };
    this.recharge = shot.recall ? 2 : Math.max(0, this.recharge - 1);
    this.current = this.next;
    this.next = this.draw();
    return true;
  }

  private spawn({ x, level, vx }: Throw, shadow: boolean) {
    const r = RADII[level];
    let y = 0;
    // The upper edge is open. Never spawn inside a piece during a rescue.
    for (const b of this.balls) {
      const clearance = (r + b.r) ** 2 - (x - b.x) ** 2;
      if (clearance > 0) y = Math.min(y, b.y - Math.sqrt(clearance));
    }
    this.highest = Math.max(this.highest, level);
    // A straight release carries a little inward spin; it affects the path
    // only on contact. A deliberate flick replaces it with directional spin.
    const spin = 1 - Math.min(1, Math.abs(vx) / 55);
    const omega = (vx + spin * (WIDTH / 2 - x) * 1.2) / r;
    this.balls.push({ id: ++this.serial, x, y, level, r, shadow, vx, vy: 95, angle: 0, omega, age: 0 });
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
        omega: ((a.omega + b.omega) * a.r * a.r) / (2 * r * r),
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
    let offset = 0;
    for (const b of this.balls) {
      this.poses[offset++] = b.x;
      this.poses[offset++] = b.y;
      b.age += 1 / HZ;
      b.vy = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, b.vy + GRAVITY / HZ));
      b.vx = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, b.vx));
      const supported = b.y + b.r >= HEIGHT - 0.05 && b.vy >= 0;
      const drag = supported ? 0.978 : 0.998;
      b.vx *= drag;
      b.omega *= drag;
      if (Math.abs(b.vx) < 0.3) b.vx = 0;
      if (Math.abs(b.omega * b.r) < 0.3) b.omega = 0;
      b.x += b.vx / HZ;
      b.y += b.vy / HZ;
      contain(b);
    }
    const before = this.balls.length;
    for (let pass = 0; pass < 8; pass++) this.solve(events, pass >= 5);
    // Reconcile a slow pile's residual velocity with its corrected motion.
    // Otherwise gravity causes tiny impulses that spin wedged discs forever.
    for (let i = 0; i < this.balls.length; i++) {
      const b = this.balls[i];
      if (before === this.balls.length && b.age > 0.25 && Math.abs(b.vy) + Math.abs(b.vx) < 90) {
        const dx = b.x - this.poses[i * 2];
        const dy = b.y - this.poses[i * 2 + 1];
        if (Math.abs(dx) + Math.abs(dy) < 0.18) {
          b.vx = Math.sign(b.vx) * Math.min(Math.abs(b.vx), Math.abs(dx) * HZ);
          b.vy = Math.sign(b.vy) * Math.min(Math.abs(b.vy), Math.abs(dy) * HZ);
          const speed = Math.abs(b.vx) + Math.abs(b.vy);
          b.omega = speed < 1 ? 0 : Math.sign(b.omega) * Math.min(Math.abs(b.omega), speed / b.r);
        }
      }
      b.angle += b.omega / HZ;
    }
    if (this.pending) {
      const left = DELAY * HZ - (this.ticks - this.lastDrop);
      if (left > 0) this.pending.remaining = left / HZ;
      else {
        const { x, level } = this.pending;
        const y = this.spawn(this.pending, true);
        this.pending = null;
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
