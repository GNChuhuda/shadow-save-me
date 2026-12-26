import * as THREE from 'three';

/**
 * The characters of the game, built from simple shapes so they share one
 * style and need no external models. The echo is the player as a ghost: the
 * same rounded body, the same face, the same explorer hat.
 */

const HAT_COLOR = 0x8a5a2b;
const HAT_BAND_COLOR = 0x3a2a1c;
const FACE_COLOR = 0x241a3a;
const SCARF_COLOR = 0x64e0cc;

export interface Character {
  readonly group: THREE.Group;
  /**
   * Poses the character for one frame.
   * `moving` is true while it travels between tiles, `progress` how far along, and
   * `step` counts moves so the feet can alternate.
   */
  update(time: number, moving: boolean, progress: number, step: number): void;
  /** Multiplies every part's own transparency, e.g. while the echo fades in. */
  setOpacity(scale: number): void;
}

function standard(color: number, opacity = 1): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.6,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 1,
  });
}

/** Remembers each material's own transparency so a whole character can fade together. */
function createFade(root: THREE.Object3D): (scale: number) => void {
  const materials: { material: THREE.MeshStandardMaterial; base: number }[] = [];
  root.traverse((object) => {
    const material = (object as THREE.Mesh).material;
    if (material instanceof THREE.MeshStandardMaterial) {
      materials.push({ material, base: material.opacity });
    }
  });
  return (scale) => {
    for (const { material, base } of materials) {
      material.opacity = base * scale;
    }
  };
}

function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: [number, number, number],
  shadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.castShadow = shadow;
  parent.add(mesh);
  return mesh;
}

/** The explorer hat worn by both the player and the echo. */
function buildHat(opacity: number, shadow: boolean, tint?: number): THREE.Group {
  const hat = new THREE.Group();
  const felt = standard(tint ?? HAT_COLOR, opacity);
  if (tint) felt.emissive.setHex(tint).multiplyScalar(0.55);
  addMesh(hat, new THREE.CylinderGeometry(0.19, 0.22, 0.17, 20), felt, [0, 0.115, 0], shadow);
  addMesh(hat, new THREE.CylinderGeometry(0.39, 0.41, 0.03, 28), felt, [0, 0, 0], shadow);
  addMesh(hat, new THREE.CylinderGeometry(0.225, 0.225, 0.05, 20), standard(HAT_BAND_COLOR, opacity), [0, 0.075, 0], false);
  hat.rotation.set(0.1, 0, -0.16);
  hat.position.x = 0.04;
  return hat;
}

interface Face {
  readonly eyes: THREE.Mesh[];
}

/** Two oval eyes with a small mouth, drawn with the same shapes on both characters. */
function buildFace(parent: THREE.Object3D, y: number, z: number, gap: number, smile: boolean, opacity: number): Face {
  const ink = standard(FACE_COLOR, opacity);
  ink.roughness = 0.3;
  const eyes: THREE.Mesh[] = [];
  const eyeGeometry = new THREE.SphereGeometry(0.062, 20, 14);
  for (const side of [-1, 1]) {
    const eye = addMesh(parent, eyeGeometry, ink, [(side * gap) / 2, y, z], false);
    eye.scale.set(1, 1.55, 0.6);
    eyes.push(eye);
  }
  if (smile) {
    const mouth = addMesh(parent, new THREE.TorusGeometry(0.05, 0.014, 8, 20, Math.PI), ink, [0, y - 0.1, z + 0.01], false);
    mouth.rotation.z = Math.PI;
  } else {
    const mouth = addMesh(parent, new THREE.SphereGeometry(0.035, 14, 10), ink, [0, y - 0.15, z + 0.04], false);
    mouth.scale.set(1.2, 0.8, 0.5);
  }
  return { eyes };
}

/** The player: a small, warm-coloured explorer. */
export function createExplorer(): Character {
  const group = new THREE.Group();
  // Everything that bobs, leans and turns; the group itself only moves across the board.
  const body = new THREE.Group();
  group.add(body);

  const skin = standard(0xffcf8f);
  skin.emissive.set(0xff8a1c);
  skin.emissiveIntensity = 0.08;
  const shape = [
    [0, 0.03],
    [0.22, 0.04],
    [0.35, 0.17],
    [0.41, 0.4],
    [0.4, 0.66],
    [0.32, 0.88],
    [0.18, 1.02],
    [0, 1.06],
  ].map(([radius, height]) => new THREE.Vector2(radius, height));
  addMesh(body, new THREE.LatheGeometry(shape, 40), skin, [0, 0, 0]);

  const bootMaterial = standard(HAT_COLOR);
  const footGeometry = new THREE.CapsuleGeometry(0.085, 0.1, 4, 12);
  const feet = [-1, 1].map((side) => {
    const foot = addMesh(body, footGeometry, bootMaterial, [(side * 0.16), 0.09, 0.07]);
    foot.rotation.x = Math.PI / 2;
    return foot;
  });

  const armGeometry = new THREE.CapsuleGeometry(0.075, 0.14, 4, 12);
  const arms = [-1, 1].map((side) => {
    const arm = addMesh(body, armGeometry, skin, [(side * 0.41), 0.56, 0.03]);
    arm.rotation.z = side * -0.75;
    return arm;
  });

  const cheekMaterial = standard(0xff9eaa);
  for (const side of [-1, 1]) {
    const cheek = addMesh(body, new THREE.SphereGeometry(0.045, 12, 10), cheekMaterial, [(side * 0.22), 0.64, 0.32], false);
    cheek.scale.set(1, 0.7, 0.4);
  }
  const face = buildFace(body, 0.75, 0.35, 0.26, true, 1);

  const scarfMaterial = standard(SCARF_COLOR);
  const scarf = addMesh(body, new THREE.TorusGeometry(0.335, 0.05, 10, 32), scarfMaterial, [0, 0.88, 0]);
  scarf.rotation.x = Math.PI / 2;
  const tail = addMesh(body, new THREE.BoxGeometry(0.1, 0.2, 0.035), scarfMaterial, [0.12, 0.75, 0.33]);
  tail.rotation.z = 0.2;

  const hat = buildHat(1, true);
  hat.position.y = 1.03;
  body.add(hat);

  const fade = createFade(group);

  return {
    group,
    update(time, moving, progress, step) {
      const breathe = 1 + Math.sin(time * 2.6) * 0.018;
      body.scale.set(1, breathe, 1);
      // A step is a small hop with a lean forward; the feet take turns going first.
      const lift = moving ? Math.sin(progress * Math.PI) : 0;
      body.position.y = lift * 0.1;
      body.rotation.x = moving ? 0.16 : 0;
      const swing = moving ? Math.sin(progress * Math.PI * 2) * 0.55 : Math.sin(time * 2.6) * 0.07;
      arms[0].rotation.x = swing;
      arms[1].rotation.x = -swing;
      const lead = step % 2 === 0 ? 1 : -1;
      feet[0].position.z = 0.08 + lift * 0.11 * lead;
      feet[1].position.z = 0.08 - lift * 0.11 * lead;
      const blink = (time + 0.4) % 3.6 > 3.45 ? 0.12 : 1;
      for (const eye of face.eyes) eye.scale.y = 1.55 * blink;
    },
    setOpacity: fade,
  };
}

/** The echo: the same character as a translucent ghost that floats instead of walking. */
export function createGhost(opacity = 0.55, detail = true, tint?: number): Character {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);

  const glow = standard(0xf1ebff, opacity);
  if (tint) glow.color.lerp(new THREE.Color(tint), 0.82);
  glow.emissive.set(tint ?? 0x9a6bff);
  glow.emissiveIntensity = 0.38;
  glow.side = THREE.DoubleSide;

  const shape = [
    [0, 1.08],
    [0.2, 1.05],
    [0.38, 0.95],
    [0.49, 0.79],
    [0.54, 0.58],
    [0.55, 0.38],
    [0.55, 0.22],
  ].map(([radius, height]) => new THREE.Vector2(radius, height));
  addMesh(inner, new THREE.LatheGeometry(shape, 48), glow, [0, 0, 0], false);

  // The hem: a band of triangles whose lower edge ripples like cloth.
  const segments = 96;
  const rim = { radius: 0.55, top: 0.22, bottom: 0.05, amplitude: 0.05, waves: 5 };
  const hemPositions = new Float32Array((segments + 1) * 6);
  const hemAngles = new Float32Array(segments + 1);
  const indices: number[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    hemAngles[i] = angle;
    const x = Math.cos(angle) * rim.radius;
    const z = Math.sin(angle) * rim.radius;
    hemPositions.set([x, rim.top, z], i * 6);
    hemPositions.set([x, rim.bottom + rim.amplitude, z], i * 6 + 3);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const hemGeometry = new THREE.BufferGeometry();
  hemGeometry.setAttribute('position', new THREE.BufferAttribute(hemPositions, 3));
  hemGeometry.setIndex(indices);
  hemGeometry.computeVertexNormals();
  const hem = addMesh(inner, hemGeometry, glow, [0, 0, 0], false);
  hem.receiveShadow = false;
  const hemPosition = hemGeometry.getAttribute('position');

  let face: Face | null = null;
  if (detail) {
    face = buildFace(inner, 0.72, 0.5, 0.34, false, opacity);
    for (const side of [-1, 1]) {
      addMesh(inner, new THREE.CapsuleGeometry(0.08, 0.16, 4, 12), glow, [side * 0.58, 0.5, 0.04], false).rotation.z = side * -0.9;
    }
  }
  const hat = buildHat(opacity, false, tint);
  hat.position.y = 1.02;
  inner.add(hat);

  const fade = createFade(group);
  const phase = Math.random() * 6;

  return {
    group,
    update(time, moving, progress) {
      inner.position.y = 0.22 + Math.sin(time * 2.1 + phase) * 0.07 + (moving ? Math.sin(progress * Math.PI) * 0.06 : 0);
      inner.rotation.z = Math.sin(time * 1.3 + phase) * 0.05;
      inner.rotation.y = Math.sin(time * 0.7 + phase) * 0.12;
      inner.rotation.x = moving ? 0.14 : 0;

      const wave = time * 2.4 + phase;
      for (let i = 0; i < hemAngles.length; i += 1) {
        hemPosition.setY(i * 2 + 1, rim.bottom + rim.amplitude * Math.cos(rim.waves * hemAngles[i] + wave));
      }
      hemPosition.needsUpdate = true;
      hemGeometry.computeVertexNormals();

      if (face) {
        const blink = (time + phase) % 3.4 > 3.25 ? 0.12 : 1;
        for (const eye of face.eyes) eye.scale.y = 1.55 * blink;
      }
    },
    setOpacity: fade,
  };
}
