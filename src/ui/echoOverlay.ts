import type { GameState, Point } from '../core/types';
import type { LevelDefinition } from '../levels/schema';
import { echoSegments, echoTrail, type EchoSegment } from './echoTrail';

const ns = 'http://www.w3.org/2000/svg';

function stroke(name: string): SVGPathElement {
  const line = document.createElementNS(ns, 'path');
  line.setAttribute('class', name);
  line.setAttribute('vector-effect', 'non-scaling-stroke');
  return line;
}

/** Project dashed history and pending footprints onto the same grid as the actors. */
export class EchoOverlay {
  private readonly svg = document.createElementNS(ns, 'svg');
  private readonly strokes = new Map<string, SVGPathElement>();
  private segments: EchoSegment[] = [];
  readonly marks: { node: HTMLElement; point: Point; x: number; y: number }[] = [];

  constructor(private readonly root: HTMLElement, level: LevelDefinition) {
    this.svg.classList.add('echo-trace');
    this.svg.setAttribute('aria-hidden', 'true');
    // The same small set of SVG paths is reused for the entire level.
    const axes = level.mechanics.switchableMirror ? ['lr', 'ud'] : [''];
    for (const name of ['history', 'outline', 'path']) {
      for (const axis of name === 'outline' ? [''] : axes) {
        const path = stroke('echo-' + name);
        if (axis) path.dataset.axis = axis;
        this.svg.append(path);
        this.strokes.set(name + axis, path);
      }
    }
    root.prepend(this.svg);
  }

  sync(state: GameState, level: LevelDefinition): void {
    const trail = echoTrail(state, level);
    this.segments = echoSegments(state, level, trail);
    const { upcoming } = trail;
    while (this.marks.length > upcoming.length) this.marks.pop()!.node.remove();
    upcoming.forEach(({ point, steps, axis, jump }, i) => {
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
      mark.node.classList.toggle('jump', Boolean(jump));
      if (axis) mark.node.dataset.axis = axis;
      mark.node.setAttribute('aria-label', `影子将在 ${steps.join(' 和 ')} 步后${jump ? '换镜跳到这里' : '到达'}`);
    });
  }

  /** Coordinates are either projected screen pixels or tile units on the flat board. */
  draw(project: (point: Point) => string): void {
    const paths = new Map<string, string>();
    for (const { axis, history, points } of this.segments) {
      const key = history ? 'history' : 'path';
      const id = key + (axis ?? '');
      const coords = points.map(project);
      const line = 'M' + coords.join(' L') + (points.length === 1 ? ' l0 0' : '');
      paths.set(id, (paths.get(id) ?? '') + line);
      if (!history) paths.set('outline', (paths.get('outline') ?? '') + line);
    }
    for (const [key, path] of this.strokes) {
      const d = paths.get(key) ?? '';
      if (path.getAttribute('d') !== d) path.setAttribute('d', d);
    }
  }

  /** The flat grid is recreated on every move and scales with the playfield. */
  static flat(board: HTMLElement, state: GameState, level: LevelDefinition): void {
    const tiles = board.querySelectorAll<HTMLElement>('.tile');
    const overlay = new EchoOverlay(board, level);
    overlay.sync(state, level);
    overlay.svg.setAttribute('viewBox', `0 0 ${level.width} ${level.height}`);
    overlay.svg.setAttribute('preserveAspectRatio', 'none');
    overlay.draw(p => `${p.x + 0.5},${p.y + 0.5}`);
    for (const { node, point } of overlay.marks) {
      tiles[point.y * level.width + point.x].append(node);
    }
  }
}
