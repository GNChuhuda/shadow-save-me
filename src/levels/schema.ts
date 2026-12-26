import { correspondingPoint } from '../core/space';
import type { Direction, Point } from '../core/types';

/** Look-and-feel of a level's scene. Each id must exist in `src/scene/themes.ts`. */
export type ThemeId = 'dusk-corridor' | 'twin-belfry' | 'crumbling-halls' | 'sunken-maze' | 'tidal-clock' | 'mirror-lake' | 'tidal-mirror' | 'star-dial' | 'twin-echoes' | 'clockwork-abyss';

export interface InstantGateConfig {
  readonly tile: string;
  readonly ghostSwitch: string;
  readonly farSwitch?: string;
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
  readonly afterUnlock?: boolean;
}

export interface LevelMechanics {
  readonly allowWait: boolean;
  /** Numbered shutters allow entry on their beat in a three-turn cycle. */
  readonly pulse?: boolean;
  /** Reflect past positions across the central column. */
  readonly mirror?: boolean;
  /** M switches between left-right and top-bottom reflection for newly recorded moves. */
  readonly switchableMirror?: boolean;
  /** The right courtyard is the left courtyard turned clockwise by a quarter turn. */
  readonly rotate?: boolean;
  /** A second echo replays the same path at twice the normal delay. */
  readonly dualEcho?: boolean;
  /** P toggles every + bridge on each echo's arrival. */
  readonly rotatingBridges?: boolean;
  readonly instantGates: readonly InstantGateConfig[];
  readonly persistentDoor?: {
    readonly tile: string;
    readonly ghostSwitch: string;
    readonly farSwitch?: string;
    readonly playerSwitch: string;
    /** Both pads must separately synchronise with the shared echo pad when specified. */
    readonly secondPlayerSwitch?: string;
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
  /** Draw the echo's past path and the steps already queued for replay. */
  readonly echoTrail?: boolean;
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

  const { dualEcho, rotatingBridges, instantGates, persistentDoor } = config.mechanics;
  if (!instantGates.length && !rotatingBridges) {
    throw new Error('关卡至少需要配置一道瞬时回声门。');
  }
  const locks = persistentDoor ? [...instantGates, persistentDoor] : instantGates;
  if (locks.some(lock => lock.farSwitch && (!dualEcho || locks.some(other => other.ghostSwitch === lock.farSwitch)))) {
    throw new Error('蓝影开关需要双影关卡，且不能兼作紫影开关。');
  }
  if (rotatingBridges && (!dualEcho || !config.map.some(row => row.includes('P')) ||
      !config.map.some(row => row.includes('+')))) {
    throw new Error('旋转桥需要双影、转桥台 P 和桥面 +。');
  }

  const markerTiles = new Set([
    'S',
    config.mechanics.exit.tile,
    ...locks.flatMap(lock => lock.farSwitch ? [lock.farSwitch] : []),
    ...config.mechanics.instantGates.flatMap((gate) => [gate.tile, gate.ghostSwitch]),
    ...(config.mechanics.persistentDoor
      ? [
          config.mechanics.persistentDoor.tile,
          config.mechanics.persistentDoor.ghostSwitch,
          config.mechanics.persistentDoor.playerSwitch,
          ...(config.mechanics.persistentDoor.secondPlayerSwitch ? [config.mechanics.persistentDoor.secondPlayerSwitch] : []),
        ]
      : []),
  ]);
  const allowedTiles = new Set(['#', '.', '*', ...markerTiles]);
  if (rotatingBridges) {
    allowedTiles.add('P');
    allowedTiles.add('+');
  }
  if (config.mechanics.switchableMirror) {
    allowedTiles.add('M');
    const divider = (width - 1) / 2;
    if (!config.mechanics.mirror || !config.map.some(row => row.includes('M')) ||
        config.map.some(row => row.lastIndexOf('M') >= divider)) {
      throw new Error('换镜台 M 必须位于镜像关的左庭院。');
    }
  }
  if (config.mechanics.pulse) {
    allowedTiles.add('1');
    allowedTiles.add('2');
  }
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

  const { mirror, rotate, persistentDoor: lock } = config.mechanics;
  const second = lock?.secondPlayerSwitch;
  if (second && (second === lock?.playerSwitch || second === lock?.ghostSwitch)) {
    throw new Error('两枚星印需要不同的玩家开关。');
  }
  if (mirror || rotate) {
    if (mirror && rotate) throw new Error('同一关不能同时使用镜像和旋转。');
    if (rotate && width !== 2 * config.map.length - 1) {
      throw new Error('旋转关需要两个等大的方形庭院。');
    }
    const axis = (width - 1) / 2;
    const invalid = config.map.some((row, y) => row[axis] !== '#' ||
      [...row.slice(0, axis)].some((cell, x) => {
        if (config.mechanics.switchableMirror) {
          const flipped = correspondingPoint({ x, y }, width, config.mechanics, config.map.length, 'ud');
          if ((cell === '#') !== (config.map[flipped.y][flipped.x] === '#')) return true;
        }
        const other = correspondingPoint({ x, y }, width, config.mechanics, config.map.length);
        return (cell === '#') !== (config.map[other.y][other.x] === '#');
      }));
    if (!Number.isInteger(axis) || invalid) {
      throw new Error(rotate ? '两座庭院的墙必须顺时针旋转 90° 对齐。' : '镜像关需要中央墙和左右对称的地形。');
    }
    const { instantGates, persistentDoor } = config.mechanics;
    const left = ['S', config.mechanics.exit.tile, ...instantGates.map((gate) => gate.tile)];
    const right = locks.flatMap(lock => lock.farSwitch ? [lock.ghostSwitch, lock.farSwitch] : [lock.ghostSwitch]);
    if (persistentDoor) {
      left.push(persistentDoor.tile, persistentDoor.playerSwitch);
      if (second) left.push(second);
    }
    if (left.some((key) => markers[key].x >= axis) || right.some((key) => markers[key].x <= axis)) {
      throw new Error('双庭院的玩家和门应在左侧，影子开关在右侧。');
    }
  }

  for (const route of config.routes ?? []) {
    if (route.afterUnlock && !config.mechanics.persistentDoor) {
      throw new Error(`路线 ${route.id} 需要可永久开启的门`);
    }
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
