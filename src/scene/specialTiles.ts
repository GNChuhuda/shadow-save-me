import * as THREE from 'three';
import { getGhost, getPlayer, isPulseTile, nextBeat, pointsEqual } from '../core/rules';
import type { GameState, Point } from '../core/types';
import type { LevelDefinition } from '../levels/schema';
import { FLOOR_TOP, glowMaterial } from './helpers';

interface Shutter {
  point: Point;
  beat: number;
  panel: THREE.Group;
  edge: THREE.MeshBasicMaterial;
  raised: boolean;
}

/** Time only animates the hardware. The game state alone determines which gates open. */
export class SpecialTiles {
  readonly group = new THREE.Group();
  private readonly shutters: Shutter[] = [];
  private readonly seam = glowMaterial(0x7ddfff, 0.5);

  constructor(private readonly level: LevelDefinition) {
    if (level.mechanics.mirror) this.buildMirror(level);
    if (level.mechanics.pulse) {
      level.map.forEach((row, y) => [...row].forEach((cell, x) => {
        if (isPulseTile(cell)) this.buildShutter({ x, y }, Number(cell));
      }));
    }
  }

  private buildMirror(level: LevelDefinition): void {
    const center = (level.width - 1) / 2;
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, level.height), this.seam);
    line.position.set(center, 0.68, (level.height - 1) / 2);
    this.group.add(line);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.77, level.height), glowMaterial(0x61cfff, 0.19));
    glass.position.copy(line.position);
    this.group.add(glass);
    const tick = new THREE.BoxGeometry(0.47, 0.03, 0.045);
    const gem = new THREE.OctahedronGeometry(0.23);
    for (let y = 0; y < level.height; y++) {
      const end = y === 0 || y === level.height - 1;
      const mark = new THREE.Mesh(end ? gem : tick, this.seam);
      mark.position.set(center, 0.74, y);
      this.group.add(mark);
    }
  }

  private buildShutter(point: Point, beat: number): void {
    const { x, y } = point;
    const panel = new THREE.Group();
    const edge = new THREE.MeshBasicMaterial();
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.56, 4, 1, Math.PI / 4), edge);
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(x, FLOOR_TOP + 0.02, y);
    this.group.add(rim);
    const metal = new THREE.MeshStandardMaterial({ color: 0x6e3035, metalness: 0.4, roughness: 0.3 });
    for (const side of [-1, 1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.49, 0.35), metal);
      slab.position.set(0, 0.245, side * 0.22);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.83, 0.04, 0.06), edge);
      strip.position.set(0, 0.50, side * 0.34);
      panel.add(slab, strip);
    }
    panel.position.set(x, FLOOR_TOP, y);
    this.group.add(panel);
    this.shutters.push({ point, beat, panel, edge, raised: false });
  }

  sync(state: GameState, animate: boolean): void {
    const ghost = getGhost(state, this.level);
    for (const gate of this.shutters) {
      const open = gate.beat === nextBeat(state);
      gate.raised = !open && !pointsEqual(getPlayer(state), gate.point) && !pointsEqual(ghost, gate.point);
      gate.edge.color.setHex(open ? 0x65ffce : 0xff7654);
      if (!animate) gate.panel.scale.y = gate.raised ? 1 : 0.015;
    }
  }

  update(dt: number, time: number): void {
    this.seam.opacity = 0.68 + Math.sin(time * 1.9) * 0.13;
    for (const { panel, raised } of this.shutters) {
      panel.scale.y = THREE.MathUtils.damp(panel.scale.y, raised ? 1 : 0.015, 18, dt);
    }
  }
}
