import * as THREE from 'three';
import { fragileCountdown } from '../core/fragile';
import type { GameState, Point } from '../core/types';
import type { LevelDefinition } from '../levels/schema';
import { buildArchitecture } from './architecture';
import { Clockwork } from './clockwork';
import { FLOOR_TOP, glowMaterial, seededRandom } from './helpers';
import type { LevelTheme } from './themes';

const FALL_TIME = 0.8;
const WARNING_COLOR = new THREE.Color(0xff8a3d);

/** One fragile tile: the cracked slab, the dark hole under it and how far it has fallen. */
interface FragileSlab {
  readonly tile: Point;
  readonly group: THREE.Group;
  readonly material: THREE.MeshStandardMaterial;
  readonly crack: THREE.Mesh;
  readonly counter: THREE.Mesh;
  readonly hole: THREE.Group;
  remaining: number | null;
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
export function buildBoard(level: LevelDefinition, theme: LevelTheme, motion = true): Board {
  const group = buildArchitecture(level, theme);
  const clockwork = level.mechanics.rotatingBridges ? new Clockwork(level, motion) : null;
  if (clockwork) group.add(clockwork.group);
  const random = seededRandom(level.id);
  const slabs: FragileSlab[] = [];

  for (const tile of level.fragile) group.add(buildFragileSlab(tile, theme, random, slabs, level.delay));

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
      clockwork?.sync(state, level, animate);
      for (const slab of slabs) {
        const remaining = fragileCountdown(state, level, slab.tile);
        slab.remaining = remaining;
        slab.counter.visible = remaining !== null && remaining > 0;
        if (remaining !== null) {
          slab.counter.children.forEach((dot, i) => { dot.visible = i < remaining; });
        }
        // Grow the fracture along its local axes, staying inside the slab even at full size.
        const damage = remaining === null ? 0 : Math.min(1, (level.delay + 1 - remaining) / level.delay);
        slab.crack.scale.set(0.78 + 0.48 * damage, 0.76 + 0.24 * damage, 1);
        if (remaining === 0) {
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
    update(_state, _level, time, dt) {
      clockwork?.update(time, dt);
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
          slab.material.emissive.copy(WARNING_COLOR);
          slab.material.emissiveIntensity = slab.remaining === 1 ? 0.3 + 0.2 * Math.sin(time * 9) : 0;
        }
      }
    },
  };
}

/** A dark inset along the front lip keeps each light distinct under the player's halo. */
function buildCountdown(delay: number): THREE.Mesh {
  const overlay = { transparent: true, depthTest: false, depthWrite: false };
  const backing = new THREE.Shape();
  backing.absarc(-0.28, 0, 0.13, Math.PI / 2, Math.PI * 1.5, false);
  backing.absarc(0.28, 0, 0.13, -Math.PI / 2, Math.PI / 2, false);
  backing.closePath();
  const counter = new THREE.Mesh(new THREE.ShapeGeometry(backing),
    new THREE.MeshBasicMaterial({ ...overlay, color: 0x2a120d }));
  counter.name = 'fragile-countdown';
  counter.visible = false;
  counter.rotation.x = -Math.PI / 2;
  counter.position.set(0, FLOOR_TOP + 0.03, 0.32);
  counter.renderOrder = 11;
  const lens = new THREE.CircleGeometry(0.085, 16);
  const light = new THREE.MeshBasicMaterial({ ...overlay, color: 0xffec8b });
  for (let i = 0; i < delay; i++) {
    const dot = new THREE.Mesh(lens, light);
    dot.position.x = ((i + 0.5) / delay - 0.5) * 0.76;
    dot.renderOrder = 12;
    counter.add(dot);
  }
  return counter;
}

/** A loose-looking flagstone with cracks on top, and the dark hole that shows once it falls. */
function buildFragileSlab(
  tile: Point,
  theme: LevelTheme,
  random: () => number,
  slabs: FragileSlab[],
  delay: number,
): THREE.Group {
  const root = new THREE.Group();
  root.position.set(tile.x, 0, tile.y);
  // The rim and pit stay in place when the stone drops.
  const stone = new THREE.Group();
  root.add(stone);

  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(theme.fragile.color).lerp(new THREE.Color(0xf7b360), 0.55),
    roughness: 0.92,
    metalness: 0.02,
  });
  // Slightly smaller than the other tiles, so a dark outline marks it as loose.
  const flagstone = new THREE.Mesh(new THREE.BoxGeometry(0.9, FLOOR_TOP, 0.9), material);
  flagstone.position.y = FLOOR_TOP / 2;
  flagstone.castShadow = true;
  flagstone.receiveShadow = true;
  stone.add(flagstone);

  // A single connected fracture stays legible even on the smallest boards.
  const fissure = new THREE.Shape();
  fissure.moveTo(0.23, 0.45);
  fissure.lineTo(-0.16, 0.015);
  fissure.lineTo(0.04, -0.035);
  fissure.lineTo(-0.22, -0.45);
  fissure.lineTo(0.16, 0.02);
  fissure.lineTo(-0.01, 0.065);
  fissure.lineTo(0.07, 0.19);
  fissure.lineTo(0.35, 0.14);
  fissure.lineTo(0.1, 0.25);
  fissure.closePath();
  const crack = new THREE.Mesh(new THREE.ShapeGeometry(fissure),
    new THREE.MeshBasicMaterial({ color: theme.fragile.crack, side: THREE.DoubleSide }));
  crack.name = 'fragile-crack';
  crack.rotation.set(-Math.PI / 2, 0, Math.floor(random() * 4) * Math.PI / 2);
  crack.position.y = FLOOR_TOP + 0.004;
  const counter = buildCountdown(delay);
  stone.add(crack, counter);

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

  slabs.push({ tile, group: stone, material, crack, counter, hole, remaining: null, phase: 'intact', age: 0 });
  return root;
}
