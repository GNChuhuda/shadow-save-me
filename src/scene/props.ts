import * as THREE from 'three';
import { getGhost, getPlayer, isExitDoorOpen, isInstantGateReady, pointsEqual } from '../core/rules';
import type { GameState, Point } from '../core/types';
import type { LevelDefinition } from '../levels/schema';
import { FLOOR_TOP, glowMaterial, makeLabel } from './helpers';

// Colours follow the design document so every level reads the same way.
export const SWITCH_COLORS: Readonly<Record<string, number>> = {
  A: 0x64e0cc,
  B: 0xff9eaa,
  C: 0x7eb8ff,
  F: 0xffe08a,
};
export const GATE_COLORS: Readonly<Record<string, number>> = { G: 0xb48cff, H: 0x78aaf2, I: 0xff86c8 };
export const DOOR_COLOR = 0xffc46b;
export const EXIT_COLOR = 0x6fffd0;
export const ECHO_COLOR = 0xb7a1ff;
const BLOCKED_COLOR = new THREE.Color(0xff5a6e);
const WHITE = new THREE.Color(0xffffff);
const BARRIER_OPACITY = 0.3;
const FRAME_HEIGHT = 1.3;

const cssColor = (hex: number): string => `#${hex.toString(16).padStart(6, '0')}`;

interface Pad {
  readonly group: THREE.Group;
  readonly tile: Point;
  readonly playerSwitch: boolean;
  readonly ring: THREE.MeshBasicMaterial;
  readonly light: THREE.PointLight;
  readonly phase: number;
  sink: number;
}

interface Gate {
  readonly tile: Point;
  readonly base: THREE.Color;
  readonly barrier: THREE.MeshBasicMaterial;
  readonly light: THREE.PointLight;
  open: number;
  flash: number;
}

interface Door {
  readonly barrier: THREE.MeshBasicMaterial;
  readonly light: THREE.PointLight;
  flash: number;
}

interface Exit {
  readonly halo: THREE.Mesh;
  readonly beam: THREE.MeshBasicMaterial;
  readonly light: THREE.PointLight;
  celebrating: boolean;
}

interface Frame {
  readonly group: THREE.Group;
  readonly barrier: THREE.MeshBasicMaterial;
  readonly light: THREE.PointLight;
}

/** Every interactive piece of a level: switches, echo gates, the exit door and the exit itself. */
export class Props {
  readonly group = new THREE.Group();
  private readonly pads: Pad[] = [];
  private readonly gates = new Map<string, Gate>();
  private readonly door: Door | null;
  private readonly exit: Exit | null;

  constructor(level: LevelDefinition) {
    const walkable = (x: number, y: number): boolean => {
      const cell = level.map[y]?.[x];
      return cell !== undefined && cell !== '#';
    };
    // A larger board is seen from further away, so its letters grow to stay readable.
    const labelScale = Math.max(1, Math.max(level.width, level.height) / 11);
    const letter = (text: string, color: number): THREE.Sprite => {
      const label = makeLabel(text, cssColor(color));
      label.scale.multiplyScalar(labelScale);
      return label;
    };
    const doorConfig = level.mechanics.persistentDoor;

    const switchKinds = new Map<string, boolean>();
    for (const gate of level.mechanics.instantGates) switchKinds.set(gate.ghostSwitch, false);
    if (doorConfig) {
      switchKinds.set(doorConfig.ghostSwitch, false);
      switchKinds.set(doorConfig.playerSwitch, true);
    }
    for (const [tileName, playerSwitch] of switchKinds) {
      this.pads.push(
        this.buildPad(
          level.positions.markers[tileName],
          tileName,
          SWITCH_COLORS[tileName] ?? 0xffffff,
          playerSwitch,
          labelScale,
        ),
      );
    }

    for (const gate of level.mechanics.instantGates) {
      const tile = level.positions.markers[gate.tile];
      const color = GATE_COLORS[gate.tile] ?? 0xb48cff;
      const frame = this.buildFrame(color, walkable(tile.x - 1, tile.y) || walkable(tile.x + 1, tile.y));
      frame.group.position.set(tile.x, 0, tile.y);
      const label = letter(gate.tile, color);
      label.position.y = FLOOR_TOP + FRAME_HEIGHT + 0.5;
      frame.group.add(label);
      this.group.add(frame.group);
      this.gates.set(gate.tile, {
        tile,
        base: new THREE.Color(color),
        barrier: frame.barrier,
        light: frame.light,
        open: 0,
        flash: 0,
      });
    }

    if (doorConfig) {
      const tile = level.positions.markers[doorConfig.tile];
      const frame = this.buildFrame(DOOR_COLOR, walkable(tile.x - 1, tile.y) || walkable(tile.x + 1, tile.y));
      frame.group.position.set(tile.x, 0, tile.y);
      const label = letter(doorConfig.tile, DOOR_COLOR);
      label.position.y = FLOOR_TOP + FRAME_HEIGHT + 0.5;
      frame.group.add(label);
      this.group.add(frame.group);
      this.door = { barrier: frame.barrier, light: frame.light, flash: 0 };
    } else {
      this.door = null;
    }

    const exitTile = level.positions.exit;
    const exitGroup = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.045, 16, 48),
      new THREE.MeshStandardMaterial({
        color: 0xa6ffe4,
        emissive: 0x45e6ab,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = FLOOR_TOP + 0.04;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.012, 8, 48), glowMaterial(EXIT_COLOR, 0.5));
    halo.position.y = FLOOR_TOP + 0.3;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.3, 2.2, 32, 1, true),
      glowMaterial(EXIT_COLOR, 0.07),
    );
    beam.position.y = FLOOR_TOP + 1.1;
    const light = new THREE.PointLight(EXIT_COLOR, 2, 4);
    light.position.y = FLOOR_TOP + 0.8;
    const label = letter('✦', EXIT_COLOR);
    label.position.y = FLOOR_TOP + 2.1;
    exitGroup.add(ring, halo, beam, light, label);
    exitGroup.position.set(exitTile.x, 0, exitTile.y);
    this.group.add(exitGroup);
    this.exit = { halo, beam: beam.material as THREE.MeshBasicMaterial, light, celebrating: false };
  }

  private buildPad(tile: Point, tileName: string, color: number, playerSwitch: boolean, labelScale: number): Pad {
    const group = new THREE.Group();
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.38, 0.07, 40),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.22, roughness: 0.7 }),
    );
    pad.position.y = FLOOR_TOP + 0.035;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.47, 48), glowMaterial(color, 0.3));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = FLOOR_TOP + 0.012;
    const light = new THREE.PointLight(color, 0.5, 2);
    light.position.y = FLOOR_TOP + 0.5;
    const label = makeLabel(tileName, cssColor(color));
    label.scale.multiplyScalar(labelScale);
    label.position.y = FLOOR_TOP + 0.78;
    group.add(pad, ring, light, label);
    group.position.set(tile.x, 0, tile.y);
    this.group.add(group);
    return {
      group,
      tile,
      playerSwitch,
      ring: ring.material as THREE.MeshBasicMaterial,
      light,
      phase: tile.x * 1.7,
      sink: 0,
    };
  }

  /** Two pillars, a lintel and a film of light across the tile. `alongX` is the corridor's direction. */
  private buildFrame(color: number, alongX: boolean): Frame {
    const group = new THREE.Group();
    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0x3d3956,
      emissive: color,
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.7,
    });
    const pillarGeometry = new THREE.BoxGeometry(0.16, FRAME_HEIGHT, 0.16);
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeometry, frameMaterial);
      pillar.position.set(alongX ? 0 : 0.46 * side, FLOOR_TOP + FRAME_HEIGHT / 2, alongX ? 0.46 * side : 0);
      pillar.castShadow = true;
      group.add(pillar);
    }
    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(alongX ? 0.16 : 1.08, 0.12, alongX ? 1.08 : 0.16),
      frameMaterial,
    );
    lintel.position.y = FLOOR_TOP + FRAME_HEIGHT;
    group.add(lintel);

    const barrier = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.16), glowMaterial(color, BARRIER_OPACITY));
    if (alongX) barrier.rotation.y = Math.PI / 2;
    barrier.position.y = FLOOR_TOP + 0.58;
    const light = new THREE.PointLight(color, 2.2, 3);
    light.position.y = FLOOR_TOP + 0.9;
    group.add(barrier, light);
    return { group, barrier: barrier.material as THREE.MeshBasicMaterial, light };
  }

  /** The player just stepped through this gate: its film of light parts and closes again behind them. */
  passGate(tileName: string): void {
    const gate = this.gates.get(tileName);
    if (gate) gate.open = 1;
  }

  /** The gate refused a step: flash its film of light red. */
  blockGate(tileName: string): void {
    const gate = this.gates.get(tileName);
    if (gate) gate.flash = 1;
  }

  unlockDoor(): void {
    if (this.door) this.door.flash = 1;
  }

  celebrate(): void {
    if (this.exit) this.exit.celebrating = true;
  }

  resetCelebration(): void {
    if (this.exit) this.exit.celebrating = false;
  }

  update(state: GameState, level: LevelDefinition, assist: boolean, time: number, dt: number): void {
    const player = getPlayer(state);
    const ghost = getGhost(state, level);

    for (const pad of this.pads) {
      const actor = pad.playerSwitch ? player : ghost;
      const pressed = actor !== null && pointsEqual(actor, pad.tile);
      pad.sink = THREE.MathUtils.damp(pad.sink, pressed ? 1 : 0, 14, dt);
      pad.group.position.y = -0.035 * pad.sink;
      pad.ring.opacity = pressed ? 0.7 : 0.2 + 0.1 * Math.sin(time * 2.4 + pad.phase);
      pad.light.intensity = pressed ? 1.4 : 0.5;
    }

    for (const [tileName, gate] of this.gates) {
      gate.open = Math.max(0, gate.open - dt / 0.7);
      gate.flash = Math.max(0, gate.flash - dt / 0.35);
      // Only the assist display reveals that a gate lines up for the next step.
      const primed = assist && isInstantGateReady(state, level, tileName);
      gate.barrier.color
        .copy(gate.base)
        .lerp(WHITE, primed ? 0.6 : 0)
        .lerp(BLOCKED_COLOR, gate.flash);
      gate.barrier.opacity =
        (BARRIER_OPACITY + (primed ? 0.22 + 0.08 * Math.sin(time * 6) : 0)) * (1 - gate.open);
      gate.light.intensity = 2.2 + 4 * gate.open + (primed ? 2 : 0) + 3 * gate.flash;
    }

    if (this.door) {
      const open = isExitDoorOpen(state);
      this.door.flash = Math.max(0, this.door.flash - dt / 0.6);
      this.door.barrier.opacity = THREE.MathUtils.damp(this.door.barrier.opacity, open ? 0 : BARRIER_OPACITY, 6, dt);
      this.door.barrier.color.set(DOOR_COLOR).lerp(WHITE, this.door.flash);
      this.door.light.intensity = 2.2 + 8 * this.door.flash + (open ? 1.5 : 0);
    }

    if (this.exit) {
      this.exit.halo.rotation.set(Math.PI / 2 + 0.4 * Math.sin(time * 0.7), 0, time * 0.9);
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
      this.exit.beam.opacity = 0.07 + (this.exit.celebrating ? 0.16 + 0.1 * pulse : 0.02 * pulse);
      this.exit.light.intensity = 2 + (this.exit.celebrating ? 5 + 3 * pulse : 0);
    }
  }
}
