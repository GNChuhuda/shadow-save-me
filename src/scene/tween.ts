import * as THREE from 'three';

const easeInOut = (u: number): number => u * u * (3 - 2 * u);

/** A number that glides to a new target in a fixed time. Retargeting starts from where it is now. */
export class Glide {
  private from: number;
  private target: number;
  private elapsed: number;

  constructor(
    value = 0,
    private readonly duration = 0.2,
  ) {
    this.from = value;
    this.target = value;
    this.elapsed = duration;
  }

  get value(): number {
    return this.from + (this.target - this.from) * easeInOut(this.progress);
  }

  get progress(): number {
    return this.duration <= 0 ? 1 : Math.min(1, this.elapsed / this.duration);
  }

  get done(): boolean {
    return this.elapsed >= this.duration;
  }

  /** Distance still to travel this glide. */
  get delta(): number {
    return this.target - this.from;
  }

  set(target: number): void {
    this.from = this.value;
    this.target = target;
    this.elapsed = 0;
  }

  snap(target: number): void {
    this.from = target;
    this.target = target;
    this.elapsed = this.duration;
  }

  update(dt: number): void {
    this.elapsed = Math.min(this.duration, this.elapsed + dt);
  }
}

/** Three glides that always move together, used for positions. */
export class Glide3 {
  readonly x: Glide;
  readonly y: Glide;
  readonly z: Glide;

  constructor(duration: number) {
    this.x = new Glide(0, duration);
    this.y = new Glide(0, duration);
    this.z = new Glide(0, duration);
  }

  get moving(): boolean {
    return !(this.x.done && this.y.done && this.z.done);
  }

  get progress(): number {
    return this.x.progress;
  }

  /** Facing of the current move on the board (around the vertical axis), or null when it is not a move. */
  heading(): number | null {
    const dx = this.x.delta;
    const dz = this.z.delta;
    return dx * dx + dz * dz < 1e-8 ? null : Math.atan2(dx, dz);
  }

  set(x: number, y: number, z: number): void {
    this.x.set(x);
    this.y.set(y);
    this.z.set(z);
  }

  snap(x: number, y: number, z: number): void {
    this.x.snap(x);
    this.y.snap(y);
    this.z.snap(z);
  }

  update(dt: number): void {
    this.x.update(dt);
    this.y.update(dt);
    this.z.update(dt);
  }

  applyTo(target: THREE.Vector3): void {
    target.set(this.x.value, this.y.value, this.z.value);
  }
}

export function shortestAngle(delta: number): number {
  return Math.atan2(Math.sin(delta), Math.cos(delta));
}
