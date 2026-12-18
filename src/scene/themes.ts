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
      ['G', 'H'],
    ],
    inlayColor: '#a8ecff',
  },
};

export function getTheme(id: ThemeId): LevelTheme {
  return THEMES[id];
}
