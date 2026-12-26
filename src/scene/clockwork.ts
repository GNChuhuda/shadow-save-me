import * as THREE from 'three';
import { bridgeAxis, getFarGhost, getGhost, getTurn, pointsEqual, turnsUntilRotation } from '../core/rules';
import type { GameState, Point } from '../core/types';
import type { LevelDefinition } from '../levels/schema';
import { FLOOR_TOP, glowMaterial } from './helpers';
import { Glide } from './tween';

const QUARTER = Math.PI / 2;
const TAU = Math.PI * 2;

/** A toothed wheel with a central bore and a circle of openings between the spokes. */
function cog(radius: number, teeth: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    for (const [phase, scale] of [[0, 0.86], [0.1, 1], [0.51, 1], [0.61, 0.86]]) {
      const angle = (i + phase) * TAU / teeth;
      const x = radius * scale * Math.cos(angle);
      const y = radius * scale * Math.sin(angle);
      if (i === 0 && phase === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
  }
  shape.closePath();
  const bore = new THREE.Path();
  bore.absarc(0, 0, radius * 0.18, 0, TAU, true);
  shape.holes.push(bore);
  for (let i = 0; i < 6; i++) {
    const from = i * TAU / 6;
    const to = from + TAU / 8;
    const slot = new THREE.Path();
    slot.absarc(0, 0, radius * 0.7, to, from, true);
    slot.absarc(0, 0, radius * 0.32, from, to, false);
    slot.closePath();
    shape.holes.push(slot);
  }
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 5 }).rotateX(-QUARTER);
}

/** Both rails and the chevrons pointing at the two entrances turn with the deck. */
function deckMarkings(): THREE.ShapeGeometry {
  const marks: THREE.Shape[] = [];
  for (const side of [-1, 1]) {
    const rail = new THREE.Shape();
    rail.moveTo(0.18 * side, -0.47);
    rail.lineTo(0.26 * side, -0.47);
    rail.lineTo(0.26 * side, 0.47);
    rail.lineTo(0.18 * side, 0.47);
    marks.push(rail);
    const arrow = new THREE.Shape();
    arrow.moveTo(0, 0.45 * side);
    arrow.lineTo(0.14, 0.26 * side);
    arrow.lineTo(0, 0.31 * side);
    arrow.lineTo(-0.14, 0.26 * side);
    marks.push(arrow);
  }
  return new THREE.ShapeGeometry(marks).rotateX(-QUARTER);
}

/** All bridges turn together. Only a change of the logical axis can start the animation. */
export class Clockwork {
  readonly group = new THREE.Group();
  private readonly decks: THREE.Group[] = [];
  private readonly wheels: THREE.Mesh[] = [];
  private readonly previews: THREE.Mesh[] = [];
  private readonly pivots: { point: Point; ring: THREE.Mesh; cap: THREE.Mesh }[] = [];
  private readonly machinery: THREE.Mesh[] = [];
  private readonly rails = glowMaterial(0x54ffdc, 1);
  private readonly forecast = new THREE.MeshBasicMaterial({
    color: 0xffc35c, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide,
  });
  private readonly pulse = glowMaterial(0xffce71, 0.85);
  private readonly signal = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 0.11).rotateX(-QUARTER), glowMaterial(0xffcd75, 0.9),
  );
  private readonly origin = new THREE.Vector3();
  private readonly span = new THREE.Vector3();
  private readonly rotation = new Glide(0, 0.29);
  private target = 0;
  private lastTurn = -1;
  private lastAxis: ReturnType<typeof bridgeAxis> = 'vertical';
  private imminent = false;

  constructor(level: LevelDefinition, private readonly motion: boolean) {
    const brass = new THREE.MeshStandardMaterial({
      color: 0xd69139, emissive: 0xd07919, emissiveIntensity: 0.25, metalness: 0.34, roughness: 0.42,
    });
    const iron = new THREE.MeshStandardMaterial({ color: 0x123346, roughness: 0.5 });
    const bronze = new THREE.MeshStandardMaterial({ color: 0x935a2b, metalness: 0.54, roughness: 0.55 });
    const wheel = cog(0.48, 14, 0.085);
    const plate = new THREE.BoxGeometry(0.54, 0.09, 0.98);
    const axle = new THREE.CylinderGeometry(0.105, 0.12, 0.028, 16);
    const paint = deckMarkings();
    const cap = new THREE.CylinderGeometry(0.295, 0.318, 0.06, 24);
    const ring = new THREE.RingGeometry(0.3, 0.365, 32).rotateX(-QUARTER);
    this.signal.visible = false;
    this.group.add(this.signal);
    level.map.forEach((row, y) => [...row].forEach((cell, x) => {
      if (cell !== '+' && cell !== 'P') return;
      const base = new THREE.Mesh(wheel, cell === 'P' ? brass : bronze);
      base.position.set(x, cell === 'P' ? FLOOR_TOP : 0, y);
      this.group.add(base);
      this.wheels.push(base);
      if (cell === 'P') {
        const top = new THREE.Mesh(cap, iron);
        top.position.set(x, FLOOR_TOP + 0.09, y);
        const halo = new THREE.Mesh(ring, this.pulse);
        halo.position.set(x, FLOOR_TOP + 0.11, y);
        this.pivots.push({ point: { x, y }, ring: halo, cap: top });
        this.group.add(top, halo);
        return;
      }
      const deck = new THREE.Group();
      deck.name = 'bridge-deck';
      deck.position.set(x, FLOOR_TOP, y);
      const floor = new THREE.Mesh(plate, iron);
      floor.position.y = -0.045;
      const lines = new THREE.Mesh(paint, this.rails);
      lines.position.y = 0.006;
      deck.add(floor, lines, new THREE.Mesh(axle, brass));
      this.decks.push(deck);

      // This stays in the destination orientation while the solid deck swings into place.
      const preview = new THREE.Mesh(paint, this.forecast);
      preview.name = 'bridge-preview';
      preview.position.set(x, FLOOR_TOP + 0.019, y);
      preview.scale.set(0.72, 1, 1.05);
      preview.renderOrder = 1;
      preview.visible = false;
      this.previews.push(preview);
      this.group.add(deck, preview);
    }));

    // A much larger gear train can be glimpsed through the gaps between the islands.
    const patina = new THREE.MeshStandardMaterial({ color: 0x1c424c, roughness: 0.65, metalness: 0.32 });
    const train = cog(1, 24, 0.14);
    const radius = Math.min(level.height * 0.19, level.width * 0.145);
    for (const i of [-1, 0, 1]) {
      const gear = new THREE.Mesh(train, patina);
      gear.position.set((level.width - 1) / 2 + i * radius * 1.76, -3.7,
        (level.height - 1) / 2 - 1.5 + i * radius * 0.65);
      gear.scale.setScalar(radius);
      this.machinery.push(gear);
      this.group.add(gear);
    }
  }

  sync(state: GameState, level: LevelDefinition, animate: boolean): void {
    const turn = getTurn(state);
    const axis = bridgeAxis(state, level);
    const changed = axis !== this.lastAxis;
    const delta = turn - this.lastTurn;
    const smooth = animate && this.motion && this.lastTurn >= 0 && Math.abs(delta) === 1;
    if (!smooth && (!animate || delta !== 0 || changed)) {
      // Restart or rewind. Don't play a series of outdated rotations.
      this.target = axis === 'horizontal' ? -QUARTER : 0;
      this.rotation.snap(this.target);
      this.signal.visible = false;
    } else if (smooth && changed) {
      // Negative Y rotation is clockwise from above. Undo runs in reverse.
      this.target -= delta * QUARTER;
      this.rotation.set(this.target);
      this.signal.visible = false;
    }
    this.imminent = turnsUntilRotation(state, level) === 1;
    for (const preview of this.previews) {
      preview.visible = this.imminent;
      preview.rotation.y = this.target - QUARTER;
    }
    const near = getGhost(state, level);
    const far = getFarGhost(state, level);
    for (const pivot of this.pivots) {
      const pressed = pointsEqual(near, pivot.point) || pointsEqual(far, pivot.point);
      pivot.cap.position.y = FLOOR_TOP + (pressed ? 0.055 : 0.09);
      pivot.ring.scale.setScalar(pressed ? 1.27 : 1);
      if (pressed && smooth && changed && delta > 0) {
        // One short streak across the gap, then the whole train turns in unison.
        this.origin.set(pivot.point.x, FLOOR_TOP + 0.16, pivot.point.y);
        const closest = this.decks.reduce((best, deck) =>
          deck.position.distanceToSquared(this.origin) < best.position.distanceToSquared(this.origin) ? deck : best,
        );
        this.span.subVectors(closest.position, this.origin).setY(0);
        this.signal.rotation.y = -Math.atan2(this.span.z, this.span.x);
        this.signal.visible = true;
      }
    }
    this.lastTurn = turn;
    this.lastAxis = axis;
  }

  update(time: number, dt: number): void {
    this.rotation.update(dt);
    const angle = this.rotation.value;
    const swing = Math.sin(this.rotation.progress * Math.PI);
    const pulse = this.motion ? Math.sin(time * 7.5) : 0;
    this.rails.opacity = 0.88 + swing * 0.12 + (this.imminent ? pulse * 0.12 : 0);
    this.forecast.opacity = 0.77 + pulse * 0.19;
    this.pulse.opacity = 0.62 + 0.38 * swing;
    if (this.signal.visible) {
      const t = this.rotation.progress;
      const head = Math.min(1, t * 1.6);
      const tail = Math.max(0, (t - 0.375) * 1.6);
      this.signal.position.copy(this.origin).addScaledVector(this.span, (head + tail) / 2);
      this.signal.scale.x = (head - tail) * this.span.length();
      this.signal.visible = !this.rotation.done;
    }
    for (const deck of this.decks) {
      deck.rotation.y = angle;
      deck.position.y = FLOOR_TOP + 0.085 * swing;
    }
    for (const wheel of this.wheels) wheel.rotation.y = -angle;
    this.machinery.forEach((gear, i) => {
      gear.rotation.y = (i % 2 ? -1 : 1) * (angle / 4 + (this.motion ? time * 0.026 : 0));
    });
  }
}
