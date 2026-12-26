import { describe, expect, it } from 'vitest';
import { findLatestLiveTurn } from '../src/core/deadlock';
import { createInitialState, rewindTo, step, undo } from '../src/core/engine';
import { echoPosition, getGhost, getNextGhost, getPlayer, getTurn, isInstantGateReady } from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction } from '../src/core/types';
import { level06 } from '../src/levels/level06';
import { defineLevel } from '../src/levels/schema';
import { completedRoute } from '../src/ui/routes';

const { markers } = level06.positions;
const south = level06.verifiedRoute;
const north: readonly Direction[] = [
  ...south.slice(0, 15),
  'up', 'up', 'up', 'up', 'up', 'left', 'left', 'left',
  'down', 'down', 'right', 'down', 'down', 'left', 'down', 'down',
  ...south.slice(27),
];

function follow(moves: readonly Direction[]) {
  return moves.reduce((state, direction) => {
    const result = step(state, direction, level06);
    expect(result.moved, `第 ${getTurn(state) + 1} 步 ${direction}`).toBe(true);
    return result.state;
  }, createInitialState(level06));
}

describe('第六关 镜中回廊', () => {
  it('镜面两侧的墙与通路逐格对应，中央墙不能穿越', () => {
    const axis = (level06.width - 1) / 2;
    for (const row of level06.map) {
      expect(row[axis]).toBe('#');
      for (let x = 0; x < axis; x++) {
        expect(row[x] === '#').toBe(row[2 * axis - x] === '#');
      }
    }
    const map = [...level06.map];
    map[2] = '##' + map[2].slice(2);
    expect(() => defineLevel({ ...level06, map })).toThrow(/对称/);
    const fork = follow(south.slice(0, 15));
    expect(step(fork, 'right', level06)).toMatchObject({ event: 'wall-blocked', moved: false });
  });

  it('位置预告与实际落点都按三步前的位置左右翻转，上下不变', () => {
    let state = createInitialState(level06);
    for (const direction of south) {
      const next = getNextGhost(state, level06);
      state = step(state, direction, level06).state;
      const ghost = getGhost(state, level06);
      expect(ghost).toEqual(next);
      const past = state.path[getTurn(state) - 3];
      expect(ghost).toEqual(past ? { x: 20 - past.x, y: past.y } : null);
      expect(getPlayer(state).x).toBeLessThan(10);
      if (ghost) expect(ghost.x).toBeGreaterThan(10);
    }
  });

  it('C 对面的落脚点是 G，四组对称格到门均为三格，取消镜像则无解', () => {
    expect(echoPosition(markers.C, level06)).toEqual(markers.G);
    for (const { tile, ghostSwitch } of level06.mechanics.instantGates) {
      const from = echoPosition(markers[ghostSwitch], level06);
      const gate = markers[tile];
      expect(Math.abs(gate.x - from.x) + Math.abs(gate.y - from.y)).toBe(3);
    }
    expect(findShortestSolution({
      ...level06, mechanics: { ...level06.mechanics, mirror: false },
    })).toBeNull();
  });

  it.each([
    { id: 'inner', route: south, turns: 40, k: 27, closeY: 3 },
    { id: 'outer', route: north, turns: 44, k: 31, closeY: 9 },
  ])('$id 线最短 $turns 步，去程 G、H、F，回程换成 J、D、I', ({ id, route, turns, k, closeY }) => {
    const won = follow(route);
    expect(won.won).toBe(true);
    expect(getTurn(won)).toBe(turns);
    expect(won.doorUnlockedAt).toBe(14);
    expect(completedRoute(level06, won)?.id).toBe(id);
    const visited = won.path.map(({ x, y }) => level06.map[y][x]).join('');
    expect(visited.replace(/[^GHJI]/g, '')).toBe('GHJI');
    expect(won.path[k]).toEqual(echoPosition(markers.K, level06));
    expect(won.path[k + 2]).toEqual(won.path[11]);
    expect(won.path[k + 4]).toEqual(markers.D);
    for (const [turn, player, ghost] of [
      [10, 'G', 'A'], [13, 'H', 'C'], [14, 'F', 'B'],
      [k + 3, 'J', 'K'], [k + 5, 'I', 'B'],
    ] as const) {
      const atTurn = rewindTo(won, turn);
      expect(getPlayer(atTurn)).toEqual(markers[player]);
      expect(getGhost(atTurn, level06)).toEqual(markers[ghost]);
    }
    // Seal the opposite branch on both banks and retain the mirror invariant.
    const map = [...level06.map];
    map[closeY] = map[closeY].slice(0, 9) + '###' + map[closeY].slice(12);
    expect(findShortestSolution({ ...level06, map })?.turns).toBe(turns);
  });

  it('从起点抄近路不经过 A 的对面，影子不能开 G，撞门不改时间线', () => {
    const before = follow(['down', 'down', 'right', 'right', 'right']);
    const blocked = step(before, 'right', level06);
    expect(blocked.event).toBe('echo-gate-blocked');
    expect(blocked.state).toBe(before);
    expect(getNextGhost(before, level06)).not.toEqual(markers.A);
    expect(isInstantGateReady(follow(south.slice(0, 9)), level06, 'G')).toBe(true);
  });

  it('到 H 的两种三步走法都会开门，但只有先走到 B 对面才能同步开启 D', () => {
    const wrong = follow([...south.slice(0, 10), 'right', 'down', 'right', 'right']);
    const right = follow(south.slice(0, 14));
    for (const state of [wrong, right]) {
      expect(state.path[13]).toEqual(markers.H);
      expect(getGhost(undo(state), level06)).toEqual(markers.C);
      expect(getPlayer(state)).toEqual(markers.F);
    }
    expect(wrong.doorUnlockedAt).toBeNull();
    expect(right.doorUnlockedAt).toBe(14);
  });

  it('回程只找到 K 仍会卡在 I，可以退回路口换个转向经过 B 的对面', () => {
    const wrong = follow([...south.slice(0, 27), 'left', 'left', 'up', 'left']);
    expect(wrong.path[30]).toEqual(markers.J);
    expect(getPlayer(wrong)).toEqual(markers.D);
    expect(step(wrong, 'left', level06).event).toBe('echo-gate-blocked');
    expect(findLatestLiveTurn(wrong, level06)).toBeNull();
    expect(step(wrong, 'up', level06).moved).toBe(true);
    expect(rewindTo(wrong, 27)).toEqual(follow(south.slice(0, 27)));
    expect(isInstantGateReady(follow(south.slice(0, 31)), level06, 'I')).toBe(true);
  });

  it('撤销与回溯都会恢复镜像站位、下一步预告和门锁', () => {
    const opened = follow(south.slice(0, 14));
    const before = undo(opened);
    expect(before.doorUnlockedAt).toBeNull();
    expect(getNextGhost(before, level06)).toEqual(markers.B);
    expect(rewindTo(follow(south), 13)).toEqual(before);
    expect(step(before, 'right', level06).state).toEqual(opened);
  });

  it('开锁前走北廊，开锁后只在岔口试探两步折返，走南廊仍记南廊成绩', () => {
    const detour: Direction[] = [
      ...south.slice(0, 6), 'right', 'right', 'up', 'right', 'right', 'right',
      'down', 'down', 'down', 'down', 'up', 'up', 'up', 'up', 'left', 'left',
      'left', 'down', 'left', 'left', ...south.slice(6, 15),
      'up', 'up', 'down', 'down', ...south.slice(15),
    ];
    expect(completedRoute(level06, follow(detour))?.id).toBe('inner');
  });
});
