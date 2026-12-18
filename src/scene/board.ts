import * as THREE from 'three';
import type { LevelDefinition } from '../levels/schema';
import { FLOOR_TOP, glowMaterial, seededRandom } from './helpers';
import type { LevelTheme } from './themes';

export interface Board {
  readonly group: THREE.Group;
}

/** Builds the floor, walls and inlays of one level from its map. */
export function buildBoard(level: LevelDefinition, theme: LevelTheme): Board {
  const group = new THREE.Group();
  const random = seededRandom(level.id);
  const { width, height } = level;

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

  return { group };
}
