import { describe, expect, it } from 'vitest';
import { createInitialState, reset, step, undo } from '../src/core/engine';
import { getGhost, getPlayer, getTurn, isInstantGateReady } from '../src/core/rules';
import { findShortestSolution } from '../src/core/solver';
import type { Direction, GameState } from '../src/core/types';
import { level02 } from '../src/levels/level02';
import { feedbackForEvent } from '../src/ui/feedback';

function follow(route: readonly Direction[], initial = createInitialState(level02)): GameState {
  return route.reduce((state, direction) => {
    const result = step(state, direction, level02);
    expect(result.moved).toBe(true);
    return result.state;
  }, initial);
}

const route = level02.verifiedRoute;
const atA = follow(route.slice(0, 8));
const { markers } = level02.positions;

describe('第二关 交错的脚步', () => {
  it('三组开关到门都隔三格，不能靠在门前折返两步过关', () => {
    for (const { tile, ghostSwitch } of level02.mechanics.instantGates) {
      const gate = markers[tile];
      const pad = markers[ghostSwitch];
      expect(Math.abs(gate.x - pad.x) + Math.abs(gate.y - pad.y)).toBe(level02.delay);
    }
  });

  it('内圈连续穿 G、H，影子在对应回合依次重演 A、C', () => {
    const before = follow(['down', 'right'], atA);
    expect(getGhost(before, level02)).not.toEqual(markers.A);
    expect(isInstantGateReady(before, level02, 'G')).toBe(true);
    const g = step(before, 'right', level02);
    expect(g.gate).toEqual({ tile: 'G', ghostSwitch: 'A' });
    expect(getGhost(g.state, level02)).toEqual(markers.A);
    expect(isInstantGateReady(g.state, level02, 'H')).toBe(true);
    const h = step(g.state, 'right', level02);
    expect(h.event).toBe('echo-gate-passed');
    expect(getGhost(h.state, level02)).toEqual(markers.C);
    expect(getPlayer(h.state)).toEqual(markers.H);
    const won = follow(route.slice(12), h.state);
    expect(won.won).toBe(true);
    expect(won.doorUnlockedAt).toBeNull();
    expect(getTurn(won)).toBe(19);
  });

  it('外圈从另一个方向进 G，影子隔两步踩 B 后才可过 I', () => {
    const atG = follow(['right', 'right', 'down'], atA);
    expect(getPlayer(atG)).toEqual(markers.G);
    expect(getGhost(atG, level02)).toEqual(markers.A);
    expect(isInstantGateReady(atG, level02, 'I')).toBe(false);
    const beforeI = follow(['down'], atG);
    expect(isInstantGateReady(beforeI, level02, 'I')).toBe(true);
    const atI = follow(['down'], beforeI);
    expect(getPlayer(atI)).toEqual(markers.I);
    expect(getGhost(atI, level02)).toEqual(markers.B);
    const won = follow(['right', 'right', 'right', 'right', 'right', 'up', 'up', 'up', 'up', 'up'], atI);
    expect(won.won).toBe(true);
    expect(getTurn(won)).toBe(23);
  });

  it('从 B 进 G 后试图走 H，阻挡不消耗回合，可以改走 I', () => {
    const atG = follow(['right', 'right', 'down'], atA);
    const blocked = step(atG, 'right', level02);
    expect(blocked.gate).toEqual({ tile: 'H', ghostSwitch: 'C' });
    expect(blocked.event).toBe('echo-gate-blocked');
    expect(blocked.moved).toBe(false);
    expect(blocked.state).toBe(atG);
    expect(getTurn(blocked.state)).toBe(11);
    expect(feedbackForEvent(blocked, blocked.state, level02).message).toContain('撤销');
    expect(getPlayer(follow(['down', 'down'], blocked.state))).toEqual(markers.I);
  });

  it('只记下 A 也能过 G，但两条后续路线都会受阻', () => {
    const atG = follow(['right', 'down', 'right'], atA);
    expect(getPlayer(atG)).toEqual(markers.G);
    expect(step(atG, 'right', level02).event).toBe('echo-gate-blocked');
    const beforeI = follow(['down'], atG);
    expect(step(beforeI, 'down', level02).event).toBe('echo-gate-blocked');
  });

  it('撤销恢复过门前的脚步，重开清空历史', () => {
    const before = follow(route.slice(0, 11));
    const after = follow(['right'], before);
    expect(undo(after)).toEqual(before);
    expect(getGhost(reset(level02), level02)).toBeNull();
    expect(reset(level02)).toEqual(createInitialState(level02));
  });

  it('两条路线都可独立通关，最短分别为 19 步与 23 步', () => {
    for (const [closed, turns] of [['I', 19], ['H', 23]] as const) {
      const map = level02.map.map((row) => row.replace(closed, '#'));
      expect(findShortestSolution({ ...level02, map })?.turns).toBe(turns);
    }
    expect(findShortestSolution(level02, 18)).toBeNull();
    expect(findShortestSolution(level02)?.turns).toBe(19);
  });
});
