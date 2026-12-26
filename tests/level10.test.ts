import { describe, expect, it } from 'vitest';
import { findLatestLiveTurn } from '../src/core/deadlock';
import { createInitialState, rewindTo, step, undo } from '../src/core/engine';
import {
  bridgeAxis, directions, getFarGhost, getGhost, getPlayer, getStateKey, getTile, getTurn,
  isCollapsed, pointsEqual, turnsUntilRotation,
} from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction } from '../src/core/types';
import { level10 } from '../src/levels/level10';
import { completedRoute } from '../src/ui/routes';

const { markers } = level10.positions;
const east = level10.verifiedRoute;
const south: readonly Direction[] = [
  ...east.slice(0, 57),
  'down', 'down', 'right', 'right', 'right', 'up', 'down', // 断板 → P → 同一块断板
  'right', 'right', 'right', 'right', 'up', 'up', 'up', 'left', 'up', 'up', 'up',
  ...east.slice(71),
];

function follow(route: readonly Direction[]) {
  return route.reduce((state, dir) => {
    const result = step(state, dir, level10);
    expect(result.moved, `第 ${getTurn(state) + 1} 步 ${dir}`).toBe(true);
    return result.state;
  }, createInitialState(level10));
}

describe('第十关 回声之桥', () => {
  it('西侧同一格出发，单踩会被挡，重踩后能连续走过竖桥和横桥', () => {
    const once = follow([...east.slice(0, 20), 'right', 'right']);
    const twice = follow(east.slice(0, 24));
    expect(getPlayer(once)).toEqual(getPlayer(twice));
    expect(turnsUntilRotation(once, level10)).toBe(1);
    expect(step(once, 'up', level10)).toEqual({ state: once, moved: false, event: 'bridge-blocked' });
    expect(getStateKey(once, level10)).not.toBe(getStateKey(twice, level10));
    const across = follow(east.slice(0, 28));
    const axes = [23, 24, 25, 26, 27, 28].map(t => bridgeAxis(rewindTo(across, t), level10));
    expect(axes).toEqual(['horizontal', 'horizontal', 'vertical', 'horizontal', 'horizontal', 'vertical']);
    expect(rewindTo(across, 24)).toEqual(twice);
    expect(undo(rewindTo(across, 26))).toEqual(rewindTo(across, 25));
  });

  it('允许任意绕路，仅禁止在两步内重踩西侧 P，整关无解', () => {
    const pivot = { x: 2, y: 5 };
    const queue = [createInitialState(level10)];
    const seen = new Set([getStateKey(queue[0], level10)]);
    for (const state of queue) {
      for (const direction of directions) {
        const next = step(state, direction, level10);
        if (!next.moved) continue;
        if (pointsEqual(getPlayer(next.state), pivot) && pointsEqual(state.path.at(-2), pivot)) continue;
        expect(next.state.won).toBe(false);
        const key = getStateKey(next.state, level10);
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push(next.state);
      }
    }
  });

  it('北边能过桥也可能错过蓝影，回溯后可重新同步', () => {
    const missed = follow([...east.slice(0, 33), 'down', 'right', 'down', 'up', 'up', 'right', 'right', 'right']);
    expect(getPlayer(missed)).toEqual(markers.F);
    expect(getGhost(missed, level10)).toEqual(markers.B);
    expect(getFarGhost(missed, level10)).not.toEqual(markers.A);
    expect(missed.doorUnlockedAt).toBeNull();
    const live = findLatestLiveTurn(missed, level10);
    expect(live).not.toBeNull();
    const recovered = rewindTo(missed, live!);
    expect(findLatestLiveTurn(recovered, level10)).toBeNull();
    const synced = follow(east.slice(0, 39));
    expect(getFarGhost(synced, level10)).toEqual(markers.A);
    expect(getGhost(synced, level10)).toEqual(markers.B);
    expect(synced.doorUnlockedAt).toBe(39);
    expect(undo(synced).doorUnlockedAt).toBeNull();
  });

  it('中央两块 P 分别触发两次，五格连续桥按落脚时的朝向通行', () => {
    const state = follow(east.slice(0, 57));
    expect(state.path[49]).not.toEqual(state.path[51]);
    for (const t of [49, 51]) expect(getTile(level10, state.path[t])).toBe('P');
    const axes = [53, 54, 55, 56, 57].map(t => {
      expect(getTile(level10, state.path[t])).toBe('+');
      return bridgeAxis(rewindTo(state, t), level10);
    });
    expect(axes).toEqual(['horizontal', 'vertical', 'horizontal', 'horizontal', 'vertical']);
  });

  it.each([
    { id: 'fold', route: east, length: 79, closeY: 12 },
    { id: 'rim', route: south, length: 83, closeY: 9 },
  ])('$id 线最短 $length 步，分别封住另一条路线仍能同步进入 G', ({ id, route, length, closeY }) => {
    const map = level10.map.map((row, y) => y === closeY ? row.slice(0, 17) + '#' + row.slice(18) : row);
    expect(findShortestSolution({ ...level10, map })?.turns).toBe(length);
    const won = follow(route);
    expect(getTurn(won)).toBe(length);
    expect(won.won).toBe(true);
    expect(completedRoute(level10, won)?.id).toBe(id);
    const gate = rewindTo(won, length - 2);
    expect(getPlayer(gate)).toEqual(markers.G);
    expect(getGhost(gate, level10)).toEqual(markers.C);
    expect(getFarGhost(gate, level10)).toEqual(markers.X);
    if (id === 'rim') {
      const [floor] = level10.fragile;
      expect(won.path[62]).toEqual(floor);
      expect(won.path[64]).toEqual(floor);
      expect(isCollapsed(rewindTo(won, 64), level10, floor)).toBe(false);
      expect(isCollapsed(rewindTo(won, 65), level10, floor)).toBe(true);
    }
  });
});
