import { describe, expect, it } from 'vitest';
import { createInitialState, reset, rewindTo, step, undo } from '../src/core/engine';
import { getGhost } from '../src/core/rules';
import type { Direction } from '../src/core/types';
import { levels } from '../src/levels';
import { level06 } from '../src/levels/level06';
import { echoTrail } from '../src/ui/echoTrail';

const south = level06.verifiedRoute;
const north: readonly Direction[] = [
  ...south.slice(0, 15),
  'up', 'up', 'up', 'up', 'up', 'left', 'left', 'left',
  'down', 'down', 'right', 'down', 'down', 'left', 'down', 'down',
  ...south.slice(27),
];

function play(moves: readonly Direction[]) {
  const states = [createInitialState(level06)];
  for (const move of moves) {
    const result = step(states.at(-1)!, move, level06);
    expect(result.moved).toBe(true);
    states.push(result.state);
  }
  return states;
}

describe('第六关右岸轨迹', () => {
  it('影子出现前按实际剩余步数倒数，折返时同一格保留两个步号', () => {
    const [start, first, back, again] = play(['up', 'down', 'up']);
    const origin = { x: 19, y: 3 };
    const above = { x: 19, y: 2 };
    expect(echoTrail(start, level06)).toEqual({ past: [], upcoming: [{ point: origin, steps: [3] }] });
    expect(echoTrail(first, level06).upcoming).toEqual([
      { point: origin, steps: [2] }, { point: above, steps: [3] },
    ]);
    expect(echoTrail(back, level06).upcoming).toEqual([
      { point: origin, steps: [1, 3] }, { point: above, steps: [2] },
    ]);
    expect(getGhost(again, level06)).toEqual(origin);
    expect(echoTrail(again, level06)).toEqual({
      past: [], upcoming: [{ point: above, steps: [1, 3] }, { point: origin, steps: [2] }],
    });
  });

  it.each([{ name: '南廊', moves: south }, { name: '北廊', moves: north }])(
    '$name 的历史、下一至三步预告与每回合实际落点一致，通关后不再预告',
    ({ moves }) => {
      const states = play(moves);
      const actual = states.map(state => getGhost(state, level06));
      states.forEach((state, turn) => {
        const { past, upcoming } = echoTrail(state, level06);
        expect(past).toEqual(actual.slice(0, turn).filter(Boolean));
        for (let n = 1; n <= 3 && turn + n < states.length; n++) {
          const visit = upcoming.find(item => item.steps.includes(n));
          expect(visit?.point ?? null).toEqual(actual[turn + n]);
        }
      });
      const won = states.at(-1)!;
      expect(won.won).toBe(true);
      expect(echoTrail(won, level06).upcoming).toEqual([]);
    },
  );

  it('撞墙不消耗预告，撤销和回溯恢复开关上的数字，重开清除旧轨迹', () => {
    const states = play(south);
    const before = echoTrail(states[12], level06);
    const { C, B } = level06.positions.markers;
    expect(before.upcoming.slice(0, 2)).toEqual([{ point: C, steps: [1] }, { point: B, steps: [2] }]);
    const blocked = step(states[8], 'right', level06);
    expect(blocked.event).toBe('wall-blocked');
    expect(echoTrail(blocked.state, level06)).toEqual(echoTrail(states[8], level06));
    expect(echoTrail(undo(states[13]), level06)).toEqual(before);
    expect(echoTrail(rewindTo(states.at(-1)!, 12), level06)).toEqual(before);
    expect(echoTrail(reset(level06), level06)).toEqual(echoTrail(states[0], level06));
  });

  it('其他关卡不显示轨迹', () => {
    for (const level of levels) {
      if (level === level06) continue;
      const state = level.verifiedRoute.slice(0, 5).reduce(
        (previous, move) => step(previous, move, level).state, createInitialState(level),
      );
      expect(echoTrail(state, level)).toEqual({ past: [], upcoming: [] });
    }
  });
});
