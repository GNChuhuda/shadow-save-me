import * as THREE from 'three';
import { getFarGhost, getGhost, getNextGhost, getPlayer, getTurn, mirrorAxis, pointsEqual, recordedEcho } from '../core/rules';
import type { Direction, GameState, MirrorAxis } from '../core/types';
import type { LevelDefinition } from '../levels/schema';
import { usesPreviewRing } from '../ui/echoTrail';
import { createExplorer, createGhost } from './characters';
import type { Character } from './characters';
import { FLOOR_TOP, glowMaterial } from './helpers';
import { Glide3, shortestAngle } from './tween';

const NUDGES: Readonly<Record<Direction, readonly [number, number]>> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

const HALO_GEOMETRY = new THREE.RingGeometry(0.36, 0.42, 48);
const TRAIL_GEOMETRY = new THREE.PlaneGeometry(0.3, 0.3);
const GHOST_OPACITY = 0.6;
export const NEAR_COLOR = 0x9338ff;
export const FAR_COLOR = 0x087bff;
export const MIRROR_COLORS: Record<MirrorAxis, number> = { lr: 0x78ddff, ud: 0xffbf68 };

interface Figure {
  readonly character: Character;
  readonly group: THREE.Group;
  readonly halo: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  readonly pos: Glide3;
  yaw: number;
  yawTarget: number;
}

function createFigure(
  character: Character,
  haloColor: number,
  haloOpacity: number,
  moveTime: number,
  scale: number,
): Figure {
  character.group.scale.setScalar(scale);
  const halo = new THREE.Mesh(HALO_GEOMETRY, glowMaterial(haloColor, haloOpacity));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = FLOOR_TOP + 0.015;
  return { character, group: character.group, halo, pos: new Glide3(moveTime), yaw: 0, yawTarget: 0 };
}

/** The player and the delayed echoes. In dual levels the projected tracks replace afterimages. */
export class Actors {
  readonly group = new THREE.Group();
  private readonly player: Figure;
  private readonly ghost: Figure;
  private readonly far?: Figure;
  private readonly figures: Figure[];
  private readonly echoes: Figure[];
  private readonly trail: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private readonly preview: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private readonly bump = new THREE.Vector3();
  private bumpTime = 1;
  private ghostFade = 1;
  private lastEchoAxis?: MirrorAxis;
  private lastTurn = -1;
  private step = 0;

  constructor(moveTime: number, dual = false) {
    this.player = createFigure(createExplorer(), 0xffc46b, 0.7, moveTime, 1);
    this.ghost = dual
      ? createFigure(createGhost(0.8, true, NEAR_COLOR), NEAR_COLOR, 0.8, moveTime, 0.76)
      : createFigure(createGhost(GHOST_OPACITY, true), 0xb7a1ff, 0.35, moveTime, 0.84);
    this.player.group.name = 'player';
    this.ghost.group.name = 'near-echo';
    this.echoes = dual ? [] : [0.16, 0.06].map((opacity) =>
      createFigure(createGhost(opacity, false), 0xb7a1ff, 0, moveTime, 0.7),
    );
    const playerLight = new THREE.PointLight(0xffb050, 2.2, 2.6);
    playerLight.position.y = 0.9;
    this.player.group.add(playerLight);
    const ghostLight = new THREE.PointLight(dual ? NEAR_COLOR : 0xa582ff, 1.4, 2);
    ghostLight.position.y = 0.8;
    this.ghost.group.add(ghostLight);

    this.figures = [this.player, this.ghost, ...this.echoes];
    if (dual) {
      this.far = createFigure(createGhost(0.8, true, FAR_COLOR), FAR_COLOR, 0.8, moveTime, 0.76);
      this.far.group.name = 'far-echo';
      const farLight = new THREE.PointLight(FAR_COLOR, 1.4, 2);
      farLight.position.y = 0.8;
      this.far.group.add(farLight);
      this.figures.push(this.far);
    }
    for (const figure of this.figures) {
      this.group.add(figure.group, figure.halo);
    }

    this.preview = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.34, 8, 1, 0, Math.PI * 1.6),
      glowMaterial(0xd6c9ff, 0.85),
    );
    this.preview.rotation.x = -Math.PI / 2;
    this.preview.position.y = FLOOR_TOP + 0.012;
    this.preview.visible = false;
    this.group.add(this.preview);
  }

  private trailMesh(index: number): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
    while (this.trail.length <= index) {
      const mesh = new THREE.Mesh(TRAIL_GEOMETRY, glowMaterial(0xffc46b, 0));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = FLOOR_TOP + 0.01;
      mesh.visible = false;
      this.group.add(mesh);
      this.trail.push(mesh);
    }
    return this.trail[index];
  }

  /** Moves every actor to where `state` says it should be. With `animate`, they walk there. */
  sync(state: GameState, level: LevelDefinition, animate: boolean, showTrail = false): void {
    const turn = getTurn(state);
    const player = getPlayer(state);
    const ghost = getGhost(state, level);
    const far = getFarGhost(state, level);
    const next = getNextGhost(state, level);
    const echoIndex = turn - level.delay;
    const axis = mirrorAxis(state, echoIndex);
    // Non-adjacent rewinds and mirror changes have no walkable path between frames.
    const walk = animate && Math.abs(turn - this.lastTurn) <= 1;
    this.lastTurn = turn;
    // On a square grid only the echo an even number of moves behind can share the player's tile.
    const nearAside = pointsEqual(player, ghost) ? 0.22 : 0;
    const farAside = pointsEqual(player, far) ? 0.245 : 0;
    const aside = nearAside + farAside;

    if (walk) {
      this.step += 1;
      this.player.pos.set(player.x + aside, 0, player.y - aside);
    } else {
      this.player.pos.snap(player.x + aside, 0, player.y - aside);
    }

    if (ghost) {
      const jumped = this.lastEchoAxis !== axis;
      if (walk && !jumped) this.ghost.pos.set(ghost.x - nearAside, 0, ghost.y + nearAside);
      else this.ghost.pos.snap(ghost.x - nearAside, 0, ghost.y + nearAside);
      if (jumped) this.ghostFade = walk ? 0 : 1;
    }
    this.lastEchoAxis = ghost ? axis : undefined;
    this.ghost.group.visible = ghost !== null;
    this.ghost.halo.visible = ghost !== null;
    if (this.far) {
      if (far) {
        if (walk && this.far.group.visible) this.far.pos.set(far.x - farAside, 0, far.y + farAside);
        else this.far.pos.snap(far.x - farAside, 0, far.y + farAside);
      }
      this.far.group.visible = this.far.halo.visible = far !== null;
      return;
    }

    this.echoes.forEach((echo, index) => {
      const at = recordedEcho(state, level, echoIndex - 1 - index);
      echo.group.visible = Boolean(at);
      if (at) echo.pos.snap(at.x, 0, at.y);
    });

    for (let i = 0; i < turn; i += 1) {
      const mesh = this.trailMesh(i);
      mesh.visible = true;
      mesh.position.set(state.path[i].x, FLOOR_TOP + 0.01, state.path[i].y);
      mesh.material.opacity = 0.07 + 0.4 * 0.72 ** (turn - 1 - i);
      if (level.mechanics.switchableMirror) {
        mesh.material.color.setHex(MIRROR_COLORS[mirrorAxis(state, i)]);
      }
    }
    for (let i = turn; i < this.trail.length; i += 1) this.trail[i].visible = false;

    this.preview.visible = next !== null && usesPreviewRing(level, showTrail);
    if (next) this.preview.position.set(next.x, FLOOR_TOP + 0.012, next.y);
    if (level.mechanics.switchableMirror) {
      this.ghost.halo.material.color.setHex(MIRROR_COLORS[axis]);
      this.preview.material.color.setHex(MIRROR_COLORS[mirrorAxis(state, echoIndex + 1)]);
    }
  }

  /** A refused step: the player leans into the obstacle and springs back. */
  nudge(direction: Direction): void {
    const [x, y] = NUDGES[direction];
    this.bump.set(x * 0.2, 0, y * 0.2);
    this.bumpTime = 0;
  }

  update(dt: number, time: number): void {
    this.bumpTime = Math.min(1, this.bumpTime + dt / 0.24);
    const bumpScale = Math.sin(Math.PI * this.bumpTime);
    this.ghostFade = Math.min(1, this.ghostFade + dt / 0.45);
    const flicker = 0.94 + 0.06 * Math.sin(time * 23) * Math.sin(time * 7.3);

    for (const figure of this.figures) {
      figure.pos.update(dt);
      const heading = figure.pos.heading();
      if (heading !== null) figure.yawTarget = heading;
      figure.yaw += shortestAngle(figure.yawTarget - figure.yaw) * Math.min(1, dt * 16);
      figure.group.position.set(figure.pos.x.value, 0, figure.pos.z.value);
      figure.group.rotation.y = figure.yaw;
      figure.halo.position.set(figure.pos.x.value, FLOOR_TOP + 0.015, figure.pos.z.value);
      figure.character.update(time, figure.pos.moving, figure.pos.progress, this.step);
    }

    this.player.group.position.addScaledVector(this.bump, bumpScale);
    this.player.halo.position.addScaledVector(this.bump, bumpScale);
    this.ghost.character.setOpacity(this.ghostFade * flicker);
    this.far?.character.setOpacity(flicker);
    this.preview.rotation.z = time * 0.8;
  }
}
