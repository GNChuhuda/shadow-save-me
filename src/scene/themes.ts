import type { ThemeId } from '../levels/schema';

export interface LevelTheme {
  readonly id: ThemeId;
  /** Scene name shown next to the level title. */
  readonly title: string;
  /** Sky gradient: glow, middle, edge. */
  readonly background: readonly [string, string, string];
  readonly fog: string;
  readonly hemi: { readonly sky: string; readonly ground: string; readonly intensity: number };
  readonly sun: {
    readonly color: string;
    readonly intensity: number;
    readonly offset: readonly [number, number, number];
  };
  readonly floor: { readonly color: string; readonly variance: number };
  /** Wall colour and the height range of border walls and inner walls. */
  readonly wall: {
    readonly color: string;
    readonly border: readonly [number, number];
    readonly inner: readonly [number, number];
  };
  readonly slab: string;
  readonly particles: {
    readonly kind: 'motes' | 'falling';
    readonly color: string;
    readonly count: number;
    readonly speed: number;
    readonly size: number;
  };
  readonly bloom: { readonly strength: number; readonly radius: number; readonly threshold: number };
  /** Glowing strips inlaid between two named tiles. */
  readonly inlays: readonly (readonly [string, string])[];
  readonly inlayColor: string;
  /** Fragile floor: the cracked tile, the cracks drawn on it and the hole left after it collapses. */
  readonly fragile: { readonly color: string; readonly crack: string; readonly hole: string };
}

export const THEMES: Readonly<Record<ThemeId, LevelTheme>> = {
  // Level 1: a ruined corridor at dusk. Warm light, slow dust, the first meeting with your echo.
  'dusk-corridor': {
    id: 'dusk-corridor',
    title: '黄昏回廊',
    background: ['#2b3d6b', '#141d38', '#070b17'],
    fog: '#141d38',
    hemi: { sky: '#8fa6ff', ground: '#2a1a2e', intensity: 1.0 },
    sun: { color: '#ffd2a0', intensity: 2.6, offset: [7, 12, 4] },
    floor: { color: '#33456a', variance: 0.03 },
    wall: { color: '#4a4160', border: [0.36, 0.56], inner: [0.22, 0.34] },
    slab: '#0b1120',
    particles: { kind: 'motes', color: '#ffe2b0', count: 260, speed: 0.07, size: 0.05 },
    bloom: { strength: 0.42, radius: 0.5, threshold: 0.86 },
    inlays: [],
    inlayColor: '#ffffff',
    fragile: { color: '#7a6f99', crack: '#0b1120', hole: '#05070f' },
  },
  // Level 2: twin bell towers under moonlight. Cold stone, falling light, two tracks that must line up.
  'twin-belfry': {
    id: 'twin-belfry',
    title: '双子钟塔',
    background: ['#1d4a5c', '#0d2233', '#050f17'],
    fog: '#12293a',
    hemi: { sky: '#bfe6ff', ground: '#0d1b26', intensity: 0.9 },
    sun: { color: '#cfe4ff', intensity: 2.4, offset: [-6, 13, 5] },
    floor: { color: '#3e5064', variance: 0.03 },
    wall: { color: '#6d7f93', border: [0.4, 0.62], inner: [0.34, 0.52] },
    slab: '#08131b',
    particles: { kind: 'falling', color: '#a8ecff', count: 220, speed: 0.28, size: 0.055 },
    bloom: { strength: 0.5, radius: 0.6, threshold: 0.84 },
    inlays: [
      ['A', 'C'],
      ['A', 'B'],
      ['G', 'H'],
      ['G', 'I'],
    ],
    inlayColor: '#a8ecff',
    fragile: { color: '#7f93a8', crack: '#08131b', hole: '#040a0f' },
  },
  // Level 3: moss-grown ruins where the floor gives way behind the echo. Soft green light, drifting spores.
  'crumbling-halls': {
    id: 'crumbling-halls',
    title: '苔庭遗迹',
    background: ['#274a3c', '#12261d', '#060d09'],
    fog: '#12261d',
    hemi: { sky: '#c4f0d2', ground: '#1b1a10', intensity: 0.95 },
    sun: { color: '#ffe2b3', intensity: 2.5, offset: [6, 12, 5] },
    floor: { color: '#46584a', variance: 0.04 },
    wall: { color: '#56654e', border: [0.36, 0.56], inner: [0.24, 0.4] },
    slab: '#0a130d',
    particles: { kind: 'motes', color: '#d6ffb4', count: 240, speed: 0.06, size: 0.05 },
    bloom: { strength: 0.42, radius: 0.5, threshold: 0.86 },
    inlays: [],
    inlayColor: '#d6ffb4',
    fragile: { color: '#8f8465', crack: '#17150f', hole: '#050805' },
  },
  // Level 4: a maze sunk in violet dusk. Cold light from the left, falling motes, cracked pale flagstones.
  'sunken-maze': {
    id: 'sunken-maze',
    title: '沉没迷宫',
    background: ['#2b2452', '#120f2b', '#05040e'],
    fog: '#120f2b',
    hemi: { sky: '#b3aaff', ground: '#0b0a18', intensity: 0.85 },
    sun: { color: '#d4c8ff', intensity: 2.1, offset: [-7, 13, 4] },
    floor: { color: '#2e2b52', variance: 0.03 },
    wall: { color: '#6c6890', border: [0.42, 0.66], inner: [0.3, 0.5] },
    slab: '#07060f',
    particles: { kind: 'falling', color: '#cbbcff', count: 240, speed: 0.22, size: 0.055 },
    bloom: { strength: 0.5, radius: 0.6, threshold: 0.84 },
    inlays: [],
    inlayColor: '#cbbcff',
    fragile: { color: '#8b84b8', crack: '#0a0816', hole: '#030208' },
  },
  'tidal-clock': {
    id: 'tidal-clock',
    title: '潮汐天文台',
    background: ['#542e36', '#21172a', '#090a1b'],
    fog: '#25192e',
    hemi: { sky: '#ffe1ce', ground: '#372744', intensity: 1.05 },
    sun: { color: '#ffd49f', intensity: 2.4, offset: [-6, 12, 4] },
    floor: { color: '#795751', variance: 0.035 },
    wall: { color: '#644656', border: [0.42, 0.6], inner: [0.3, 0.42] },
    slab: '#180e21',
    particles: { kind: 'motes', color: '#ffca82', count: 230, speed: 0.1, size: 0.05 },
    bloom: { strength: 0.39, radius: 0.49, threshold: 0.85 },
    inlays: [],
    inlayColor: '#ffb970',
    fragile: { color: '#a78976', crack: '#321725', hole: '#08040c' },
  },
  'mirror-lake': {
    id: 'mirror-lake',
    title: '镜湖双城',
    background: ['#235467', '#171e44', '#060d20'],
    fog: '#0e1832',
    hemi: { sky: '#ceeaff', ground: '#1c2848', intensity: 1 },
    sun: { color: '#e7efff', intensity: 2.2, offset: [2, 12, 4] },
    floor: { color: '#446579', variance: 0.035 },
    wall: { color: '#485777', border: [0.42, 0.62], inner: [0.32, 0.46] },
    slab: '#091126',
    particles: { kind: 'falling', color: '#a2e7ff', count: 250, speed: 0.18, size: 0.047 },
    bloom: { strength: 0.42, radius: 0.5, threshold: 0.86 },
    inlays: [],
    inlayColor: '#83dcff',
    fragile: { color: '#8b92c3', crack: '#182147', hole: '#090c1f' },
  },
  'tidal-mirror': {
    id: 'tidal-mirror',
    title: '极光海峡',
    background: ['#155861', '#0c253b', '#040c1c'],
    fog: '#112636',
    hemi: { sky: '#b1fff0', ground: '#193545', intensity: 1.1 },
    sun: { color: '#ffe1b9', intensity: 2.45, offset: [-5, 12, 3] },
    floor: { color: '#417675', variance: 0.03 },
    wall: { color: '#285168', border: [0.42, 0.6], inner: [0.28, 0.38] },
    slab: '#051227',
    particles: { kind: 'motes', color: '#86ffdd', count: 320, speed: 0.14, size: 0.06 },
    bloom: { strength: 0.34, radius: 0.49, threshold: 0.88 },
    inlays: [],
    inlayColor: '#84f0ce',
    fragile: { color: '#d6b882', crack: '#192036', hole: '#040c1c' },
  },
  'star-dial': {
    id: 'star-dial',
    title: '双星天仪',
    background: ['#4b3279', '#241a49', '#090b23'],
    fog: '#161534',
    hemi: { sky: '#ebe2ff', ground: '#28204b', intensity: 1.04 },
    sun: { color: '#ffefd8', intensity: 2.1, offset: [-4, 14, 3] },
    floor: { color: '#696690', variance: 0.02 },
    wall: { color: '#493667', border: [0.42, 0.6], inner: [0.29, 0.4] },
    slab: '#100c2a',
    particles: { kind: 'motes', color: '#fff4c1', count: 380, speed: 0.075, size: 0.06 },
    bloom: { strength: 0.36, radius: 0.48, threshold: 0.88 },
    inlays: [],
    inlayColor: '#ffda8e',
    fragile: { color: '#ceb8a5', crack: '#18132e', hole: '#07091d' },
  },
  'twin-echoes': {
    id: 'twin-echoes',
    title: '暮色双环',
    background: ['#604264', '#292343', '#0e1328'],
    fog: '#211e3e',
    hemi: { sky: '#ffe4e4', ground: '#392333', intensity: 0.96 },
    sun: { color: '#ffebce', intensity: 2.28, offset: [3, 14, 5] },
    floor: { color: '#846e74', variance: 0.03 },
    wall: { color: '#463049', border: [0.42, 0.6], inner: [0.3, 0.42] },
    slab: '#191433',
    particles: { kind: 'falling', color: '#ffd9eb', count: 260, speed: 0.18, size: 0.055 },
    bloom: { strength: 0.32, radius: 0.48, threshold: 0.88 },
    inlays: [],
    inlayColor: '#ffb397',
    fragile: { color: '#b58878', crack: '#28112e', hole: '#0d0820' },
  },
  'clockwork-abyss': {
    id: 'clockwork-abyss',
    title: '悬空机城',
    background: ['#28595e', '#122e42', '#040d1d'],
    fog: '#0b2031',
    hemi: { sky: '#bcecec', ground: '#122332', intensity: 1.05 },
    sun: { color: '#ffe1aa', intensity: 2.48, offset: [-5, 14, 3] },
    floor: { color: '#678784', variance: 0.04 },
    wall: { color: '#245061', border: [0.4, 0.57], inner: [0.28, 0.38] },
    slab: '#061223',
    particles: { kind: 'motes', color: '#ffdc90', count: 410, speed: 0.12, size: 0.055 },
    bloom: { strength: 0.38, radius: 0.52, threshold: 0.87 },
    inlays: [],
    inlayColor: '#ffcd79',
    fragile: { color: '#dbbd93', crack: '#1c1b22', hole: '#07121c' },
  },
};

export function getTheme(id: ThemeId): LevelTheme {
  return THEMES[id];
}
