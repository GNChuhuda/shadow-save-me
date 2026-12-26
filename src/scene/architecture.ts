import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { LevelDefinition } from '../levels/schema';
import { FLOOR_TOP, seededRandom } from './helpers';
import type { LevelTheme } from './themes';

/** Group repeated stonework by finish. Even a large maze uses one draw per batch. */
class Batch {
  private readonly pieces: { matrix: THREE.Matrix4; color: THREE.Color }[] = [];

  add(x: number, y: number, z: number, width: number, height: number, depth: number, color: THREE.Color): void {
    const matrix = new THREE.Matrix4().makeScale(width, height, depth).setPosition(x, y, z);
    this.pieces.push({ matrix, color });
  }

  mount(
    group: THREE.Group,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    castShadow = false,
  ): void {
    const mesh = new THREE.InstancedMesh(geometry, material, this.pieces.length);
    this.pieces.forEach(({ matrix, color }, index) => {
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, color);
    });
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    // The level disposer visits geometries. Each batch owns its geometry and instance buffers.
    geometry.addEventListener('dispose', () => mesh.dispose());
    group.add(mesh);
  }
}

const SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;

/** Pale paving and dark masonry sit on a stepped, metal-bound floating plinth. */
export function buildArchitecture(level: LevelDefinition, theme: LevelTheme): THREE.Group {
  const { width, height, map } = level;
  const group = new THREE.Group();
  const random = seededRandom(level.id + '-stone');
  const paving = new Batch();
  const masonry = new Batch();
  const plinth = new Batch();
  const trim = new Batch();
  const light = new Batch();
  const crystals = new Batch();

  const slab = new THREE.Color(theme.slab);
  const wall = new THREE.Color(theme.wall.color).lerp(slab, 0.48);
  const floor = new THREE.Color(theme.floor.color).lerp(new THREE.Color(theme.hemi.sky), 0.36);
  const accent = new THREE.Color(theme.inlayColor);
  const edge = wall.clone().lerp(accent, 0.18);
  const brass = new THREE.Color(0xc9a671).lerp(accent, 0.28);
  const rail = accent.clone().multiplyScalar(0.46);
  const floating = level.mechanics.rotatingBridges;

  const cx = (width - 1) / 2;
  const cz = (height - 1) / 2;
  if (!floating) {
    plinth.add(cx, -0.13, cz, width + 0.53, 0.26, height + 0.53, wall);
    plinth.add(cx, -0.43, cz, width + 0.25, 0.34, height + 0.25, slab);
    light.add(cx, -0.41, cz, width + 0.28, 0.05, height + 0.28, rail);
    plinth.add(cx, -0.66, cz, width + 0.08, 0.18, height + 0.08, wall);
    plinth.add(cx, -0.81, cz, width - 0.45, 0.16, height - 0.45, slab);
  }

  // Set the corner lights out on the frame, away from the four playable directions.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x = cx + sx * (cx + 0.09);
      const z = cz + sz * (cz + 0.09);
      plinth.add(x, 0.12, z, 0.81, 1.2, 0.81, wall);
      trim.add(x, 0.69, z, 0.85, 0.08, 0.85, brass);
      plinth.add(x, 0.76, z, 0.57, 0.1, 0.57, slab);
      trim.add(x, 0.83, z, 0.41, 0.07, 0.41, brass);
      crystals.add(x, 1.03, z, 0.21, 0.34, 0.21, accent);
      trim.add(x + sx * 0.52, 0.045, z - sz * 0.65, 0.19, 0.1, 1.48, brass);
      trim.add(x - sx * 0.65, 0.045, z + sz * 0.52, 1.48, 0.1, 0.19, brass);
    }
  }
  for (const side of [-1, 1]) {
    const x = cx + side * (cx + 0.61);
    const z = cz + side * (cz + 0.61);
    trim.add(x, 0.01, cz, 0.07, 0.05, height + 0.26, brass);
    trim.add(cx, 0.01, z, width + 0.26, 0.05, 0.07, brass);
  }

  map.forEach((row, z) => {
    [...row].forEach((cell, x) => {
      if (cell === '*' || cell === '+') return; // Moving platforms have their own geometry.
      if (cell !== '#') {
        const shade = ((x + z) % 2 ? -1 : 1) * 0.025 + (random() - 0.5) * theme.floor.variance;
        paving.add(x, FLOOR_TOP / 2, z, 1, 1, 1, floor.clone().offsetHSL(0, 0, shade));
        if (floating) {
          const depth = 0.35 + random() * 0.75;
          plinth.add(x, -depth / 2, z, 0.97, depth, 0.97, wall);
          light.add(x, -0.21, z, 0.98, 0.055, 0.98, rail);
          trim.add(x, -0.04, z, 0.99, 0.075, 0.99, brass);
        }
        return;
      }

      const border = x === 0 || x === width - 1 || z === 0 || z === height - 1;
      if (floating && !border) return; // Look down between islands into the machinery below.
      const [low, high] = border ? theme.wall.border : theme.wall.inner;
      const top = Math.min(border ? 0.62 : 0.46, Math.max(0.34, (low + high) / 2) + random() * 0.045);
      const color = wall.clone().multiplyScalar(0.92 + 0.15 * random());
      masonry.add(x, top / 2, z, 0.994, top, 0.994, color);

      // Trace only the faces that border a path. The outline follows bends and junctions.
      for (const [dx, dz] of SIDES) {
        const adjacent = map[z + dz]?.[x + dx];
        if (!adjacent || adjacent === '#') continue;
        trim.add(
          x + dx * 0.435, top + 0.004, z + dz * 0.435,
          dx ? 0.054 : 0.99, 0.026, dz ? 0.054 : 0.99, edge,
        );
      }
    });
  });

  paving.mount(group, new RoundedBoxGeometry(0.962, FLOOR_TOP, 0.962, 1, 0.035),
    new THREE.MeshStandardMaterial({ roughness: 0.73, emissive: floor, emissiveIntensity: 0.08 }));
  masonry.mount(group, new RoundedBoxGeometry(1, 1, 1, 1, 0.042),
    new THREE.MeshStandardMaterial({ roughness: 0.87 }), true);
  plinth.mount(group, new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ roughness: 0.68 }));
  trim.mount(group, new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ metalness: 0.28, roughness: 0.44 }));
  light.mount(group, new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  crystals.mount(group, new THREE.OctahedronGeometry(1),
    new THREE.MeshStandardMaterial({ flatShading: true, emissive: accent, emissiveIntensity: 0.87 }));
  return group;
}
