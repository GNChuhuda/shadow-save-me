import * as THREE from 'three';
import type { Point } from '../core/types';
import { FLOOR_TOP, glowMaterial } from './helpers';
import type { LevelTheme } from './themes';

interface Burst {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.MeshBasicMaterial;
  age: number;
}

interface Beam {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.MeshBasicMaterial;
  age: number;
}

interface Sparks {
  readonly points: THREE.Points;
  readonly material: THREE.PointsMaterial;
  readonly velocities: Float32Array;
  age: number;
}

const RING_LIFE = 0.6;
const BEAM_LIFE = 0.9;
const MIRROR_LIFE = 1.8;
const SPARK_LIFE = 1.4;
const SPARK_COUNT = 48;
const UP = new THREE.Vector3(0, 1, 0);

/** Ambient particles plus the short-lived rings, beams and sparks that answer the player's moves. */
export class Effects {
  readonly group = new THREE.Group();
  private ambient: THREE.Points | null = null;
  private ambientPhase = new Float32Array(0);
  private particleStyle: LevelTheme['particles'] | null = null;
  private bounds = { x0: 0, x1: 1, z0: 0, z1: 1 };
  private readonly rings: Burst[] = [];
  private readonly beams: Beam[] = [];
  private mirrorLink?: { group: THREE.Group; rim: THREE.MeshBasicMaterial; core: THREE.MeshBasicMaterial; age: number };
  private readonly sparks: Sparks[] = [];
  private readonly lowQuality: boolean;

  constructor(lowQuality: boolean) {
    this.lowQuality = lowQuality;
  }

  setAmbient(theme: LevelTheme, width: number, height: number): void {
    if (this.ambient) {
      this.group.remove(this.ambient);
      this.ambient.geometry.dispose();
      (this.ambient.material as THREE.Material).dispose();
    }
    const style = theme.particles;
    const count = Math.round(style.count * (this.lowQuality ? 0.5 : 1));
    const positions = new Float32Array(count * 3);
    this.ambientPhase = new Float32Array(count);
    this.bounds = { x0: -1, x1: width + 1, z0: -1, z1: height + 1 };
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = this.bounds.x0 + Math.random() * (this.bounds.x1 - this.bounds.x0);
      positions[i * 3 + 1] = 0.2 + Math.random() * 3.2;
      positions[i * 3 + 2] = this.bounds.z0 + Math.random() * (this.bounds.z1 - this.bounds.z0);
      this.ambientPhase[i] = Math.random() * 100;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.ambient = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: style.color,
        size: style.size,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.particleStyle = style;
    this.group.add(this.ambient);
  }

  /** A ring of light spreading over the floor. */
  ring(at: Point, color: number): void {
    const burst = this.freeBurst();
    burst.material.color.set(color);
    burst.mesh.position.set(at.x, FLOOR_TOP + 0.014, at.y);
    burst.age = 0;
    burst.mesh.visible = true;
  }

  /** Show a single recorded step and its reflection, above the wall separating the courts. */
  showReflection(from: Point, to: Point, color: number): void {
    if (!this.mirrorLink) {
      const group = new THREE.Group();
      const layer = { transparent: true, depthTest: false, depthWrite: false };
      const rim = new THREE.MeshBasicMaterial({ ...layer, color: 0x102343 });
      const core = new THREE.MeshBasicMaterial(layer);
      const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.22), rim);
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.115), core);
      backdrop.rotation.x = stripe.rotation.x = -Math.PI / 2;
      backdrop.renderOrder = 5;
      stripe.renderOrder = 6;
      group.add(backdrop, stripe);
      this.group.add(group);
      this.mirrorLink = { group, rim, core, age: 0 };
    }
    const link = this.mirrorLink;
    const dx = to.x - from.x;
    const dz = to.y - from.y;
    link.group.position.set((from.x + to.x) / 2, FLOOR_TOP + 0.02, (from.y + to.y) / 2);
    link.group.rotation.y = Math.atan2(-dz, dx);
    link.group.scale.x = Math.hypot(dx, dz) - 0.6;
    link.core.color.setHex(color);
    link.group.visible = true;
    link.age = 0;
    this.ring(from, color);
    this.ring(to, color);
  }

  clearReflection(): void {
    if (this.mirrorLink) this.mirrorLink.group.visible = false;
  }

  /** A line of light joining two tiles for a moment, e.g. a gate and the switch that opened it. */
  beam(from: Point, to: Point, color: number): void {
    const beam = this.freeBeam();
    const dx = to.x - from.x;
    const dz = to.y - from.y;
    const length = Math.hypot(dx, dz);
    beam.material.color.set(color);
    beam.mesh.position.set((from.x + to.x) / 2, FLOOR_TOP + 0.5, (from.y + to.y) / 2);
    beam.mesh.scale.set(1, length, 1);
    beam.mesh.quaternion.setFromUnitVectors(UP, new THREE.Vector3(dx / length, 0, dz / length));
    beam.age = 0;
    beam.mesh.visible = true;
  }

  /** Light rising from a tile. */
  spark(at: Point, color: number): void {
    const sparks = this.freeSparks();
    sparks.material.color.set(color);
    const positions = sparks.points.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < SPARK_COUNT; i += 1) {
      positions.setXYZ(i, at.x, FLOOR_TOP + 0.1, at.y);
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.3 + Math.random() * 0.8;
      sparks.velocities[i * 3] = Math.cos(angle) * speed * 0.5;
      sparks.velocities[i * 3 + 1] = 0.9 + Math.random() * 1.2;
      sparks.velocities[i * 3 + 2] = Math.sin(angle) * speed * 0.5;
    }
    positions.needsUpdate = true;
    sparks.age = 0;
    sparks.points.visible = true;
  }

  private freeBurst(): Burst {
    let burst = this.rings.find((candidate) => candidate.age >= RING_LIFE);
    if (!burst) {
      const material = glowMaterial(0xffffff, 0.8);
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 48), material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.group.add(mesh);
      burst = { mesh, material, age: RING_LIFE };
      this.rings.push(burst);
    }
    return burst;
  }

  private freeBeam(): Beam {
    let beam = this.beams.find((candidate) => candidate.age >= BEAM_LIFE);
    if (!beam) {
      const material = glowMaterial(0xffffff, 0.7);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8, 1, true), material);
      mesh.visible = false;
      this.group.add(mesh);
      beam = { mesh, material, age: BEAM_LIFE };
      this.beams.push(beam);
    }
    return beam;
  }

  private freeSparks(): Sparks {
    let sparks = this.sparks.find((candidate) => candidate.age >= SPARK_LIFE);
    if (!sparks) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARK_COUNT * 3), 3));
      const points = new THREE.Points(
        geometry,
        new THREE.PointsMaterial({
          size: 0.07,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      points.visible = false;
      this.group.add(points);
      sparks = { points, material: points.material as THREE.PointsMaterial, velocities: new Float32Array(SPARK_COUNT * 3), age: SPARK_LIFE };
      this.sparks.push(sparks);
    }
    return sparks;
  }

  update(dt: number, time: number): void {
    const link = this.mirrorLink;
    if (link?.group.visible) {
      link.age += dt;
      const strength = 1 - THREE.MathUtils.smoothstep(link.age, 0.9, MIRROR_LIFE);
      link.core.opacity = 0.55 * strength;
      link.rim.opacity = 0.32 * strength;
      link.group.visible = strength > 0;
    }
    const style = this.particleStyle;
    if (this.ambient && style) {
      const positions = this.ambient.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < this.ambientPhase.length; i += 1) {
        const phase = this.ambientPhase[i];
        if (style.kind === 'motes') {
          let y = positions.getY(i) + style.speed * dt;
          if (y > 3.6) y = 0.2;
          positions.setY(i, y);
          positions.setX(i, positions.getX(i) + Math.sin(time * 0.6 + phase) * dt * 0.04);
        } else {
          let y = positions.getY(i) - style.speed * dt;
          if (y < 0.1) y = 3.4;
          positions.setY(i, y);
          positions.setX(i, positions.getX(i) + Math.sin(time * 0.9 + phase) * dt * 0.18);
        }
      }
      positions.needsUpdate = true;
    }

    for (const burst of this.rings) {
      if (burst.age >= RING_LIFE) continue;
      burst.age += dt;
      const progress = Math.min(1, burst.age / RING_LIFE);
      burst.mesh.scale.setScalar(1 + 2.2 * progress);
      burst.material.opacity = (1 - progress) * 0.8;
      burst.mesh.visible = progress < 1;
    }

    for (const beam of this.beams) {
      if (beam.age >= BEAM_LIFE) continue;
      beam.age += dt;
      const progress = Math.min(1, beam.age / BEAM_LIFE);
      beam.material.opacity = (1 - progress) * 0.7 * Math.min(1, progress * 8);
      beam.mesh.visible = progress < 1;
    }

    for (const sparks of this.sparks) {
      if (sparks.age >= SPARK_LIFE) continue;
      sparks.age += dt;
      const progress = Math.min(1, sparks.age / SPARK_LIFE);
      const positions = sparks.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < SPARK_COUNT; i += 1) {
        sparks.velocities[i * 3 + 1] -= 0.5 * dt;
        positions.setXYZ(
          i,
          positions.getX(i) + sparks.velocities[i * 3] * dt,
          positions.getY(i) + sparks.velocities[i * 3 + 1] * dt,
          positions.getZ(i) + sparks.velocities[i * 3 + 2] * dt,
        );
      }
      positions.needsUpdate = true;
      sparks.material.opacity = 1 - progress;
      sparks.points.visible = progress < 1;
    }
  }
}
