import { describe, expect, it } from 'vitest';
import { createInitialState, reset, rewindTo, step, undo } from '../src/core/engine';
import {
  bridgeAxis, getFarGhost, getGhost, getNextFarGhost, getNextGhost, getPlayer, getStateKey,
  getTile, pointsEqual, turnsUntilRotation,
} from '../src/core/rules';
import type { GameState } from '../src/core/types';
import { levels } from '../src/levels';
import { level01 } from '../src/levels/level01';
import { defineLevel } from '../src/levels/schema';
import { echoSegments, echoTrail } from '../src/ui/echoTrail';
import { feedbackForEvent } from '../src/ui/feedback';
import { bridgeBadge, getMechanisms, getMechanismState, mechanismKey } from '../src/ui/mechanisms';

const bridge = defineLevel({
  ...level01, map: ['SP..+E', '...+##'], echoTrail: true,
  mechanics: { dualEcho: true, rotatingBridges: true, instantGates: [], allowWait: false, exit: { tile: 'E' } },
});

describe('同一条路径上的两只影子', () => {
  it('双影需要各自的触点，转桥关必须有踏板和桥', () => {
    const mechanics = { ...bridge.mechanics, dualEcho: false };
    expect(() => defineLevel({ ...bridge, mechanics })).toThrow(/旋转桥/);
    expect(() => defineLevel({ ...bridge, map: ['SP.E'] })).toThrow(/旋转桥/);
    expect(() => defineLevel({ ...bridge, map: ['S+.E'] })).toThrow(/旋转桥/);
    const gates = [{ ...level01.mechanics.instantGates[0], farSwitch: 'A' }];
    expect(() => defineLevel({
      ...level01, mechanics: { ...level01.mechanics, dualEcho: true, instantGates: gates },
    })).toThrow(/蓝影/);
    const old = level01.verifiedRoute.reduce((s, d) => step(s, d, level01).state, createInitialState(level01));
    expect(getFarGhost(old, level01)).toBeNull();
    expect(getNextFarGhost(old, level01)).toBeNull();
    expect(echoTrail(old, level01, true).upcoming).toEqual([]);
  });

  it('折返时两种颜色各自合并重复步号，蓝影在第六步出现，撞墙和回退都不丢预告', () => {
    let state = createInitialState(bridge);
    for (let i = 0; i < 5; i++) state = step(state, i % 2 ? 'left' : 'right', bridge).state;
    const start = bridge.positions.start;
    const pad = { x: 1, y: 0 };
    expect(echoTrail(state, bridge).upcoming).toEqual([
      { point: pad, steps: [1, 3] }, { point: start, steps: [2] },
    ]);
    expect(echoTrail(state, bridge, true).upcoming).toEqual([
      { point: start, steps: [1, 3] }, { point: pad, steps: [2] },
    ]);
    expect(getFarGhost(state, bridge)).toBeNull();
    expect(getNextFarGhost(state, bridge)).toEqual(start);
    expect(step(state, 'up', bridge).state).toBe(state);
    const sixth = step(state, 'left', bridge);
    expect(sixth.event).toBe('far-ghost-appeared');
    expect(getFarGhost(sixth.state, bridge)).toEqual(getPlayer(sixth.state));
    expect(undo(sixth.state)).toEqual(state);
  });

  it('按落脚那一步的桥向判定，可以从旋转后的桥面离开，撞桥不触发转向', () => {
    let state = createInitialState(bridge);
    for (const count of [3, 2, 1]) {
      state = step(state, 'right', bridge).state;
      expect(bridgeAxis(state, bridge)).toBe('vertical');
      expect(turnsUntilRotation(state, bridge)).toBe(count);
    }
    const blocked = step(state, 'down', bridge);
    expect(blocked.event).toBe('bridge-blocked');
    expect(blocked.state).toBe(state);
    expect(feedbackForEvent(blocked, state, bridge).message).toContain('左右');
    const onBridge = step(state, 'right', bridge).state;
    expect(bridgeAxis(onBridge, bridge)).toBe('horizontal');
    expect(turnsUntilRotation(onBridge, bridge)).toBe(3);
    expect(undo(onBridge)).toEqual(state);
    expect(step(onBridge, 'right', bridge).state.won).toBe(true);
    let delayed = createInitialState(bridge);
    for (const move of ['down', 'right', 'right', 'up', 'right'] as const) delayed = step(delayed, move, bridge).state;
    expect(getPlayer(delayed)).toEqual(getPlayer(state));
    expect(getStateKey(delayed, bridge)).not.toBe(getStateKey(state, bridge));
    expect(bridgeBadge(state, bridge)).toEqual({ x: 4, y: 0 });
    expect(step(delayed, 'down', bridge).moved).toBe(true);
    expect(step(delayed, 'right', bridge).moved).toBe(false);
  });

  for (const level of levels.filter(l => l.mechanics.dualEcho)) {
    it(`${level.id} 每步预告与两次重演、开关和桥面实际方向一致`, () => {
      const states: GameState[] = [createInitialState(level)];
      for (const dir of level.verifiedRoute) states.push(step(states.at(-1)!, dir, level).state);
      const last = states.at(-1)!;
      const { pads, gates, door } = getMechanisms(level);
      expect(last.won).toBe(true);
      expect(mechanismKey(level)).toContain('蓝影');
      for (const lock of [...gates.values(), ...(door ? [door] : [])]) {
        if (lock.farSwitch) expect(pads.get(lock.farSwitch)).toMatchObject({ role: 'far', color: lock.color });
      }
      let horizontal = false;
      for (const [turn, state] of states.entries()) {
        const purple = state.path[turn - 3] ?? null;
        const blue = state.path[turn - 6] ?? null;
        expect(getGhost(state, level)).toEqual(purple);
        expect(getFarGhost(state, level)).toEqual(blue);
        expect(getNextGhost(state, level)).toEqual(state.path[turn - 2] ?? null);
        expect(getNextFarGhost(state, level)).toEqual(state.path[turn - 5] ?? null);
        const occupied = getMechanismState(level, state, false);
        for (const [tile, pad] of pads) {
          const actor = pad.role === 'far' ? blue : pad.role === 'ghost' ? purple : getPlayer(state);
          expect(occupied.pressed.has(tile)).toBe(pointsEqual(actor, level.positions.markers[tile]));
        }
        for (const far of [false, true]) {
          const trail = echoTrail(state, level, far);
          const queue = trail.upcoming.flatMap(visit => visit.steps).sort();
          expect(queue).toEqual(state.won ? [] : [1, 2, 3].filter(n => turn + n >= (far ? 6 : 3)));
          for (const visit of trail.upcoming) {
            for (const n of visit.steps) expect(visit.point).toEqual(last.path[turn + n - (far ? 6 : 3)]);
          }
          for (const { points } of echoSegments(state, level, trail, far)) {
            for (let i = 1; i < points.length; i++) {
              expect(Math.abs(points[i].x - points[i - 1].x) + Math.abs(points[i].y - points[i - 1].y)).toBe(1);
            }
          }
          if (!state.won) expect(echoTrail(rewindTo(last, turn), level, far)).toEqual(trail);
        }
        if (level.mechanics.rotatingBridges) {
          for (const actor of [purple, blue]) {
            if (actor && getTile(level, actor) === 'P') horizontal = !horizontal;
          }
          const current = horizontal ? 'horizontal' : 'vertical';
          expect(bridgeAxis(state, level)).toBe(current);
          for (let i = 1; i <= 3 && i <= turn; i++) expect(bridgeAxis(states[turn - i], level, i)).toBe(current);
          if (turn >= 3) {
            const prior = states[turn - 3];
            const changed = [1, 2, 3].find(n => bridgeAxis(states[turn - 3 + n], level) !== bridgeAxis(prior, level));
            expect(turnsUntilRotation(prior, level)).toBe(changed ?? null);
          }
        }
      }
      expect(reset(level)).toEqual(states[0]);
    });
  }
});
