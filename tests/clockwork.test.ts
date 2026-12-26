import { describe, expect, it } from 'vitest';
import { createInitialState, rewindTo, step, undo } from '../src/core/engine';
import { bridgeAxis, getFarGhost, getGhost, getPlayer, turnsUntilRotation } from '../src/core/rules';
import type { Direction, GameState } from '../src/core/types';
import { level01 } from '../src/levels/level01';
import { defineLevel } from '../src/levels/schema';
import { Actors } from '../src/scene/actors';
import { buildBoard } from '../src/scene/board';
import { disposeObject } from '../src/scene/helpers';
import { getTheme } from '../src/scene/themes';

const level = defineLevel({
  ...level01,
  id: 'test-folded-bridge',
  theme: 'clockwork-abyss',
  echoTrail: true,
  map: [
    '########',
    '#SP..###',
    '####++.#',
    '######+#',
    '######E#',
    '########',
  ],
  mechanics: {
    allowWait: false, dualEcho: true, rotatingBridges: true, instantGates: [], exit: { tile: 'E' },
  },
});
const route: Direction[] = ['right', 'right', 'left', 'right', 'right', 'down', 'right', 'right', 'down', 'down'];

describe('三维折桥', () => {
  it('下一步转桥才出现新朝向虚影，所有桥同步旋转，撞墙不重播，撤销和回溯恢复桥向', () => {
    const board = buildBoard(level, getTheme(level.theme));
    const decks = board.group.getObjectsByProperty('name', 'bridge-deck');
    const previews = board.group.getObjectsByProperty('name', 'bridge-preview');
    expect(decks).toHaveLength(3);
    expect(previews).toHaveLength(3);
    function render(state: GameState) {
      board.sync(state, level, true);
      board.update(state, level, 0, 1);
      const horizontal = bridgeAxis(state, level) === 'horizontal';
      for (const deck of decks) {
        expect(Math.abs(Math.sin(deck.rotation.y))).toBeCloseTo(horizontal ? 1 : 0);
      }
      for (const preview of previews) {
        expect(preview.visible).toBe(turnsUntilRotation(state, level) === 1);
        if (preview.visible) {
          expect(Math.abs(Math.sin(preview.rotation.y))).toBeCloseTo(horizontal ? 0 : 1);
        }
      }
    }
    let state = createInitialState(level);
    render(state);
    for (const [i, dir] of route.entries()) {
      const next = step(state, dir, level);
      expect(next.moved).toBe(true);
      state = next.state;
      if (i === 3) {
        board.sync(state, level, true);
        board.update(state, level, 0, 0.13);
        expect(decks[0].rotation.y).toBeLessThan(0);
        expect(decks[0].rotation.y).toBeGreaterThan(-Math.PI / 2);
        const bump = step(state, 'up', level);
        expect(bump.moved).toBe(false);
        board.sync(bump.state, level, true);
        board.update(state, level, 0, 0.18);
        expect(decks[0].rotation.y).toBeCloseTo(-Math.PI / 2);
      }
      render(state);
    }
    expect(state.won).toBe(true);
    render(undo(state));
    render(undo(undo(state)));
    render(rewindTo(state, 3));
    disposeObject(board.group);
  });

  it.each([true, false])('连续输入时按最新桥向落位，关闭动画时立即落位，动画 %s', motion => {
    const board = buildBoard(level, getTheme(level.theme), motion);
    let state = createInitialState(level);
    board.sync(state, level, false);
    for (const dir of route.slice(0, 7)) {
      state = step(state, dir, level).state;
      board.sync(state, level, true);
      board.update(state, level, 0, 0.02);
    }
    if (motion) board.update(state, level, 0, 1);
    expect(bridgeAxis(state, level)).toBe('horizontal');
    const deck = board.group.getObjectByName('bridge-deck')!;
    expect(Math.abs(Math.sin(deck.rotation.y))).toBeCloseTo(1);
    board.sync(createInitialState(level), level, false);
    board.update(state, level, 0, 0);
    expect(deck.rotation.y).toBeCloseTo(0);
    disposeObject(board.group);
  });

  it('两只影子分别出场，重复折返时蓝影与玩家同格错开，撤销后蓝影消失', () => {
    const actors = new Actors(0, true);
    let state = createInitialState(level);
    const near = actors.group.getObjectByName('near-echo')!;
    const far = actors.group.getObjectByName('far-echo')!;
    const player = actors.group.getObjectByName('player')!;
    for (let i = 0; i < 6; i++) {
      state = step(state, i % 2 ? 'left' : 'right', level).state;
      actors.sync(state, level, false);
      actors.update(0, 0);
      expect(near.visible).toBe(Boolean(getGhost(state, level)));
      expect(far.visible).toBe(Boolean(getFarGhost(state, level)));
    }
    expect(getFarGhost(state, level)).toEqual(getPlayer(state));
    expect(far.position.x).toBeLessThan(player.position.x);
    expect(near.position.x).toBe(getGhost(state, level)!.x);
    actors.sync(undo(state), level, false);
    expect(far.visible).toBe(false);
    disposeObject(actors.group);
  });
});
