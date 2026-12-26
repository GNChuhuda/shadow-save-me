import { Vector3, type Camera } from 'three';
import { getFarGhost, getGhost, getPlayer, isPulseTile, mirrorAxis, nextBeat, pointsEqual, turnsUntilRotation } from '../core/rules';
import type { GameState, Point } from '../core/types';
import type { LevelDefinition } from '../levels/schema';
import { EchoOverlay } from '../ui/echoOverlay';
import { bridgeBadge, getMechanisms, mechanismMark } from '../ui/mechanisms';
import { FLOOR_TOP } from './helpers';

interface Label {
  node: HTMLElement;
  line: HTMLElement;
  anchor: Vector3;
  pad: boolean;
  offset?: readonly [number, number];
  x: number;
  y: number;
  width: number;
}

/** Project sharp, fixed-size text after bloom. A leader keeps each label tied to its tile. */
export class BoardLabels {
  private readonly root = document.createElement('div');
  private readonly labels: Label[] = [];
  private readonly floorMarks: { node: HTMLElement; point: Point; tile: string; x: number; y: number }[] = [];
  private readonly point = new Vector3();
  private actors: Point[] = [];
  private trace?: EchoOverlay;

  constructor(level: LevelDefinition, container: HTMLElement) {
    this.root.className = 'board-labels';
    this.root.setAttribute('aria-hidden', 'true');
    const { gates, pads, door } = getMechanisms(level);
    if (level.mechanics.dualEcho) this.root.classList.add('dual', 'dense');
    if (level.mechanics.pulse || level.mechanics.switchableMirror || level.mechanics.rotatingBridges) {
      this.root.classList.add('dense');
      level.map.forEach((row, y) => [...row].forEach((cell, x) => {
        if (!isPulseTile(cell) && cell !== 'M' && cell !== 'P' && cell !== '+') return;
        const node = document.createElement('b');
        if (cell === 'P' || cell === '+') {
          node.className = cell === 'P' ? 'pivot-mark' : 'rotation-mark';
          if (cell === 'P') node.innerHTML = '↻<span class="letter">P</span>';
        } else {
          node.className = cell === 'M' ? 'pulse-mark mirror-switch' : 'pulse-mark';
          node.textContent = cell === 'M' ? '◈' : cell;
        }
        this.root.append(node);
        this.floorMarks.push({ node, point: { x, y }, tile: cell, x: 0, y: 0 });
      }));
    }
    // Place gates first so adjacent pads can move away from their frames.
    const names = [...gates.keys(), ...(door ? [door.tile] : []), ...pads.keys()];
    for (const tile of names) {
      const { x, y } = level.positions.markers[tile];
      const pad = pads.has(tile);
      const node = document.createElement('div');
      node.className = 'board-label';
      node.innerHTML = mechanismMark(level, tile);
      const line = document.createElement('i');
      line.style.backgroundColor = (pads.get(tile) ?? gates.get(tile) ?? door)!.color;
      node.prepend(line);
      this.root.append(node);
      this.labels.push({
        node, line, pad, anchor: new Vector3(x, FLOOR_TOP + (pad ? 0.1 : 1.3), y),
        offset: level.labelOffsets?.[tile],
        x: 0, y: 0, width: 0,
      });
    }
    container.append(this.root);
  }

  sync(state: GameState, level: LevelDefinition, showTrail: boolean, showLetters: boolean): void {
    this.root.classList.toggle('no-letters', !showLetters);
    if (showTrail) {
      this.trace ??= new EchoOverlay(this.root, level);
      this.trace.sync(state, level);
    } else if (this.trace) {
      // Hidden numbers must no longer displace switch labels.
      this.trace.remove();
      this.trace = undefined;
    }
    const player = getPlayer(state);
    this.actors = [player, getGhost(state, level), getFarGhost(state, level)]
      .filter((point): point is Point => point !== null);
    const countdown = turnsUntilRotation(state, level);
    const badge = countdown ? bridgeBadge(state, level) : undefined;
    for (const { node, point, tile } of this.floorMarks) {
      if (tile === '+') {
        node.hidden = !pointsEqual(point, badge);
        node.textContent = countdown ? '↻' + countdown : '';
        node.classList.toggle('imminent', countdown === 1);
      } else if (tile === 'M') node.dataset.axis = mirrorAxis(state);
      else if (isPulseTile(tile)) node.classList.toggle('open', Number(tile) === nextBeat(state));
      node.classList.toggle('occupied', tile === 'P'
        ? this.actors.some(actor => pointsEqual(point, actor)) : pointsEqual(point, player));
    }
  }

  update(camera: Camera, width: number, height: number, won: boolean): void {
    if (this.root.hidden !== won) this.root.hidden = won;
    if (won) return;
    const small = Math.min(width, height) < 480;
    this.root.classList.toggle('compact', small);
    const dense = this.root.classList.contains('dense');
    const symbols = this.root.classList.contains('no-letters');
    const tiny = small && dense;
    const halfHeight = tiny ? 8 : small ? 10 : 12;
    const focalLength = height * camera.projectionMatrix.elements[5] / 2;
    const radius = tiny ? 6 : small ? 7.5 : 11;
    if (this.trace) {
      this.trace.draw(({ x, y }) => {
        const p = this.point.set(x, FLOOR_TOP + 0.08, y).project(camera);
        return `${Math.round((p.x + 1) * width / 2)},${Math.round((1 - p.y) * height / 2)}`;
      });
      for (const mark of this.trace.marks) {
        const p = this.point.set(mark.point.x, FLOOR_TOP + 0.08, mark.point.y);
        // Put a return visit by the echo's feet unless the next badge is directly below it.
        if (mark.lane) {
          // The blue trail passes above the violet one. Spread repeated visits out
          // to opposite corners so both counts and the actor remain readable.
          const occupied = this.actors.some(actor => pointsEqual(actor, mark.point));
          const shared = this.trace.marks.some(other => other !== mark && pointsEqual(other.point, mark.point));
          const offset = shared || occupied ? (tiny ? 0.335 : 0.295) : 0.155;
          const sign = mark.lane === 'far' ? -1 : 1;
          p.x += offset * sign;
          p.z += offset * sign;
        } else if (this.actors.some(actor => pointsEqual(mark.point, actor)) ||
                   this.floorMarks.some(floor => pointsEqual(floor.point, mark.point))) {
          const below = this.trace.marks.some(other =>
            other.point.x === mark.point.x && other.point.y === mark.point.y + 1);
          if (below) p.x += 0.30;
          else p.z += 0.33;
        }
        p.project(camera);
        mark.x = Math.round((p.x + 1) * width / 2);
        mark.y = Math.round((1 - p.y) * height / 2);
        mark.node.style.transform = `translate(${mark.x}px,${mark.y}px) translate(-50%,-50%)`;
      }
    }
    for (const shutter of this.floorMarks) {
      const { point, node, tile } = shutter;
      if (node.hidden) continue;
      const p = this.point.set(point.x, FLOOR_TOP + 0.24, point.y);
      // Keep the deck's directional arrows clear. Move the P glyph off the
      // central hub only when a character or a pending echo needs that space.
      if (tile === '+' || (tile === 'P' && (node.classList.contains('occupied') ||
          this.trace?.marks.some(mark => pointsEqual(mark.point, point))))) {
        p.x += 0.35;
        p.z -= 0.3;
      }
      p.project(camera);
      const x = Math.round((p.x + 1) * width / 2);
      const y = Math.round((1 - p.y) * height / 2);
      shutter.x = x;
      shutter.y = y;
      node.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    }

    for (const label of this.labels) {
      const p = this.point.copy(label.anchor).project(camera);
      const x = (p.x + 1) * width / 2;
      const y = (1 - p.y) * height / 2;
      label.width = symbols ? 2 * halfHeight : label.pad ? (tiny ? 27 : small ? 32 : 41) : (tiny ? 16 : small ? 19 : 24);
      if (symbols) {
        // Short colour bars sit on the lintel. Role icons stay on their own pads
        // unless a character, a countdown or a neighbouring icon needs the space.
        label.x = x;
        label.y = y;
      } else if (label.offset) {
        label.x = x + label.offset[0] * 2 * halfHeight;
        label.y = y + label.offset[1] * 2 * halfHeight;
      } else {
        p.copy(label.anchor);
        p.y = FLOOR_TOP + 1.55;
        p.project(camera);
        label.x = x;
        label.y = (1 - p.y) * height / 2 - halfHeight;
      }

      // Move neighbouring labels apart horizontally first. The resulting position
      // determines whether a label would cover an actor's head on a narrow board.
      for (const other of this.labels) {
        if (label === other) break;
        const dx = label.x - other.x;
        const dy = label.y - other.y;
        const gap = (label.width + other.width) / 2 + 4;
        if (Math.abs(dy) < halfHeight * 2 + 4 && Math.abs(dx) < gap && Math.abs(dx) > Math.abs(dy)) {
          label.x = other.x + Math.sign(dx) * gap;
        }
      }

      let shorten = 0;
      for (const actor of this.actors) {
        p.set(actor.x, FLOOR_TOP + 0.6, actor.y);
        const size = focalLength / camera.position.distanceTo(p);
        if (actor.x === label.anchor.x && actor.y === label.anchor.z) shorten = size * 0.65;
        p.project(camera);
        const dx = (p.x + 1) * width / 2 - label.x;
        const head = (1 - p.y) * height / 2 - size * 0.58;
        if (Math.abs(dx) < label.width / 2 + size * 0.44 &&
            label.y + halfHeight > head && label.y - halfHeight < head + size) {
          if (label.offset) label.x += (dx > 0 ? -1 : 1) * (label.width / 2 + size * 0.44 - Math.abs(dx) + 2);
          else label.y = head - halfHeight - 2;
        }
      }

      // The only remaining adjustment is upwards, away from the floor.
      for (const other of this.labels) {
        if (label === other) break;
        const gap = 2 * halfHeight + 4;
        if (Math.abs(label.x - other.x) < (label.width + other.width) / 2 + 3 &&
            Math.abs(label.y - other.y) < gap) {
          label.y = other.y - gap;
        }
      }
      // The digits belong to particular squares. Move a badge, never the digit.
      if (dense || symbols || this.trace) {
        const blocked = (left: number, top: number): boolean => {
          if (left < label.width / 2 + 4 || left > width - label.width / 2 - 4 ||
              top < halfHeight + 3 || top > height - halfHeight - 3) return true;
          for (const gate of this.floorMarks) {
            if (gate.node.hidden) continue;
            if (Math.abs(left - gate.x) < label.width / 2 + radius + 2 &&
                Math.abs(top - gate.y) < halfHeight + radius + 2) return true;
          }
          if (this.trace) {
            for (const mark of this.trace.marks) {
              const r = mark.node.classList.contains('jump') ? radius * 1.25 : radius;
              const horizontal = mark.node.classList.contains('repeat') ? r * 1.55 : r;
              if (Math.abs(left - mark.x) < label.width / 2 + horizontal + 2 &&
                  Math.abs(top - mark.y) < halfHeight + r + 2) return true;
            }
          }
          for (const other of this.labels) {
            if (other === label) break;
            if (Math.abs(left - other.x) < (label.width + other.width) / 2 + 3 &&
                Math.abs(top - other.y) < halfHeight * 2 + 3) return true;
          }
          for (const actor of this.actors) {
            const a = this.point.set(actor.x, FLOOR_TOP + 0.6, actor.y);
            const size = focalLength / camera.position.distanceTo(a);
            a.project(camera);
            if (Math.abs(left - (a.x + 1) * width / 2) < label.width / 2 + size * 0.45 &&
                Math.abs(top - (1 - a.y) * height / 2) < halfHeight + size * 0.52) return true;
          }
          return false;
        };
        if (blocked(label.x, label.y)) {
          // Prefer the configured side. Search outwards only on collisions.
          search: for (let r = 4; r <= 64; r += 4) {
            for (let i = 0; i < 12; i++) {
              const angle = Math.PI * i / 6;
              const cx = label.x + r * Math.cos(angle);
              const cy = label.y + r * Math.sin(angle);
              if (!blocked(cx, cy)) {
                label.x = cx;
                label.y = cy;
                break search;
              }
            }
          }
        }
      }
      label.y = Math.max(halfHeight + 3, Math.min(height - halfHeight - 3, label.y));
      label.x = Math.max(label.width / 2 + 4, Math.min(width - label.width / 2 - 4, label.x));
      const dx = x - label.x;
      const dy = y - label.y;
      label.node.style.transform = `translate(${Math.round(label.x)}px, ${Math.round(label.y)}px)`;
      if (this.trace?.marks.some(({ point }) => point.x === label.anchor.x && point.y === label.anchor.z)) {
        shorten = Math.max(shorten, radius);
      }
      const length = Math.max(0, Math.hypot(dx, dy) - shorten);
      // Scaling a one-pixel line overshoots at fractional display scaling.
      label.line.style.transform = `rotate(${Math.atan2(-dx, dy)}rad) scaleY(${length / 100})`;
    }
  }

  remove(): void {
    this.root.remove();
  }
}
