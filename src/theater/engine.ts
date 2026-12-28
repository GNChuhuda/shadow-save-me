import type { TheaterLevel } from './levels';
import {
  RUNWAY,
  canKeep,
  finishConcert,
  performer,
  project,
  startConcert,
  type Performance,
} from './concert';
import { cars, LEFT_MARK, RIGHT_MARK, type CableCar } from './rail';
import { LOWER, parcel, startPass, moveBall, type Pass } from './pass';
import { charge, glass, landStorm, startStorm, stormDecks, starActive, type Storm } from './storm';

export const HZ = 60;
export const WIDTH = 1200;
export const HEIGHT = 600;
export const HAT = 60;
export const HALF = 16;
export const BOX = 52;
export const BOX_HEIGHT = 72;
export const REACH = 282;
export const MAX_TICKS = 90 * HZ;
const GRAVITY = 1460;
const RUN = 255;
const JUMP = 580;
const BOUNCE = 840;
const FLIGHT = 580;

export interface Actor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  wind: boolean;
  fromBox?: boolean;
}
export interface Frame {
  actor: Actor;
  crate?: number;
  grace: number;
  buffer: number;
  flight: number;
  spark: boolean;
  won: boolean;
  effect?: 'jump' | 'bounce' | 'land' | 'blast' | 'wind' | 'lift';
  /** Stay in the assisted jump until landing, even after passing the ledge. */
  lifted?: boolean;
  /** Position of the cable driver at this tick, including while airborne. */
  cable?: number;
  ride?: 0 | 1;
  pass?: Pass;
  storm?: Storm;
  performance?: Performance;
  /** Hold the failed moment for a short burst of particles, then wait for rewind. */
  failed?: number;
}
export interface Input {
  move: -1 | 0 | 1;
  jump?: boolean;
  wind?: boolean;
  toss?: boolean;
  play?: boolean;
}
export type Recording = readonly Frame[];

/** Index the actual take, so waiting and extra jumps also move the cues. */
function cues(level: TheaterLevel, take: Recording) {
  const jumps: number[] = [];
  let lastCatch = -1;
  let far = -1,
    back = -1;
  for (let t = 1; t < take.length; t++) {
    const { actor, effect } = take[t];
    if (take[t].pass?.stay) lastCatch = t;
    if (effect === 'jump' && actor.fromBox && actor.x >= level.platforms[0].right - 130) jumps.push(t);
    const cable = take[t].cable;
    if (cable === undefined) continue;
    if (far < 0 && cable >= RIGHT_MARK) far = t;
    if (back < 0 && far >= 0 && cable <= LEFT_MARK) back = t;
  }
  return { jumps, far, back, ...(level.motion === 'pass' ? { lastCatch } : {}) };
}
export function initial(level: TheaterLevel, playback = false, takes: readonly Recording[] = []): Frame {
  const post = level.motion === 'pass';
  const frame: Frame = {
    actor: {
      x: post && !playback ? 210 : 76,
      y: post && playback ? LOWER : level.platforms[0].top,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      wind: false,
    },
    pass: post ? startPass(!playback) : undefined,
    storm: level.motion === 'storm' ? startStorm(!playback) : undefined,
    crate: level.crate,
    grace: 6,
    buffer: 0,
    flight: 0,
    spark: false,
    won: false,
  };
  if (level.concert) startConcert(frame, level, takes);
  return frame;
}

// Each take is immutable after saving. Freezing the last pose gives the next
// performer time to line up a jump even if they started much later.
export function at(take: Recording, tick: number): Actor {
  return performer(take, tick, false);
}

export function inWind(source: Actor, x: number, y: number): boolean {
  const distance = source.facing * (x - source.x);
  return source.wind && distance >= -22 && distance <= REACH && Math.abs(y - source.y) < 65;
}

export function onCrate(level: TheaterLevel, actor: Actor): boolean {
  return level.crate !== undefined && actor.grounded && actor.y === level.platforms[0].top - BOX_HEIGHT;
}

// The crate rolls on the bottom deck. Recorded pushes are applied to the
// current box, never by teleporting the box to a previously recorded position.
function pushBox(level: TheaterLevel, center: number, actors: readonly Actor[]): number {
  const deck = level.platforms[0];
  let force = 0;
  for (const a of actors) {
    if (!a.grounded || a.y !== deck.top) continue;
    const dx = center - a.x;
    if (inWind(a, center, deck.top)) force += 260 * a.facing;
    else if (Math.abs(dx) <= BOX + HALF + 5 && a.vx * dx > 0) force += a.vx * 0.68;
  }
  // A body against a wall cannot be squeezed through the back of the crate.
  const live = actors[0];
  const alongside = live.y > deck.top - BOX_HEIGHT && live.x < deck.right;
  const left = alongside && live.x < center ? live.x + HALF : deck.left;
  const right = alongside && live.x > center ? live.x - HALF : deck.right;
  return Math.max(left + BOX, Math.min(right - BOX, center + force / HZ));
}

function approach(n: number, target: number, amount: number): number {
  return n + Math.max(-amount, Math.min(amount, target - n));
}

export function advance(
  level: TheaterLevel,
  prev: Frame,
  ghosts: readonly Actor[],
  input: Input,
  previousGhosts: readonly Actor[] = [],
  recorded?: Frame
): Frame {
  if (prev.won) return prev;
  const a = { ...prev.actor };
  if (prev.failed)
    return {
      ...prev,
      failed: prev.failed + 1,
      effect: undefined,
      storm: prev.storm && charge(prev.storm),
      pass: prev.pass && { ...prev.pass, toss: false, ghostToss: false },
    };
  const next: Frame = {
    ...prev,
    actor: a,
    effect: undefined,
    buffer: input.jump ? 8 : Math.max(0, prev.buffer - 1),
    grace: a.grounded ? 6 : Math.max(0, prev.grace - 1),
    flight: Math.max(0, prev.flight - 1),
  };
  if (input.wind && level.crate !== undefined) {
    a.wind = !a.wind;
    next.effect = 'wind';
  }
  if (input.move) a.facing = input.move;
  if (!next.flight) a.vx = approach(a.vx, input.move * RUN, a.grounded ? 56 : 31);
  const rail = level.motion === 'rail';
  let lifts: CableCar[] = [];
  if (rail) {
    // Riders cannot move their own cars. Once a take is saved the driver
    // replays the exact cable positions, including stops and jumps.
    next.cable = ghosts.length ? recorded?.cable : prev.cable;
    lifts = cars(next.cable);
    if (prev.ride !== undefined) {
      a.x += lifts[prev.ride].x - cars(prev.cable)[prev.ride].x;
    }
    next.ride = undefined;
  }
  if (next.crate !== undefined) next.crate = pushBox(level, next.crate, [a, ...ghosts]);
  if (prev.storm) next.storm = charge(prev.storm);
  const performance = prev.performance;
  if (performance && !performance.practice) {
    next.performance = project(level.concert!, performance, ghosts);
    const old = performance.deck;
    const deck = next.performance.deck;
    const riding = old?.solid && a.grounded && a.y === old.top;
    const follow = performance.follow && !input.move && !a.grounded;
    next.performance.follow = false;
    if (old?.solid && deck?.solid && (riding || follow)) {
      a.x += deck.x - old.x;
      if (riding) a.y = deck.top;
      // Neutral jumps keep horizontal transport, including a recorded turn.
      // A direction input releases the rider to jump to a pier instead.
      next.performance.follow = !!follow || (!input.move && next.buffer > 0);
      if (next.performance.follow) a.vx = 0;
    }
  }
  const surfaces = performance?.practice
    ? [{ left: 0, right: WIDTH, top: RUNWAY }]
    : next.storm
      ? stormDecks(next.storm, level.platforms)
      : prev.pass
        ? prev.pass.phase === 'practice'
          ? [level.platforms[0]]
          : [level.platforms[1], parcel]
        : level.platforms.slice();
  if (next.crate !== undefined) {
    surfaces.push({ left: next.crate - BOX, right: next.crate + BOX, top: surfaces[0].top - BOX_HEIGHT });
    if (onCrate(level, prev.actor)) {
      a.x = Math.min(level.platforms[0].right - HALF, a.x + next.crate - prev.crate!);
    }
  }
  const launch = (speed: number, effect: Frame['effect']) => {
    a.vy = -speed;
    next.buffer = next.grace = 0;
    next.effect = effect;
    a.grounded = false;
  };
  const jumping = next.buffer > 0 && next.grace > 0;
  if (jumping) {
    a.fromBox = onCrate(level, prev.actor);
    launch(JUMP, 'jump');
  }
  const startX = a.x;
  a.x = Math.max(HALF, Math.min(WIDTH - HALF, a.x + a.vx / HZ));
  if (prev.pass) a.x = Math.max(ghosts.length ? HALF : 170, Math.min(1080, a.x));
  for (const s of surfaces) {
    if (performance) continue; // Floating piers allow approach from below.
    // The middle floor spans the underpass. Its walls end at the broken deck.
    if (next.storm && a.y > glass.top) continue;
    if (a.y <= s.top) continue;
    if (startX + HALF <= s.left && a.x + HALF > s.left) a.x = s.left - HALF;
    if (startX - HALF >= s.right && a.x - HALF < s.right) a.x = s.right + HALF;
  }
  // Jumping in a gust or running off a ledge in it converts the waiting
  // shadow's force into a ballistic flight. The caster never boosts itself.
  const landings = rail ? [...surfaces, ...lifts] : surfaces;
  const deck = next.performance?.deck;
  if (deck?.solid && !performance?.practice) landings.push(deck);
  const supported = landings.some((s) => s.top === a.y && a.x + HALF > s.left && a.x - HALF < s.right);
  if (!performance && (jumping || (a.grounded && !supported))) {
    const gust = ghosts.find((g) => g.y === level.platforms[1].top && inWind(g, a.x, a.y));
    if (gust) {
      launch(JUMP, 'blast');
      next.flight = 53;
      a.vx = gust.facing * FLIGHT;
      a.facing = gust.facing;
    }
  }
  a.grounded = false;
  a.vy += GRAVITY / HZ;
  a.y += a.vy / HZ;
  // The suspended cars are one-way decks. Their sides never wall off the lower lane.
  for (const s of landings) {
    const lastTop = s === deck ? (performance?.deck?.top ?? s.top) : s.top;
    if (a.x + HALF <= s.left || a.x - HALF >= s.right || prev.actor.y > lastTop || a.y < s.top) continue;
    if (!prev.actor.grounded) next.effect = 'land';
    a.y = s.top;
    a.vy = 0;
    a.grounded = true;
    a.fromBox = false;
    if (next.lifted) next.lifted = false;
    if ('car' in s) next.ride = (s as CableCar).car;
    next.flight = 0;
    next.grace = 6;
  }
  if (rail && !ghosts.length && a.grounded && a.y === level.platforms[1].top) {
    next.cable = a.x;
  }
  if (level.motion === 'lift') {
    const g = ghosts[0],
      before = previousGhosts[0];
    // Sweep both surfaces. A rising hat can catch the player's feet even
    // before the player's own jump has reached its apex.
    if (
      g &&
      before &&
      g.fromBox &&
      a.fromBox &&
      g.vy < 0 &&
      g.y < before.y &&
      Math.abs(g.x - a.x) <= 46 &&
      prev.actor.y <= before.y - HAT &&
      a.y >= g.y - HAT
    ) {
      a.y = g.y - HAT;
      a.fromBox = false;
      next.lifted = true;
      launch(BOUNCE + Math.min(120, -g.vy * 0.28), 'lift');
    }
  }
  if (performance) {
    if (performance.practice) next.performance = project(level.concert!, performance, ghosts, a);
    else if (a.grounded) next.performance!.follow = false;
    finishConcert(level, next);
    return next;
  }
  if (!rail && !prev.pass && !prev.storm && a.vy > 0) {
    for (const ghost of ghosts) {
      const top = ghost.y - HAT;
      if (!ghost.grounded || Math.abs(ghost.x - a.x) > 42 || prev.actor.y > top || a.y < top) continue;
      a.y = top;
      next.flight = 0;
      launch(BOUNCE, 'bounce');
      break;
    }
  }
  if (prev.pass) next.pass = moveBall(prev.pass, a, ghosts[0], !!input.toss, !!recorded?.pass?.toss);
  if (next.storm) {
    const source = next.storm.practice ? next : recorded;
    landStorm(next.storm, a, source?.effect === 'land' ? source.actor.x : undefined);
  }
  if (next.storm?.hit || next.pass?.phase === 'lost') next.failed = 1;
  const canCollect = next.pass
    ? ['carried', 'down'].includes(next.pass.phase)
    : next.storm
      ? starActive(next.storm)
      : true;
  if (
    !next.failed &&
    canCollect &&
    !next.spark &&
    Math.hypot(level.spark.x - a.x, level.spark.y - (a.y - 32)) < 30
  )
    next.spark = true;
  const exit = level.platforms[level.platforms.length - 1];
  next.won =
    !next.failed &&
    a.grounded &&
    a.y === exit.top &&
    (next.pass
      ? next.pass.phase === 'caught' && a.x <= level.goal + 22
      : (!next.storm || (next.storm.core && next.storm.glassAge >= 0)) && a.x >= level.goal - 22);
  return next;
}

/** One reversible take, with earlier takes playing in parallel on the same clock. */
export class Theater {
  readonly takes: Recording[] = [];
  marks: ReturnType<typeof cues>;
  private frames: Frame[];

  constructor(readonly level: TheaterLevel) {
    this.marks = cues(level, []);
    this.frames = [initial(level)];
  }

  get tick() {
    return this.frames.length - 1;
  }
  get frame() {
    return this.frames[this.tick];
  }
  get history(): Recording {
    return this.frames;
  }

  ghosts(tick = this.tick): Actor[] {
    return this.takes.map((take, i) => performer(take, tick, !i && !!this.level.concert?.reverse));
  }

  /** Upcoming upward contacts are signaled before the ghost leaves the floor. */
  jumpLead(tick = this.tick) {
    const jump = this.marks.jumps.find((t) => t >= tick);
    return jump === undefined ? Infinity : jump - tick;
  }

  timeToJump(tick = this.tick) {
    const f = this.frames[tick];
    if (this.level.motion === 'rail') return f.ride === 0 && (f.cable ?? 0) > RIGHT_MARK - 60;
    const lead = this.jumpLead(tick);
    return lead >= 11 && lead <= 39 && onCrate(this.level, f.actor);
  }

  step(input: Input): boolean {
    if (this.frame.won || this.tick >= MAX_TICKS || (this.frame.failed ?? 0) >= 24) return false;
    if (
      !this.tick &&
      !input.move &&
      !input.jump &&
      !input.wind &&
      !(input.play && this.takes.length && this.level.concert)
    )
      return false;
    const take = this.takes[0];
    const next = advance(
      this.level,
      this.frame,
      this.ghosts(this.tick + 1),
      input,
      this.level.motion === 'lift' ? this.ghosts() : undefined,
      take?.[this.tick + 1] ?? (this.level.motion === 'rail' ? take?.at(-1) : undefined)
    );
    this.frames.push(next);
    return true;
  }

  save(): boolean {
    if (!this.tick || !this.frame.actor.grounded || this.frame.won || this.takes.length >= this.level.slots)
      return false;
    if (!this.rehearsed) return false;
    if (this.level.motion && !this.takes.length) this.marks = cues(this.level, this.frames);
    this.takes.push(this.frames);
    this.retry();
    return true;
  }

  retry(): void {
    this.frames = [initial(this.level, !!this.takes.length, this.takes)];
  }

  get rehearsed(): boolean {
    if (this.level.concert) return canKeep(this.level.concert, this.frame);
    const { pass, storm } = this.frame;
    return pass ? pass.rehearsed : storm ? storm.aimedGlass : true;
  }

  reset(): void {
    this.takes.length = 0;
    this.marks = cues(this.level, []);
    this.retry();
  }

  get canJoin(): boolean {
    const take = this.takes.at(-1);
    if (this.level.concert || this.level.motion === 'rail' || !take || this.tick) return false;
    return (
      !this.level.motion || (this.takes.length === 2 && take.at(-1)!.actor.y === this.level.platforms[1].top)
    );
  }

  // The first lift still has to be performed live. Once recorded, the same
  // successful ascent can be reused on the final run across the bridge.
  join(): boolean {
    if (!this.canJoin) return false;
    const take = this.takes.at(-1)!;
    this.frames = take.slice();
    return true;
  }

  // Recover the original editable take, including its box and optional spark.
  editLast(): boolean {
    const take = this.takes.pop();
    if (!take) return false;
    if (this.level.motion) this.marks = cues(this.level, this.takes[0] ?? []);
    this.frames = take.slice();
    return true;
  }

  rewind(ticks: number): void {
    this.frames.length = Math.max(1, this.frames.length - ticks);
  }

  recover(): void {
    while (this.tick > 0) {
      this.rewind(1);
      const { x, y, grounded } = this.frame.actor;
      if (grounded && this.level.platforms.some((p) => p.top === y && x >= p.left + 38 && x <= p.right - 38))
        return;
    }
  }
}
