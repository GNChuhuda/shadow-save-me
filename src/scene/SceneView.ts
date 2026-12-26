import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createInitialState, step } from '../core/engine';
import { getFarGhost, getGhost, getPlayer, getTurn, mirrorAxis } from '../core/rules';
import type { Direction, GameState, StepResult } from '../core/types';
import type { LevelDefinition } from '../levels/schema';
import { getMechanisms } from '../ui/mechanisms';
import { Actors, FAR_COLOR, MIRROR_COLORS, NEAR_COLOR } from './actors';
import { buildBoard } from './board';
import type { Board } from './board';
import { Effects } from './effects';
import { disposeObject } from './helpers';
import { BoardLabels } from './markers';
import { SpecialTiles } from './specialTiles';
import { DOOR_COLOR, ECHO_COLOR, EXIT_COLOR, Props } from './props';
import { getTheme } from './themes';
import type { LevelTheme } from './themes';
import { Glide, Glide3 } from './tween';

// The camera looks at the board from a fixed three-quarter angle: a real 3D scene that still reads as a grid.
const BASE_AZIMUTH = 0.484;
const BASE_ELEVATION = 0.92;
const FIELD_OF_VIEW = 32;
const DUST_COLOR = 0xd8c9a8;

const backgrounds = new Map<string, THREE.CanvasTexture>();

function backgroundTexture(theme: LevelTheme): THREE.CanvasTexture {
  const cached = backgrounds.get(theme.id);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(150, 80, 20, 256, 300, 560);
    const last = theme.background.length - 1;
    theme.background.forEach((stop, index) => gradient.addColorStop(index / last, stop));
    context.fillStyle = gradient;
    context.fillRect(0, 0, 512, 512);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  backgrounds.set(theme.id, texture);
  return texture;
}

export interface SyncOptions {
  readonly assist: boolean;
  readonly showTrail: boolean;
  readonly showLetters: boolean;
  /** Walk to the new positions instead of jumping to them. */
  readonly animate: boolean;
}

/** Draws one level as a 2.5D scene. The game rules never depend on anything in this class. */
export class SceneView {
  /** Null when the browser cannot provide WebGL; the game then falls back to the flat CSS board. */
  static create(): SceneView | null {
    try {
      return new SceneView();
    } catch (error) {
      console.warn('无法启动 3D 画面，改用平面棋盘。', error);
      return null;
    }
  }

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 200);
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  private readonly hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
  private readonly sun = new THREE.DirectionalLight(0xffffff, 2);
  private readonly timer = new THREE.Timer();
  private readonly resizeObserver: ResizeObserver;
  private readonly look = new Glide3(1.3);
  private readonly zoom = new Glide(1, 1.4);
  private readonly tilt = new Glide(0, 1.4);
  private readonly scratch = new THREE.Vector3();
  private readonly lowQuality: boolean;
  private readonly moveTime: number;
  private container: HTMLElement | null = null;
  private level: LevelDefinition | null = null;
  private levelRoot: THREE.Group | null = null;
  private labels: BoardLabels | null = null;
  private special: SpecialTiles | null = null;
  private board: Board | null = null;
  private actors: Actors | null = null;
  private props: Props | null = null;
  private effects: Effects | null = null;
  private state: GameState | null = null;
  private assist = false;
  private showTrail = false;
  private won = false;
  private time = 0;
  private shake = 0;
  private pointerX = 0;
  private pointerY = 0;
  private parallaxX = 0;
  private parallaxY = 0;
  private attract: {
    readonly level: LevelDefinition;
    state: GameState;
    index: number;
    wait: number;
  } | null = null;

  private constructor() {
    this.lowQuality = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 800;
    this.moveTime = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.2;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.lowQuality ? 1.5 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.domElement.setAttribute('aria-hidden', 'true');

    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true;
    const shadowSize = this.lowQuality ? 1024 : 2048;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.bias = -0.0004;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.45, 0.5, 0.85);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.resizeObserver = new ResizeObserver(() => this.resize());
  }

  /** Puts the canvas inside the game screen and starts drawing. */
  attach(container: HTMLElement): void {
    this.container = container;
    container.appendChild(this.renderer.domElement);
    if (this.level && !this.attract) this.labels = new BoardLabels(this.level, container);
    this.resizeObserver.observe(container);
    window.addEventListener('pointermove', this.onPointerMove);
    this.timer.reset();
    this.renderer.setAnimationLoop(this.frame);
    this.resize();
  }

  detach(): void {
    this.renderer.setAnimationLoop(null);
    this.labels?.remove();
    this.labels = null;
    this.resizeObserver.disconnect();
    window.removeEventListener('pointermove', this.onPointerMove);
    this.container = null;
  }

  /** Rebuilds the whole scene for a level, including its theme, and plays the camera intro. */
  loadLevel(level: LevelDefinition): void {
    this.clearLevel();
    this.attract = null;
    this.level = level;
    this.won = false;
    this.state = null;
    const theme = getTheme(level.theme);

    const root = new THREE.Group();
    this.levelRoot = root;
    this.scene.add(root);
    this.board = buildBoard(level, theme, this.moveTime > 0);
    root.add(this.board.group);
    if (level.mechanics.pulse || level.mechanics.mirror || level.mechanics.rotate) {
      this.special = new SpecialTiles(level);
      root.add(this.special.group);
    }
    this.props = new Props(level);
    root.add(this.props.group);
    this.effects = new Effects(this.lowQuality);
    this.effects.setAmbient(theme, level.width, level.height);
    root.add(this.effects.group);
    this.actors = new Actors(this.moveTime, level.mechanics.dualEcho);
    root.add(this.actors.group);

    const center = new THREE.Vector3((level.width - 1) / 2, 0.2, (level.height - 1) / 2);
    this.scene.background = backgroundTexture(theme);
    this.scene.fog = new THREE.Fog(theme.fog, 20, 40);
    this.hemi.color.set(theme.hemi.sky);
    this.hemi.groundColor.set(theme.hemi.ground);
    this.hemi.intensity = theme.hemi.intensity;
    this.sun.color.set(theme.sun.color);
    this.sun.intensity = theme.sun.intensity;
    this.sun.position.set(
      center.x + theme.sun.offset[0],
      theme.sun.offset[1],
      center.z + theme.sun.offset[2],
    );
    this.sun.target.position.copy(center);
    const shadowHalfWidth = level.width / 2 + 2;
    const shadowHalfHeight = level.height / 2 + 3;
    Object.assign(this.sun.shadow.camera, {
      left: -shadowHalfWidth,
      right: shadowHalfWidth,
      top: shadowHalfHeight,
      bottom: -shadowHalfHeight,
      near: 1,
      far: 40,
    });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.bloom.strength = theme.bloom.strength;
    this.bloom.radius = theme.bloom.radius;
    this.bloom.threshold = theme.bloom.threshold;

    // Intro: start high and far away, then settle in front of the board.
    // Offset the focus to allow for the nearer, larger edge of the board.
    this.look.snap(center.x, center.y - level.height * 0.055, center.z);
    this.zoom.snap(this.moveTime ? (level.mechanics.pulse || level.mechanics.dualEcho ? 1.06 : 1.24) : 1);
    this.tilt.snap(this.moveTime ? 0.18 : 0);
    this.zoom.set(1);
    this.tilt.set(0);
  }

  /** Lets the scene play a level's solution by itself, for example behind the main menu. */
  startAttract(level: LevelDefinition): void {
    this.loadLevel(level);
    const state = createInitialState(level);
    this.attract = { level, state, index: 0, wait: this.moveTime ? 1.4 : Infinity };
    this.sync(state, level, { assist: false, showTrail: false, showLetters: false, animate: false });
  }

  stopAttract(): void {
    this.attract = null;
  }

  private updateAttract(dt: number): void {
    const attract = this.attract;
    if (!attract) return;

    attract.wait -= dt;
    if (attract.wait > 0) return;

    if (attract.index >= attract.level.verifiedRoute.length) {
      // The solution is finished: linger on the exit, then start over.
      attract.state = createInitialState(attract.level);
      attract.index = 0;
      attract.wait = 2.8;
      this.sync(attract.state, attract.level, { assist: false, showTrail: false, showLetters: false, animate: false });
      return;
    }

    const direction = attract.level.verifiedRoute[attract.index];
    const result = step(attract.state, direction, attract.level);
    attract.state = result.state;
    attract.index += 1;
    attract.wait = 0.9;
    this.sync(result.state, attract.level, { assist: false, showTrail: false, showLetters: false, animate: true });
    this.play(result, direction, attract.level);
  }

  /** Makes the scene match the game state. Call after every move, undo, rewind or reset. */
  sync(state: GameState, level: LevelDefinition, options: SyncOptions): void {
    if (this.state !== state || !options.showTrail) this.effects?.clearReflection();
    this.state = state;
    this.assist = options.assist;
    this.showTrail = options.showTrail;
    this.labels?.sync(state, level, options.showTrail, options.showLetters);
    this.special?.sync(state, options.animate && this.moveTime > 0);
    this.actors?.sync(state, level, options.animate && this.moveTime > 0, options.showTrail);
    this.board?.sync(state, level, options.animate && this.moveTime > 0);

    if (state.won && !this.won) {
      // Win: the camera drifts towards the exit while it flares.
      this.won = true;
      const exit = level.positions.exit;
      this.zoom.set(this.attract ? 1 : 0.62);
      this.tilt.set(-0.06);
      if (!this.attract) this.look.set(exit.x, 0.4, exit.y);
      this.props?.celebrate();
      this.effects?.ring(exit, EXIT_COLOR);
      this.effects?.spark(exit, EXIT_COLOR);
    } else if (!state.won && this.won) {
      this.won = false;
      this.props?.resetCelebration();
      this.zoom.set(1);
      this.tilt.set(0);
      this.look.set((level.width - 1) / 2, 0.2 - level.height * 0.055, (level.height - 1) / 2);
    }
  }

  /** One-off reactions to the result of a move. */
  play(result: StepResult, direction: Direction, level: LevelDefinition): void {
    if (!this.props || !this.effects) return;

    // Demonstrate the opening two reflections, then let the player infer the switch positions.
    // A mirror change is shown only when that recorded step reaches the echo, even on gate moves.
    if (this.showTrail && result.moved && level.mechanics.mirror) {
      const state = result.state;
      const i = getTurn(state) - level.delay;
      const ghost = getGhost(state, level);
      const axis = mirrorAxis(state, i);
      if (ghost && (i < 2 || axis !== mirrorAxis(state, i - 1))) {
        this.effects.showReflection(state.path[i], ghost, MIRROR_COLORS[axis]);
      }
    }

    switch (result.event) {
      case 'mirror-flipped':
        this.effects.ring(getPlayer(result.state), MIRROR_COLORS[mirrorAxis(result.state)]);
        break;
      case 'wall-blocked':
      case 'bridge-blocked':
      case 'pulse-blocked':
      case 'exit-door-blocked':
        this.actors?.nudge(direction);
        this.shake = 0.5;
        break;
      case 'echo-gate-blocked':
        this.actors?.nudge(direction);
        if (result.gate) this.props.blockGate(result.gate.tile);
        this.shake = 0.6;
        break;
      case 'echo-gate-passed': {
        const tile = result.gate?.tile;
        if (!tile) break;
        const gate = getMechanisms(level).gates.get(tile);
        if (!gate) break;
        const color = new THREE.Color(gate.color).getHex();
        this.props.passGate(tile);
        this.effects.ring(getPlayer(result.state), color);
        // The gate lights up together with the switch the echo is standing on at that very moment.
        const { farSwitch } = gate;
        const target = level.positions.markers[tile];
        this.effects.beam(target, level.positions.markers[gate.ghostSwitch], farSwitch ? NEAR_COLOR : color);
        if (farSwitch) this.effects.beam(target, level.positions.markers[farSwitch], FAR_COLOR);
        break;
      }
      case 'seal-lit':
      case 'door-unlocked': {
        const door = level.mechanics.persistentDoor;
        if (!door) break;
        if (result.event === 'door-unlocked') this.props.unlockDoor();
        const target = getPlayer(result.state);
        const source = level.positions.markers[door.ghostSwitch];
        this.effects.ring(source, DOOR_COLOR);
        this.effects.ring(target, DOOR_COLOR);
        this.effects.beam(source, target, door.farSwitch ? NEAR_COLOR : DOOR_COLOR);
        if (door.farSwitch) this.effects.beam(level.positions.markers[door.farSwitch], target, FAR_COLOR);
        break;
      }
      case 'ghost-appeared':
      case 'far-ghost-appeared': {
        const far = result.event === 'far-ghost-appeared';
        const ghost = far ? getFarGhost(result.state, level) : getGhost(result.state, level);
        if (!ghost) break;
        const color = far ? FAR_COLOR : level.mechanics.dualEcho ? NEAR_COLOR : ECHO_COLOR;
        if (!level.mechanics.mirror) this.effects.ring(ghost, color);
        this.effects.spark(ghost, color);
        break;
      }
      default:
        break;
    }

    // The echo has stepped on fragile floor: dust rises as the slab drops out of sight.
    for (const tile of result.collapsed ?? []) {
      this.effects.spark(tile, DUST_COLOR);
      this.effects.ring(tile, DUST_COLOR);
      this.shake = Math.max(this.shake, 0.35);
    }
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    this.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
    this.pointerY = (event.clientY / window.innerHeight) * 2 - 1;
  };

  private readonly frame = (): void => {
    this.timer.update();
    const dt = Math.min(this.timer.getDelta(), 0.05);
    this.time += dt;

    this.updateAttract(dt);
    this.zoom.update(dt);
    this.tilt.update(dt);
    this.look.update(dt);
    // The scene leans very slightly towards the pointer so it feels alive without hurting readability.
    this.parallaxX = THREE.MathUtils.damp(this.parallaxX, this.pointerX * 0.03, 4, dt);
    this.parallaxY = THREE.MathUtils.damp(this.parallaxY, this.pointerY * 0.015, 4, dt);
    this.shake = Math.max(0, this.shake - dt * 3);

    this.actors?.update(dt, this.time);
    this.special?.update(dt, this.time);
    if (this.state && this.level) {
      this.props?.update(this.state, this.level, this.assist, this.time, dt);
      this.board?.update(this.state, this.level, this.time, dt);
    }
    this.effects?.update(dt, this.time);

    this.placeCamera();
    this.composer.render();
  };

  /** Distance at which the whole board fits the viewport, whatever its shape. */
  private fitDistance(aspect: number, aligned: boolean): number {
    if (!this.level) return 16;
    const halfWidth = this.level.width / 2 + 0.5;
    const halfHeight = this.level.height / 2 + 0.5;
    const cosAzimuth = aligned ? 1 : Math.cos(BASE_AZIMUTH);
    const sinAzimuth = aligned ? 0 : Math.sin(BASE_AZIMUTH);
    const halfTan = Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
    const across = halfWidth * cosAzimuth + halfHeight * sinAzimuth;
    const deep = (halfWidth * sinAzimuth + halfHeight * cosAzimuth) * Math.sin(aligned ? 1.16 : BASE_ELEVATION) + 1.0;
    const nearEdge = aligned ? halfHeight * Math.cos(1.16) : 0;
    // Reserve a little room for the projecting base and the corner lights.
    return Math.max(across * 1.025 / (halfTan * aspect) + nearEdge, deep * 1.06 / halfTan);
  }

  private placeCamera(): void {
    if (!this.level) return;
    const width = this.container?.clientWidth || 1;
    const height = this.container?.clientHeight || 1;
    this.camera.aspect = width / height;

    // Keep shutter numbers and paired paths aligned with the movement keys.
    const { mirror, rotate, pulse, dualEcho } = this.level.mechanics;
    const aligned = Boolean(mirror || rotate || pulse || dualEcho);
    const distance = this.fitDistance(width / height, aligned) * this.zoom.value;
    const azimuth = aligned ? 0 : BASE_AZIMUTH + this.parallaxX;
    const elevation = aligned ? 1.16 + this.tilt.value : BASE_ELEVATION + this.tilt.value + this.parallaxY;
    this.look.applyTo(this.scratch);
    const look = this.scratch;
    this.camera.position.set(
      look.x + distance * Math.cos(elevation) * Math.sin(azimuth) + (Math.random() - 0.5) * 0.08 * this.shake,
      look.y + distance * Math.sin(elevation),
      look.z + distance * Math.cos(elevation) * Math.cos(azimuth),
    );
    this.camera.lookAt(look);
    this.camera.updateProjectionMatrix();

    if (this.labels) {
      this.camera.updateMatrixWorld();
      this.labels.update(this.camera, width, height, this.won);
    }

    const fog = this.scene.fog;
    if (fog instanceof THREE.Fog) {
      fog.near = distance * 1.1;
      fog.far = distance * 1.9;
    }
  }

  private resize(): void {
    const width = this.container?.clientWidth ?? 0;
    const height = this.container?.clientHeight ?? 0;
    if (width === 0 || height === 0) return;
    this.renderer.setSize(width, height, false);
    this.composer.setSize(width, height);
  }

  private clearLevel(): void {
    if (this.levelRoot) {
      this.scene.remove(this.levelRoot);
      disposeObject(this.levelRoot);
    }
    this.levelRoot = null;
    this.board = null;
    this.special = null;
    this.actors = null;
    this.props = null;
    this.effects = null;
  }
}
