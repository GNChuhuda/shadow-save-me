import { line, map, oval, track, type C } from './art';
import type { CombatWarning } from './fieldWarnings';
import { clamp, type Duel } from './engine';
import { body, type Finale } from './finale';
import type { Point } from './levels';
import { ember } from './relayLight';
import type { Arena } from './scenery';

const ink = '#260d2a';
const red = '#ff5868';

// Keep the face and the floor marker visible, even at the top of a shallow arena.
function alertAt(c: C, a: Arena, p: Point, t: number, round = false) {
  const z = a.z;
  const side = p[0] < a.x ? 1 : -1;
  const radius = (round ? 26 : 28) + 1.5 * Math.sin(t * 7);
  c.save();
  c.translate(p[0], p[1] + (round ? 0 : 3 * z));
  c.scale(z, z);
  oval(c, [0, 0], radius, round ? radius : 10, '', ink, 5);
  oval(c, [0, 0], radius, round ? radius : 10, '', red, 2.5);
  c.translate(side * (radius + 6), -15);
  c.beginPath();
  c.moveTo(0, -12);
  c.lineTo(11, 8);
  c.lineTo(-11, 8);
  c.closePath();
  c.lineWidth = 5;
  c.strokeStyle = ink;
  c.stroke();
  c.fillStyle = '#ce1b3e';
  c.fill();
  c.lineWidth = 1.5;
  c.strokeStyle = '#ffc0a5';
  c.stroke();
  line(c, [0, -5], [0, 0], '#fffee0', 2.8);
  oval(c, [0, 4], 1.5, 1.5, '#fffee0');
  c.restore();
}

export function fieldMarks(c: C, a: Arena, s: Duel, reduced: boolean, warnings: CombatWarning[]) {
  for (const { mark, tone } of warnings) {
    if (mark && typeof mark !== 'string' && tone === 'danger') {
      alertAt(c, a, map(a, mark), reduced ? 0 : s.time);
    }
  }
  const hit = s.losses.at(-1);
  if (!hit || (hit.score && hit.kind !== 'score')) return;
  const score = hit.kind === 'score';
  const color = score ? '#e7b9ff' : s.weave?.defend ? '#ffd278' : '#ff8b76';
  floatLoss(c, a, hit.p, s.time - hit.at, reduced, score ? '+1' : '−1', color);
}

export function bossMarks(
  c: C,
  a: Arena,
  s: Duel,
  f: Finale,
  reduced: boolean,
  warnings: CombatWarning[]
) {
  const t = reduced ? 0 : s.time;
  const marks = new Set(warnings.map((cue) => cue.mark));
  if (marks.has('body')) alertAt(c, a, map(a, body(s)), t);
  if (marks.has('bird')) alertAt(c, a, track(a, s.angle), t);
  if (marks.has('core')) alertAt(c, a, map(a, f.core), t, true);
  const pass = s.relay?.pass;
  if (pass && !s.flight && marks.has('fire')) alertAt(c, a, ember(a, pass, pass.age, reduced), t, true);
  if (pass && marks.has('landing')) alertAt(c, a, map(a, pass.catchAt?.p ?? pass.end), t);
  const hit = f.wounds.at(-1);
  if (!hit || hit.phase !== f.phase) return;
  floatLoss(c, a, hit.p, s.time - hit.at, reduced, '−1', '#ff8b76');
}

function floatLoss(
  c: C,
  a: Arena,
  p: Point,
  age: number,
  reduced: boolean,
  label: string,
  color: string
) {
  if (age < 0 || age >= 1.1) return;
  const [x, y] = map(a, p);
  const z = a.z;
  c.save();
  c.globalAlpha *= clamp((1.1 - age) / 0.35);
  c.translate(x, y);
  c.scale(z, z);
  const side = x < a.x ? 1 : -1;
  c.translate(side * 45, -10 - (reduced ? 0 : 20 * clamp(age / 0.8)));
  c.font = 'bold 27px Arial,sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineWidth = 6;
  c.strokeStyle = '#3c0923';
  c.strokeText(label, 0, 0);
  c.fillStyle = color;
  c.fillText(label, 0, 0);
  c.restore();
}
