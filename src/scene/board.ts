import * as THREE from 'three';
import { getNextGhost, isCollapsed, pointsEqual } from '../core/rules';
import type { GameState, Point } from '../core/types';
import type { LevelDefinition } from '../levels/schema';
import { FLOOR_TOP, glowMaterial, seededRandom } from './helpers';
import type { LevelTheme } from './themes';

const FALL_TIME = 0.8;
const WARNING_COLOR = new THREE.Color(0xff8a3d);

/** One fragile tile: the cracked slab, the dark hole under it and how far it has fallen. */
interface FragileSlab {
  readonly tile: Point;
  readonly group: THREE.Group;
  readonly material: THREE.MeshStandardMaterial;
  readonly hole: THREE.Group;
  phase: 'intact' | 'falling' | 'gone';
  age: number;
}

export interface Board {
  readonly group: THREE.Group;
  /** Makes every fragile tile match `state`: collapsed ones fall away, restored ones reappear. */
  sync(state: GameState, level: LevelDefinition, animate: boolean): void;
  update(state: GameState, level: LevelDefinition, time: number, dt: number): void;
}

/** Builds the floor, walls and inlays of one level from its map. */
export function buildBoard(level: LevelDefinition, theme: LevelTheme): Board {
  const group = new THREE.Group();
  const random = seededRandom(level.id);
  const { width, height } = level;
  const slabs: FragileSlab[] = [];

  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.6, 0.7, height + 0.6),
    new THREE.MeshStandardMaterial({ color: theme.slab, roughness: 0.95 }),
  );
  slab.position.set((width - 1) / 2, -0.35, (height - 1) / 2);
  group.add(slab);

  const tileGeometry = new THREE.BoxGeometry(0.94, FLOOR_TOP, 0.94);
  const wallGeometry = new THREE.BoxGeometry(0.98, 1, 0.98);
  const wallMaterial = new THREE.MeshStandardMaterial({
    color: theme.wall.color,
    roughness: 0.85,
    metalness: 0.05,
  });
  const floorBase = new THREE.Color(theme.floor.color);

  level.map.forEach((row, z) => {
    [...row].forEach((cell, x) => {
      if (cell === '#') {
        // Walls stay low enough that no tile is ever hidden from the camera.
        const border = x === 0 || x === width - 1 || z === 0 || z === height - 1;
        const [min, max] = border ? theme.wall.border : theme.wall.inner;
        const wallHeight = min + random() * (max - min);
        const wall = new THREE.Mesh(wallGeometry, wallMaterial);
        wall.scale.y = wallHeight;
        wall.position.set(x, wallHeight / 2, z);
        wall.castShadow = true;
        wall.receiveShadow = true;
        group.add(wall);
        return;
      }

      if (cell === '*') {
        group.add(buildFragileSlab({ x, y: z }, theme, random, slabs));
        return;
      }

      const shade =
        ((x + z) % 2 === 0 ? 1 : -1) * 0.012 + (random() - 0.5) * theme.floor.variance;
      const tile = new THREE.Mesh(
        tileGeometry,
        new THREE.MeshStandardMaterial({
          color: floorBase.clone().offsetHSL(0, 0, shade),
          roughness: 0.8,
          metalness: 0.05,
        }),
      );
      tile.position.set(x, FLOOR_TOP / 2, z);
      tile.receiveShadow = true;
      group.add(tile);
    });
  });

  for (const [fromTile, toTile] of theme.inlays) {
    const from = level.positions.markers[fromTile];
    const to = level.positions.markers[toTile];
    if (!from || !to) continue;

    const dx = to.x - from.x;
    const dz = to.y - from.y;
    const length = Math.hypot(dx, dz);
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(length, 0.012, 0.07),
      glowMaterial(theme.inlayColor, 0.5),
    );
    strip.position.set((from.x + to.x) / 2, FLOOR_TOP + 0.006, (from.y + to.y) / 2);
    strip.rotation.y = Math.atan2(-dz, dx);
    group.add(strip);
  }

  return {
    group,
    sync(state, level, animate) {
      for (const slab of slabs) {
        if (isCollapsed(state, level, slab.tile)) {
          if (slab.phase !== 'intact') continue;
          // The echo has arrived: the slab drops out of sight and leaves a hole.
          slab.age = 0;
          slab.hole.visible = true;
          if (animate) {
            slab.phase = 'falling';
            slab.material.transparent = true;
          } else {
            slab.phase = 'gone';
            slab.group.visible = false;
          }
        } else if (slab.phase !== 'intact') {
          // An undo or a rewind gave the floor back.
          slab.phase = 'intact';
          slab.group.visible = true;
          slab.group.position.y = 0;
          slab.group.rotation.set(0, 0, 0);
          slab.material.opacity = 1;
          slab.material.transparent = false;
          slab.hole.visible = false;
        }
      }
    },
    update(state, level, time, dt) {
      const nextEcho = getNextGhost(state, level);
      for (const slab of slabs) {
        if (slab.phase === 'falling') {
          slab.age += dt;
          const progress = Math.min(1, slab.age / FALL_TIME);
          slab.group.position.y = -3.2 * progress * progress;
          slab.group.rotation.set(0.9 * progress, 0, 0.5 * progress);
          slab.material.opacity = Math.max(0, 1 - progress * progress);
          if (progress >= 1) {
            slab.phase = 'gone';
            slab.group.visible = false;
          }
        } else if (slab.phase === 'intact') {
          // A slab the echo is about to step on glows, so the player can see it is about to go.
          const warned = nextEcho !== null && pointsEqual(nextEcho, slab.tile);
          slab.material.emissive.copy(WARNING_COLOR);
          slab.material.emissiveIntensity = warned ? 0.3 + 0.2 * Math.sin(time * 9) : 0;
        }
      }
    },
  };
}

/** A loose-looking flagstone with cracks on top, and the dark hole that shows once it falls. */
function buildFragileSlab(
  tile: Point,
  theme: LevelTheme,
  random: () => number,
  slabs: FragileSlab[],
): THREE.Group {
  const root = new THREE.Group();
  root.position.set(tile.x, 0, tile.y);

  const material = new THREE.MeshStandardMaterial({
    color: theme.fragile.color,
    roughness: 0.92,
    metalness: 0.02,
  });
  // Slightly smaller than the other tiles, so a dark outline marks it as loose.
  const flagstone = new THREE.Mesh(new THREE.BoxGeometry(0.9, FLOOR_TOP, 0.9), material);
  flagstone.position.y = FLOOR_TOP / 2;
  flagstone.castShadow = true;
  flagstone.receiveShadow = true;
  root.add(flagstone);

  const crackMaterial = new THREE.MeshBasicMaterial({ color: theme.fragile.crack });
  for (let index = 0; index < 4; index += 1) {
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.3 + random() * 0.4, 0.006, 0.024), crackMaterial);
    crack.position.set((random() - 0.5) * 0.36, FLOOR_TOP + 0.003, (random() - 0.5) * 0.36);
    crack.rotation.y = random() * Math.PI;
    root.add(crack);
  }

  const hole = new THREE.Group();
  const pit = new THREE.Mesh(
    new THREE.BoxGeometry(0.94, 0.3, 0.94),
    new THREE.MeshBasicMaterial({ color: theme.fragile.hole }),
  );
  // Its top sits just below the floor, so the sides of the neighbouring tiles read as the walls of a pit.
  pit.position.y = -0.14;
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.47, 4), glowMaterial(theme.inlayColor, 0.3));
  rim.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  rim.position.y = 0.016;
  hole.add(pit, rim);
  hole.visible = false;
  root.add(hole);

  slabs.push({ tile, group: root, material, hole, phase: 'intact', age: 0 });
  return root;
}
