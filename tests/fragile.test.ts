import { describe, expect, it } from 'vitest';
import { createInitialState, rewindTo, step, undo } from '../src/core/engine';
import { fragileCountdown } from '../src/core/fragile';
import { getNextGhost, isCollapsed, isFragileTile, pointsEqual } from '../src/core/rules';
import type { GameState } from '../src/core/types';
import { level03 } from '../src/levels/level03';
import { level04 } from '../src/levels/level04';
import { buildBoard } from '../src/scene/board';
import { disposeObject } from '../src/scene/helpers';
import { getTheme } from '../src/scene/themes';

const entry = { x: 7, y: 2 };
const remaining = (state: GameState) => fragileCountdown(state, level03, entry);

describe('裂纹倒计时', () => {
  it.each([level03, level04])('$title 每块地板独立倒计时，最后一拍与影子落脚预告一致', (level) => {
    let state = createInitialState(level);
    const firstVisits = new Map<string, number>();
    for (const [i, dir] of level.verifiedRoute.entries()) {
      state = step(state, dir, level).state;
      const here = state.path[i + 1];
      if (isFragileTile(level, here)) {
        const key = `${here.x},${here.y}`;
        if (!firstVisits.has(key)) firstVisits.set(key, i + 1);
      }
      for (const tile of level.fragile) {
        const first = firstVisits.get(`${tile.x},${tile.y}`);
        const count = fragileCountdown(state, level, tile);
        expect(count).toBe(first === undefined ? null : Math.max(0, first + level.delay - (i + 1)));
        expect(count === 0).toBe(isCollapsed(state, level, tile));
        if (count === 1) expect(getNextGhost(state, level)).toEqual(tile);
      }
    }
    expect(firstVisits.size).toBeGreaterThan(0);
    expect(state.won).toBe(true);
  });

  it('撞墙不扣拍，反复踩同一格不重新计时，撤销与回溯按最早一次访问恢复', () => {
    const start = createInitialState(level03);
    const onBridge = step(start, 'down', level03).state;
    const blocked = step(onBridge, 'left', level03);
    expect(blocked.moved).toBe(false);
    expect(remaining(blocked.state)).toBe(3);
    const crossed = step(onBridge, 'down', level03).state;
    const doubled = step(crossed, 'up', level03).state;
    const back = step(doubled, 'down', level03).state;
    expect([start, onBridge, crossed, doubled, back].map(remaining)).toEqual([null, 3, 2, 1, 0]);
    expect(remaining(undo(back))).toBe(1);
    expect(remaining(rewindTo(back, 1))).toBe(3);
    expect(remaining(rewindTo(back, 0))).toBeNull();
    expect(fragileCountdown(back, level03, level03.positions.start)).toBeNull();
  });

  it('三维场景的光点随步数熄灭，裂纹逐步扩大，塌陷后撤销能还原', () => {
    const board = buildBoard(level03, getTheme(level03.theme));
    const slab = board.group.children.find(({ position }) =>
      pointsEqual({ x: position.x, y: position.z }, entry),
    )!;
    const counter = slab.getObjectByName('fragile-countdown')!;
    const crack = slab.getObjectByName('fragile-crack')!;
    const render = (state: GameState) => {
      board.sync(state, level03, true);
      board.update(state, level03, 2, 1);
      return counter.visible ? counter.children.filter((dot) => dot.visible).length : 0;
    };
    let state = createInitialState(level03);
    expect(render(state)).toBe(0);
    const initial = crack.scale.x;
    for (const [i, direction] of level03.verifiedRoute.slice(0, 3).entries()) {
      const previous = crack.scale.x;
      state = step(state, direction, level03).state;
      expect(render(state)).toBe(3 - i);
      expect(crack.scale.x).toBeGreaterThan(previous);
    }
    const collapsed = step(state, level03.verifiedRoute[3], level03).state;
    expect(render(collapsed)).toBe(0);
    expect(crack.parent?.visible).toBe(false);
    expect(render(undo(collapsed))).toBe(1);
    expect(crack.parent?.visible).toBe(true);
    expect(render(rewindTo(collapsed, 0))).toBe(0);
    expect(crack.scale.x).toBe(initial);
    disposeObject(board.group);
  });
});
