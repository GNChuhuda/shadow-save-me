import * as THREE from 'three';
import { getGhost, getPlayer, isPulseTile, mirrorAxis, nextBeat, pointsEqual } from '../core/rules';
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

/** A shared strip of graduations, turned with the courtyard. Each long tick lines up with a tile. */
function drawScale(ctx: CanvasRenderingContext2D, count: number, dial: boolean): void {
  const end = count / 2 - 0.25;
  const gold = '#ffc163';
  const blue = '#85dbff';
  const path = (points: number[][], color: string) => {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.fillStyle = color;
    ctx.fill();
  };
  const disc = (r: number, color: string) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  };

  ctx.fillStyle = '#21183c';
  ctx.fillRect(-end, -0.13, end * 2, 0.26);
  ctx.fillStyle = '#bc813c';
  ctx.fillRect(-end, -0.022, end * 2, 0.044);
  for (let i = 0; i <= (count - 1) * 2; i++) {
    const x = (i - count + 1) / 2;
    if (Math.abs(x) < 0.6) continue;
    const h = i % 2 ? 0.075 : 0.18;
    ctx.fillStyle = i % 2 ? '#d49957' : '#ffe5a9';
    ctx.fillRect(x - 0.024, -h, 0.048, 2 * h);
  }
  // Asymmetric tips make the mapping unambiguous even far away from the pointers.
  for (const x of [-end, end]) {
    path([[x, -0.21], [x + 0.16, 0], [x, 0.21], [x - 0.16, 0]], x < 0 ? blue : gold);
    path([[x, -0.1], [x + 0.06, 0], [x, 0.1], [x - 0.06, 0]], '#fffce3');
  }

  disc(0.48, '#aa7839');
  disc(0.448, '#191332');
  if (dial) {
    // The strip runs down the divider. Counter-rotate the dial so its head ends at three o'clock.
    ctx.rotate(-Math.PI / 2);
    ctx.beginPath();
    ctx.arc(0, 0, 0.307, 0.46 * Math.PI, 1.93 * Math.PI);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 0.098;
    ctx.stroke();
    path([[0.125, -0.082], [0.444, -0.13], [0.32, 0.19]], '#ffda79');
    path([[0, -0.16], [0.05, -0.05], [0.14, 0], [0.05, 0.05], [0, 0.16],
      [-0.05, 0.05], [-0.14, 0], [-0.05, -0.05]], blue);
  } else {
    path([[-0.355, 0.26], [0, -0.422], [0.355, 0.26], [0, 0.1]], gold);
    path([[-0.355, 0.26], [0, -0.422], [0, 0.1]], '#fff5bb');
    path([[0, 0.17], [0.088, 0.29], [0, 0.41], [-0.088, 0.29]], blue);
  }
}

/** Time only animates the hardware. The game state alone determines which gates open. */
export class SpecialTiles {
  readonly group = new THREE.Group();
  private readonly shutters: Shutter[] = [];
  private readonly seam = glowMaterial(0x7ddfff, 0.5);
  private alternateAxis?: THREE.Group;
  private switchRims?: THREE.MeshBasicMaterial;
  private glass?: THREE.MeshBasicMaterial;
  private inlay?: THREE.MeshBasicMaterial;

  constructor(private readonly level: LevelDefinition) {
    if (level.mechanics.mirror) this.buildMirror(level);
    if (level.mechanics.rotate) this.buildAstrolabe(level);
    if (level.mechanics.pulse) {
      level.map.forEach((row, y) => [...row].forEach((cell, x) => {
        if (isPulseTile(cell)) this.buildShutter({ x, y }, Number(cell));
      }));
    }
  }

  /** Three wall inlays share one atlas and one draw call. No markings on walkable tiles. */
  private buildAstrolabe(level: LevelDefinition): void {
    const length = level.height - 2;
    const canvas = document.createElement('canvas');
    canvas.width = length * 128;
    canvas.height = 2 * 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(128, 128);
    ctx.translate(length / 2, 0.5);
    drawScale(ctx, length, false);
    ctx.translate(0, 1);
    drawScale(ctx, length, true);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    this.inlay = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });

    const positions: number[] = [];
    const uv: number[] = [];
    const mid = (level.height - 1) / 2;
    const strip = (x: number, z: number, vertical: boolean, dial = false) => {
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) {
        const along = (u - 0.5) * length;
        const across = 0.5 - v;
        positions.push(x + (vertical ? -across : along), 0.655, z + (vertical ? along : across));
        uv.push(u, (v + (dial ? 0 : 1)) / 2);
      }
    };
    strip(mid, 0, false);
    strip(level.width - 1, mid, true);
    strip((level.width - 1) / 2, mid, true, true);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    this.group.add(new THREE.Mesh(geometry, this.inlay));
  }

  private buildMirror(level: LevelDefinition): void {
    const center = (level.width - 1) / 2;
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, level.height), this.seam);
    line.position.set(center, 0.68, (level.height - 1) / 2);
    this.group.add(line);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.77, level.height), glowMaterial(0x61cfff, 0.19));
    this.glass = glass.material;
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
    if (!level.mechanics.switchableMirror) return;

    // The warm guide rests on the walls, leaving all walkable tiles unobstructed.
    const mid = (level.height - 1) / 2;
    this.alternateAxis = new THREE.Group();
    const segment = new THREE.BoxGeometry(0.94, 0.04, 0.07);
    const gold = glowMaterial(0xffbf68, 0.85);
    for (let x = 0; x < level.width; x++) {
      if (level.map[mid]?.[x] !== '#') continue;
      const mark = new THREE.Mesh(segment, gold);
      mark.position.set(x, 0.68, mid);
      this.alternateAxis.add(mark);
    }
    this.group.add(this.alternateAxis);

    this.switchRims = new THREE.MeshBasicMaterial({ color: 0x78ddff });
    const rim = new THREE.RingGeometry(0.4, 0.52, 4);
    level.map.forEach((row, z) => [...row].forEach((cell, x) => {
      if (cell !== 'M') return;
      const frame = new THREE.Mesh(rim, this.switchRims);
      frame.rotation.x = -Math.PI / 2;
      frame.position.set(x, FLOOR_TOP + 0.035, z);
      this.group.add(frame);
    }));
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
    if (this.alternateAxis && this.switchRims && this.glass) {
      const vertical = mirrorAxis(state) === 'ud';
      this.alternateAxis.visible = vertical;
      this.glass.opacity = vertical ? 0.04 : 0.19;
      this.switchRims.color.setHex(vertical ? 0xffbf68 : 0x78ddff);
    }
    const ghost = getGhost(state, this.level);
    for (const gate of this.shutters) {
      const open = gate.beat === nextBeat(state);
      gate.raised = !open && !pointsEqual(getPlayer(state), gate.point) && !pointsEqual(ghost, gate.point);
      gate.edge.color.setHex(open ? 0x65ffce : 0xff7654);
      if (!animate) gate.panel.scale.y = gate.raised ? 1 : 0.015;
    }
  }

  update(dt: number, time: number): void {
    if (this.inlay) this.inlay.opacity = 0.94 + 0.06 * Math.sin(time * 1.7);
    this.seam.opacity = this.alternateAxis?.visible ? 0.1 : 0.68 + Math.sin(time * 1.9) * 0.13;
    for (const { panel, raised } of this.shutters) {
      panel.scale.y = THREE.MathUtils.damp(panel.scale.y, raised ? 1 : 0.015, 18, dt);
    }
  }
}
