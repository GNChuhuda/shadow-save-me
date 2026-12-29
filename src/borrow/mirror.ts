import { body, hurt, delay, slashRadius, type Chord, type Finale, type Seam } from './finale';
import { effect, type Duel } from './engine';
import { project } from './contest';
import { inNet } from './weave';
import type { Point } from './levels';

interface Moment {
  at: number;
  p: Point;
  angle: number;
  pin: number | null;
  dir: number;
  selected: 'gold' | 'white';
}
interface Reflection extends Chord {
  at: number;
  kind: 'wall' | 'net';
  center: Point | null;
}
export interface EchoHistory {
  samples: Moment[];
  actions: Reflection[];
  ghost?: Moment;
  wall?: Seam;
  net?: { p: Point; left: number };
}
export const mirrorNetDuration = 1.3;
export const opposite = (p: Point): Point => [-p[0], -p[1]];
export function mirror(): EchoHistory {
  return { samples: [], actions: [] };
}
export function recordShadow(s: Duel, e: EchoHistory) {
  const f = s.finale!;
  e.samples.push({
    at: f.elapsed,
    p: opposite(body(s)),
    angle: s.angle + Math.PI,
    pin: s.pin === null ? null : s.pin + Math.PI,
    dir: s.dir,
    selected: f.selected,
  });
}
// Replay actual positions, including mid-flight and queued inputs. A half-turn
// preserves the direction of travel. Only the player's actions enter this tape.
export function replayShadow(s: Duel, f: Finale, dt: number) {
  const e = f.echo;
  recordShadow(s, e);
  const cursor = f.elapsed - delay + 1e-8;
  while (e.samples[0]?.at <= cursor) e.ghost = e.samples.shift();
  if (e.wall && (e.wall.left -= dt) <= 0) e.wall = undefined;
  if (e.net && (e.net.left -= dt) <= 0) e.net = undefined;
  while (e.actions[0]?.at <= cursor) {
    const event = e.actions.shift()!;
    const a = opposite(event.a),
      b = opposite(event.b);
    effect(s, 'break', a);
    if (event.kind === 'wall') {
      e.wall = { a, b, left: 6.5 };
      f.blades.push({ a, b, black: true, left: 0 });
      if (project(a, b, body(s)).distance < slashRadius)
        hurt(s, f, body(s), '镜斩命中 · 避开紫线', 'mirrorSlash');
    } else if (event.center) {
      e.net = { p: opposite(event.center), left: mirrorNetDuration };
    }
  }
  if (e.net && inNet(body(s), e.net.p)) hurt(s, f, body(s), '避开分身的捕获网', 'mirrorNet');
}
