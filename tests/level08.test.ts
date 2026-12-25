import { describe, expect, it } from 'vitest';
import { findLatestLiveTurn } from '../src/core/deadlock';
import { createInitialState, rewindTo, step, undo } from '../src/core/engine';
import {
  echoPosition, getGhost, getNextGhost, getPlayer, getStateKey, getTurn, isSealLit, nextBeat,
} from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction } from '../src/core/types';
import { level08 } from '../src/levels/level08';
import { defineLevel } from '../src/levels/schema';
import { completedRoute } from '../src/ui/routes';

const { markers } = level08.positions;
const north = level08.verifiedRoute;
const east: readonly Direction[] = [
  'up', 'up', 'right', 'right', 'right', 'left', 'right', 'left', 'up', 'up', 'right',
  ...north.slice(23, 51), // Turn east, then return past the unlit northern star.
  ...north.slice(9, 15),
  'left', 'up', 'up', 'down', 'down', 'left', 'left', 'down', 'down', 'down', 'right', 'down',
  ...north.slice(51),
];

function follow(moves: readonly Direction[]) {
  return moves.reduce((state, direction) => {
    const result = step(state, direction, level08);
    expect(result.moved, `第 ${getTurn(state) + 1} 步 ${direction}`).toBe(true);
    return result.state;
  }, createInitialState(level08));
}

describe('第八关 转角星盘', () => {
  it('左院顺时针转到右院，右院能逆转回原格，三步后上变右、右变下', () => {
    for (let y = 1; y <= 11; y++) {
      for (let x = 1; x <= 11; x++) {
        const rotated = echoPosition({ x, y }, level08);
        expect(rotated).toEqual({ x: 24 - y, y: x });
        expect(echoPosition(rotated, level08)).toEqual({ x, y });
      }
    }
    const state = follow(east.slice(0, 6));
    expect(getGhost(rewindTo(state, 3), level08)).toEqual({ x: 13, y: 1 });
    expect(getGhost(rewindTo(state, 4), level08)).toEqual({ x: 14, y: 1 });
    expect(getNextGhost(rewindTo(state, 5), level08)).toEqual({ x: 15, y: 2 });
    expect(getGhost(state, level08)).toEqual({ x: 15, y: 2 });
  });

  it('拒绝错位的墙、非方形庭院及镜像与旋转叠加', () => {
    const map = [...level08.map];
    map[1] = '##' + map[1].slice(2);
    expect(() => defineLevel({ ...level08, map })).toThrow(/90°/);
    expect(() => defineLevel({ ...level08, map: level08.map.slice(0, -1) })).toThrow(/方形/);
    expect(() => defineLevel({ ...level08, mechanics: { ...level08.mechanics, mirror: true } })).toThrow(/同时/);
  });

  it('第 12 步同到 G，走法决定下一步是开 H 还是开 I', () => {
    const upFirst = follow(north.slice(0, 12));
    const rightFirst = follow([...north.slice(0, 9), 'right', 'up', 'right']);
    for (const state of [upFirst, rightFirst]) {
      expect(getPlayer(state)).toEqual(markers.G);
      expect(getGhost(state, level08)).toEqual(markers.A);
    }
    expect(step(upFirst, 'up', level08).gate?.tile).toBe('H');
    expect(step(upFirst, 'right', level08).event).toBe('echo-gate-blocked');
    expect(step(rightFirst, 'right', level08).gate?.tile).toBe('I');
    expect(step(rightFirst, 'up', level08).event).toBe('echo-gate-blocked');
  });

  it('过早进入东门会错过光闸，回溯后可以换方向点亮北星', () => {
    const earlyEast = follow([...north.slice(0, 9), 'right', 'up', 'right', 'right']);
    expect(getPlayer(earlyEast)).toEqual(markers.I);
    expect(step(earlyEast, 'right', level08).event).toBe('pulse-blocked');
    const liveTurn = findLatestLiveTurn(earlyEast, level08);
    expect(liveTurn).toBe(12);
    const atGate = rewindTo(earlyEast, liveTurn!);
    const beforeTurn = undo(undo(undo(atGate)));
    const corrected = north.slice(9, 15).reduce((state, move) => step(state, move, level08).state, beforeTurn);
    expect(corrected.firstSeal).toEqual({ tile: 'F', turn: 15 });
    expect(findLatestLiveTurn(corrected, level08)).toBeNull();
  });

  it.each([
    { id: 'north', route: north, turns: 66, first: 'F', second: 'L', lit: 15, opened: 29 },
    { id: 'east', route: east, turns: 72, first: 'L', second: 'F', lit: 17, opened: 45 },
  ])('$id 线 $turns 步通关，双星各需一次同步，撤销和回溯恢复对应阶段', ({
    id, route, turns, first, second, lit, opened,
  }) => {
    const won = follow(route);
    expect(won.won).toBe(true);
    expect(getTurn(won)).toBe(turns);
    expect(completedRoute(level08, won)?.id).toBe(id);
    expect(won.firstSeal).toEqual({ tile: first, turn: lit });
    expect(won.doorUnlockedAt).toBe(opened);
    for (const [turn, target] of [[lit, first], [opened, second], [turns - 9, 'J']] as const) {
      expect(won.path[turn]).toEqual(markers[target]);
      expect(getGhost(rewindTo(won, turn), level08)).toEqual(markers.K);
    }
    const unlocked = rewindTo(won, opened);
    const one = undo(unlocked);
    expect(one.doorUnlockedAt).toBeNull();
    expect(isSealLit(one, first)).toBe(true);
    expect(isSealLit(one, second)).toBe(false);
    expect(step(one, route[opened - 1], level08).state).toEqual(unlocked);
    expect(undo(rewindTo(won, lit)).firstSeal).toBeUndefined();
  });

  it('未同步路过 F 不亮，影子和节拍相同也必须区分已经点亮的星', () => {
    const passing = follow(east.slice(0, 31));
    expect(getPlayer(passing)).toEqual(markers.F);
    expect(getGhost(passing, level08)).not.toEqual(markers.K);
    expect(isSealLit(passing, 'F')).toBe(false);
    expect(passing.doorUnlockedAt).toBeNull();
    const a = follow(north.slice(0, 18));
    const b = follow([...east.slice(0, 31), 'left', 'right', 'left', 'left', 'left']);
    expect(a.path.slice(-3)).toEqual(b.path.slice(-3));
    expect(nextBeat(a)).toBe(nextBeat(b));
    expect(getStateKey(a, level08)).not.toBe(getStateKey(b, level08));
  });

  it('两次同步北星仍不能开 D', () => {
    const loop = east.slice(45, 57);
    const twice: Direction[] = [...north.slice(0, 15), ...loop, ...north.slice(9, 15)];
    const repeated = follow(twice);
    expect(step(undo(repeated), 'up', level08).event).toBe('moved');
    expect(getGhost(repeated, level08)).toEqual(markers.K);
    expect(getPlayer(repeated)).toEqual(markers.F);
    expect(repeated.firstSeal).toEqual({ tile: 'F', turn: 15 });
    expect(isSealLit(repeated, 'L')).toBe(false);
    const beforeDoor = follow([...twice, ...loop, ...north.slice(51, 55)]);
    expect(step(beforeDoor, 'down', level08).event).toBe('exit-door-blocked');
  });

  it('禁用旋转无解，去除光闸能从 66 缩短到 64 步', () => {
    const variant = (rules: { rotate?: boolean; pulse?: boolean }) =>
      findShortestSolution({ ...level08, mechanics: { ...level08.mechanics, ...rules } });
    expect(variant({ rotate: false })).toBeNull();
    expect(variant({ pulse: false })?.turns).toBe(64);
    expect(findShortestSolution(level08)?.turns).toBe(66);
  });
});
