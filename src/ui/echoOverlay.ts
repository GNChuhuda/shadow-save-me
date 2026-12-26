import { getGhost } from '../core/rules';
import type { GameState, Point } from '../core/types';
import type { LevelDefinition } from '../levels/schema';
import { echoTrail } from './echoTrail';

const ns = 'http://www.w3.org/2000/svg';

function stroke(name: string): SVGPolylineElement {
  const line = document.createElementNS(ns, 'polyline');
  line.setAttribute('class', name);
  line.setAttribute('vector-effect', 'non-scaling-stroke');
  return line;
}

/** Keep the time order of a return trip, even when two visits share a badge. */
export class EchoOverlay {
  private readonly svg = document.createElementNS(ns, 'svg');
  private readonly history = stroke('echo-history');
  private readonly outline = stroke('echo-outline');
  private readonly path = stroke('echo-path');
  private past: Point[] = [];
  private future: Point[] = [];
  readonly marks: { node: HTMLElement; point: Point; x: number; y: number }[] = [];

  constructor(private readonly root: HTMLElement) {
    this.svg.classList.add('echo-trace');
    this.svg.setAttribute('aria-hidden', 'true');
    this.svg.append(this.history, this.outline, this.path);
    root.prepend(this.svg);
  }

  sync(state: GameState, level: LevelDefinition): void {
    const { past, upcoming } = echoTrail(state, level);
    const ghost = getGhost(state, level);
    this.past = ghost ? [...past, ghost] : past;
    const queued: Point[] = [];
    for (const { point, steps } of upcoming) {
      for (const step of steps) queued[step] = point;
    }
    if (ghost) queued[0] = ghost;
    this.future = queued.filter(Boolean);
    while (this.marks.length > upcoming.length) this.marks.pop()!.node.remove();
    upcoming.forEach(({ point, steps }, i) => {
      let mark = this.marks[i];
      if (!mark) {
        const node = document.createElement('b');
        node.className = 'echo-step';
        this.root.append(node);
        mark = { node, point, x: 0, y: 0 };
        this.marks.push(mark);
      }
      mark.point = point;
      mark.node.textContent = steps.join('·');
      mark.node.dataset.in = String(steps[0]);
      mark.node.classList.toggle('repeat', steps.length > 1);
      mark.node.setAttribute('aria-label', `影子将在 ${steps.join(' 和 ')} 步后到达`);
    });
  }

  /** Coordinates are either projected screen pixels or tile units on the flat board. */
  draw(project: (point: Point) => string): void {
    const past = this.past.map(project).join(' ');
    const future = this.future.map(project).join(' ');
    if (this.history.getAttribute('points') !== past) this.history.setAttribute('points', past);
    if (this.path.getAttribute('points') !== future) {
      this.outline.setAttribute('points', future);
      this.path.setAttribute('points', future);
    }
  }

  /** The flat grid is recreated on every move and scales with the playfield. */
  static flat(board: HTMLElement, state: GameState, level: LevelDefinition): void {
    const tiles = board.querySelectorAll<HTMLElement>('.tile');
    const overlay = new EchoOverlay(board);
    overlay.sync(state, level);
    overlay.svg.setAttribute('viewBox', `0 0 ${level.width} ${level.height}`);
    overlay.svg.setAttribute('preserveAspectRatio', 'none');
    overlay.draw(p => `${p.x + 0.5},${p.y + 0.5}`);
    for (const { node, point } of overlay.marks) {
      tiles[point.y * level.width + point.x].append(node);
    }
  }
}
