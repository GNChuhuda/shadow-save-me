import type { Direction, Point } from '../core/types';

/** Look-and-feel of a level's scene. Each id must exist in `src/scene/themes.ts`. */
export type ThemeId = 'dusk-corridor' | 'twin-belfry' | 'crumbling-halls' | 'sunken-maze';

export interface InstantGateConfig {
  readonly tile: string;
  readonly ghostSwitch: string;
  readonly blockedMessage: string;
  readonly passedMessage: string;
}

export interface LevelGuide {
  readonly steps: readonly string[];
  readonly detailTitle: string;
  readonly detail: string;
  readonly goal: string;
}

/** A route is credited by the first one of these landmarks on the winning path. */
export interface RouteChoice {
  readonly id: string;
  readonly label: string;
  readonly via: string | Point;
}

export interface LevelMechanics {
  readonly allowWait: boolean;
  readonly instantGates: readonly InstantGateConfig[];
  readonly persistentDoor?: {
    readonly tile: string;
    readonly ghostSwitch: string;
    readonly playerSwitch: string;
    readonly persistent: true;
  };
  readonly exit: {
    readonly tile: string;
  };
}

export interface LevelConfig {
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly tagline: string;
  readonly description: string;
  readonly map: readonly string[];
  readonly delay: number;
  readonly theme: ThemeId;
  /** Whether gate readiness is shown until the player toggles it themselves. */
  readonly assistByDefault: boolean;
  readonly initialFeedback: string;
  readonly victoryText: string;
  readonly guide: LevelGuide;
  readonly hints: readonly string[];
  readonly verifiedRoute: readonly Direction[];
  readonly routes?: readonly RouteChoice[];
  /** Screen offsets in badge heights from the pad or top of the gate. */
  readonly labelOffsets?: Readonly<Record<string, readonly [number, number]>>;
  readonly mechanics: LevelMechanics;
}

export interface LevelDefinition extends LevelConfig {
  readonly width: number;
  readonly height: number;
  readonly positions: {
    readonly start: Point;
    readonly exit: Point;
    readonly markers: Readonly<Record<string, Point>>;
  };
  /** The `*` tiles: floor that collapses once the echo has stepped on it. */
  readonly fragile: readonly Point[];
}

function findUniqueTile(map: readonly string[], tile: string): Point {
  const matches: Point[] = [];

  map.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell === tile) matches.push({ x, y });
    });
  });

  if (matches.length !== 1) {
    throw new Error(`关卡地图必须恰好包含一个 ${tile}，当前数量：${matches.length}`);
  }

  return matches[0];
}

export function defineLevel(config: LevelConfig): LevelDefinition {
  if (config.map.length === 0 || config.map[0].length === 0) {
    throw new Error('关卡地图不能为空。');
  }

  const width = config.map[0].length;
  if (config.map.some((row) => row.length !== width)) {
    throw new Error('关卡地图的每一行必须等宽。');
  }

  if (config.mechanics.instantGates.length === 0) {
    throw new Error('关卡至少需要配置一道瞬时回声门。');
  }

  const markerTiles = new Set([
    'S',
    config.mechanics.exit.tile,
    ...config.mechanics.instantGates.flatMap((gate) => [gate.tile, gate.ghostSwitch]),
    ...(config.mechanics.persistentDoor
      ? [
          config.mechanics.persistentDoor.tile,
          config.mechanics.persistentDoor.ghostSwitch,
          config.mechanics.persistentDoor.playerSwitch,
        ]
      : []),
  ]);
  const allowedTiles = new Set(['#', '.', '*', ...markerTiles]);
  const unknownTile = config.map
    .flatMap((row) => [...row])
    .find((tile) => !allowedTiles.has(tile));
  if (unknownTile) {
    throw new Error(`关卡地图包含未知符号：${unknownTile}`);
  }

  if (!Number.isInteger(config.delay) || config.delay < 1) {
    throw new Error('影子延迟必须是正整数。');
  }

  const markers = Object.fromEntries(
    [...markerTiles].map((tile) => [tile, findUniqueTile(config.map, tile)]),
  );

  for (const route of config.routes ?? []) {
    const via = typeof route.via === 'string' ? markers[route.via] : route.via;
    const cell = via && config.map[via.y]?.[via.x];
    if (!cell || cell === '#') throw new Error(`路线 ${route.id} 的途经点无效`);
  }

  const fragile: Point[] = [];
  config.map.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell === '*') fragile.push({ x, y });
    });
  });

  return {
    ...config,
    map: [...config.map],
    width,
    height: config.map.length,
    positions: {
      start: markers.S,
      exit: markers[config.mechanics.exit.tile],
      markers,
    },
    fragile,
  };
}
