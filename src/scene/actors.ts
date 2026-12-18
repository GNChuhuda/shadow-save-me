import * as THREE from 'three';
import { getGhost, getNextGhost, getPlayer, getTurn, pointsEqual } from '../core/rules';
import type { Direction, GameState } from '../core/types';
import type { LevelDefinition } from '../levels/schema';
import { FLOOR_TOP, glowMaterial } from './helpers';
import { Glide3, shortestAngle } from './tween';

const NUDGES: Readonly<Record<Direction, readonly [number, number]>> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

const EYE_GEOMETRY = new THREE.SphereGeometry(0.027, 10, 8);
const EYE_MATERIAL = new THREE.MeshBasicMaterial({ color: 0x1a1208 });
const HALO_GEOMETRY = new THREE.RingGeometry(0.3, 0.36, 48);
const TRAIL_GEOMETRY = new THREE.PlaneGeometry(0.3, 0.3);

interface FigureStyle {
  readonly color: number;
  readonly emissive: number;
  readonly emissiveIntensity: number;
  readonly opacity: number;
  readonly halo: number;
  readonly haloOpacity: number;
  readonly eyes: boolean;
}

interface Figure {
  readonly group: THREE.Group;
  /** The part that bobs and turns; the group itself only moves across the board. */
  readonly body: THREE.Group;
  readonly mat: THREE.MeshStandardMaterial;
  readonly halo: THREE.Mesh;
  readonly pos: Glide3;
  readonly phase: number;
  yaw: number;
  yawTarget: number;
}

const PLAYER_STYLE: FigureStyle = {
  color: 0xffb340,
  emissive: 0xff7a00,
  emissiveIntensity: 0.35,
  opacity: 1,
  halo: 0xffc46b,
  haloOpacity: 0.7,
  eyes: true,
};
const GHOST_STYLE: FigureStyle = {
  color: 0xcdbcff,
  emissive: 0x9a6bff,
  emissiveIntensity: 0.9,
  opacity: 0.55,
  halo: 0xb7a1ff,
  haloOpacity: 0.35,
  eyes: true,
};

function createFigure(style: FigureStyle, moveTime: number, phase: number): Figure {
  const solid = style.opacity >= 1;
  const mat = new THREE.MeshStandardMaterial({
    color: style.color,
    emissive: style.emissive,
    emissiveIntensity: style.emissiveIntensity,
    roughness: 0.45,
    transparent: !solid,
    opacity: style.opacity,
    depthWrite: solid,
  });
  const body = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.24, 6, 16), mat);
  torso.position.y = 0.46;
  torso.castShadow = solid;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), mat);
  head.position.y = 0.86;
  head.castShadow = solid;
  body.add(torso, head);
  if (style.eyes) {
    for (const x of [-0.055, 0.055]) {
      const eye = new THREE.Mesh(EYE_GEOMETRY, EYE_MATERIAL);
      eye.position.set(x, 0.885, 0.14);
      body.add(eye);
    }
  }
  const group = new THREE.Group();
  group.add(body);
  group.scale.setScalar(1.12);

  const halo = new THREE.Mesh(HALO_GEOMETRY, glowMaterial(style.halo, style.haloOpacity));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = FLOOR_TOP + 0.015;

  return { group, body, mat, halo, pos: new Glide3(moveTime), phase, yaw: 0, yawTarget: 0 };
}

/** The player, the echo three steps behind, its afterimages, the footprints and the next-step marker. */
export class Actors {
  readonly group = new THREE.Group();
  private readonly player: Figure;
  private readonly ghost: Figure;
  private readonly echoes: Figure[];
  private readonly trail: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private readonly preview: THREE.Mesh;
  private readonly bump = new THREE.Vector3();
  private bumpTime = 1;
  private ghostFade = 1;
  private wasGhostVisible = false;

  constructor(moveTime: number) {
    this.player = createFigure(PLAYER_STYLE, moveTime, 0);
    this.ghost = createFigure(GHOST_STYLE, moveTime, 1.9);
    this.echoes = [0.2, 0.08].map((opacity, index) =>
      createFigure({ ...GHOST_STYLE, opacity, haloOpacity: 0, eyes: false }, moveTime, 3 + index),
    );
    const playerLight = new THREE.PointLight(0xffb050, 2.2, 2.6);
    playerLight.position.y = 0.9;
    this.player.group.add(playerLight);
    const ghostLight = new THREE.PointLight(0xa582ff, 1.4, 2);
    ghostLight.position.y = 0.8;
    this.ghost.group.add(ghostLight);

    for (const figure of [this.player, this.ghost, ...this.echoes]) {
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
  sync(state: GameState, level: LevelDefinition, animate: boolean): void {
    const turn = getTurn(state);
    const player = getPlayer(state);
    const ghost = getGhost(state, level);
    const next = getNextGhost(state, level);
    const together = ghost !== null && pointsEqual(player, ghost);
    // When both stand on one tile they step aside so each stays visible.
    const aside = together ? 0.22 : 0;

    if (animate) {
      this.player.pos.set(player.x + aside, 0, player.y - aside);
    } else {
      this.player.pos.snap(player.x + aside, 0, player.y - aside);
    }

    if (ghost) {
      if (animate) this.ghost.pos.set(ghost.x - aside, 0, ghost.y + aside);
      else this.ghost.pos.snap(ghost.x - aside, 0, ghost.y + aside);
      if (!this.wasGhostVisible) this.ghostFade = 0;
    }
    this.wasGhostVisible = ghost !== null;
    this.ghost.group.visible = ghost !== null;
    this.ghost.halo.visible = ghost !== null;

    this.echoes.forEach((echo, index) => {
      const at = state.path[turn - 4 - index];
      echo.group.visible = Boolean(at);
      if (at) echo.pos.snap(at.x, 0, at.y);
    });

    for (let i = 0; i < turn; i += 1) {
      const mesh = this.trailMesh(i);
      mesh.visible = true;
      mesh.position.set(state.path[i].x, FLOOR_TOP + 0.01, state.path[i].y);
      mesh.material.opacity = 0.07 + 0.4 * 0.72 ** (turn - 1 - i);
    }
    for (let i = turn; i < this.trail.length; i += 1) this.trail[i].visible = false;

    this.preview.visible = next !== null;
    if (next) this.preview.position.set(next.x, FLOOR_TOP + 0.012, next.y);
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
    const flicker = 0.92 + 0.08 * Math.sin(time * 23) * Math.sin(time * 7.3);

    for (const figure of [this.player, this.ghost, ...this.echoes]) {
      figure.pos.update(dt);
      const heading = figure.pos.heading();
      if (heading !== null) figure.yawTarget = heading;
      figure.yaw += shortestAngle(figure.yawTarget - figure.yaw) * Math.min(1, dt * 16);

      const hop = figure.pos.moving ? Math.sin(figure.pos.progress * Math.PI) * 0.08 : 0;
      figure.body.position.y = hop + Math.sin(time * 2.6 + figure.phase) * 0.012;
      figure.group.position.set(figure.pos.x.value, 0, figure.pos.z.value);
      figure.group.rotation.y = figure.yaw;
      figure.halo.position.set(figure.pos.x.value, FLOOR_TOP + 0.015, figure.pos.z.value);
    }

    this.player.group.position.addScaledVector(this.bump, bumpScale);
    this.player.halo.position.addScaledVector(this.bump, bumpScale);
    this.ghost.mat.opacity = GHOST_STYLE.opacity * this.ghostFade * flicker;
    this.preview.rotation.z = time * 0.8;
  }
}
