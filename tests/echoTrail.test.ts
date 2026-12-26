import { describe, expect, it } from 'vitest';
import { createInitialState, reset, rewindTo, step, undo } from '../src/core/engine';
import { getGhost } from '../src/core/rules';
import type { Direction } from '../src/core/types';
import { levels } from '../src/levels';
import { level06 } from '../src/levels/level06';
import { level07 } from '../src/levels/level07';
import { level08 } from '../src/levels/level08';
import type { LevelDefinition } from '../src/levels/schema';
import { echoSegments, echoTrail, usesPreviewRing } from '../src/ui/echoTrail';

function route(arrows: string): Direction[] {
  const names = { '↑': 'up', '↓': 'down', '←': 'left', '→': 'right' } as const;
  return Array.from(arrows, arrow => names[arrow as keyof typeof names]);
}

function play(level: LevelDefinition, moves: readonly Direction[] = level.verifiedRoute) {
  const states = [createInitialState(level)];
  for (const move of moves) {
    const result = step(states.at(-1)!, move, level);
    expect(result.moved).toBe(true);
    states.push(result.state);
  }
  return states;
}

describe('影子轨迹', () => {
  it('影子出现前按实际剩余步数倒数，折返时同一格保留两个步号', () => {
    const [start, first, back, again] = play(level06, ['up', 'down', 'up']);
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
    const future = echoSegments(again, level06, echoTrail(again, level06)).filter(line => !line.history);
    expect(future).toMatchObject([{ points: [origin, above, origin, above] }]);
  });

  it.each([
    ...levels.filter(level => level.number <= 5).map(level => ({
      name: level.title, level, moves: level.verifiedRoute,
    })),
    { name: '南廊', level: level06, moves: level06.verifiedRoute },
    { name: '北廊', level: level06, moves: route('↑↑→→→↓↓↓↓→↓→→→→↑↑↑↑↑←←←↓↓→↓↓←↓↓↑←←←←↓←↓↓↓↓→→') },
    { name: '直穿换镜', level: level07, moves: level07.verifiedRoute },
    { name: '北廊绕行', level: level07, moves: route('↑↑↑↑↑→→↓↓↓→→↓→→→→←→↑↑→→↓↓↓→↓↑↓↓↓↓↓↓↓←←←←↑↑↑↑→→←←←←←←↓↓←↓↓←←') },
    { name: '北星先亮', level: level08, moves: level08.verifiedRoute },
    { name: '东星先亮', level: level08, moves: route('↑↑→→→←→←↑↑→→↑→→→→→→↑↑↑↑↑←←←←↓↓←←←←↓↓↓→↓↑→→↑↑↑←↑↑↓↓←←↓↓↓→↓↑→→↓↓↓↓↓→→→→↑→↑') },
  ])(
    '$name 的历史、下一至三步预告与每回合实际落点一致，通关后不再预告',
    ({ level, moves }) => {
      const states = play(level, moves);
      const actual = states.map(state => getGhost(state, level));
      states.forEach((state, turn) => {
        const trail = echoTrail(state, level);
        const { past, upcoming } = trail;
        expect(past).toEqual(actual.slice(0, turn).filter(Boolean));
        const segments = echoSegments(state, level, trail);
        const history = segments.filter(line => line.history).flatMap(line => line.points);
        expect(history).toEqual(actual.slice(0, turn + 1).filter(Boolean));
        for (const { points } of segments) {
          for (let i = 1; i < points.length; i++) {
            const from = points[i - 1], to = points[i];
            expect(Math.abs(from.x - to.x) + Math.abs(from.y - to.y)).toBe(1);
          }
        }
        const steps = upcoming.flatMap(item => item.steps).sort();
        expect(steps).toEqual(state.won ? [] : [1, 2, 3].filter(n => turn + n >= level.delay));
        for (let n = 1; n <= 3 && turn + n < states.length; n++) {
          const visit = upcoming.find(item => item.steps.includes(n));
          expect(visit?.point ?? null).toEqual(actual[turn + n]);
          if (level === level07 && visit) {
            const index = turn + n - level.delay;
            const axis = state.mirrorTrail![index];
            expect(visit.axis).toBe(axis);
            expect(visit.jump).toBe(index > 0 && axis !== state.mirrorTrail![index - 1]);
          }
        }
      });
      const won = states.at(-1)!;
      expect(won.won).toBe(true);
      expect(echoTrail(won, level).upcoming).toEqual([]);
      expect(echoTrail(reset(level), level)).toEqual(echoTrail(states[0], level));
    },
  );

  it('撞墙不消耗预告，撤销和回溯恢复开关上的数字，重开清除旧轨迹', () => {
    const states = play(level06);
    const before = echoTrail(states[12], level06);
    const { C, B } = level06.positions.markers;
    expect(before.upcoming.slice(0, 2)).toEqual([{ point: C, steps: [1] }, { point: B, steps: [2] }]);
    const blocked = step(states[8], 'right', level06);
    expect(blocked.event).toBe('wall-blocked');
    expect(echoTrail(blocked.state, level06)).toEqual(echoTrail(states[8], level06));
    expect(echoTrail(undo(states[13]), level06)).toEqual(before);
    expect(echoTrail(rewindTo(states.at(-1)!, 12), level06)).toEqual(before);
  });

  it('第七关换镜后旧镜面仍引向 A，新镜面跳至 C 后走到 B', () => {
    const states = play(level07);
    const { A, C, B } = level07.positions.markers;
    const at = (t: number) => echoTrail(states[t], level07).upcoming;
    expect(at(12).slice(1)).toMatchObject([
      { point: A, steps: [2], axis: 'lr', jump: false },
      { point: C, steps: [3], axis: 'ud', jump: true },
    ]);
    expect(at(13)).toMatchObject([
      { point: A, steps: [1], axis: 'lr', jump: false },
      { point: C, steps: [2], axis: 'ud', jump: true },
      { point: B, steps: [3], axis: 'ud', jump: false },
    ]);
    const lines = (t: number) => echoSegments(states[t], level07, echoTrail(states[t], level07));
    expect(lines(13).filter(line => !line.history)).toEqual([
      { axis: 'lr', history: false, points: [{ x: 23, y: 4 }, A] },
      { axis: 'ud', history: false, points: [C, B] },
    ]);
    expect(getGhost(states[14], level07)).toEqual(A);
    expect(at(14)[0]).toMatchObject({ point: C, steps: [1], jump: true });
    expect(getGhost(states[15], level07)).toEqual(C);
    expect(at(15)[0]).toMatchObject({ point: B, steps: [1], jump: false });
    const history = lines(15).filter(line => line.history);
    expect(history.map(line => line.axis)).toEqual(['lr', 'ud']);
    expect(history[0].points.at(-1)).toEqual(A);
    expect(history[1].points).toEqual([C]);
    expect(echoTrail(undo(states[12]), level07).upcoming).toEqual(at(11));
    const blocked = step(states[12], 'left', level07);
    expect(blocked.event).toBe('pulse-blocked');
    expect(echoTrail(blocked.state, level07).upcoming).toEqual(at(12));
  });

  it('第七关回程两次踩同一换镜台会预告两个不同跳点，回溯后仍可辨认', () => {
    const states = play(level07);
    const { K } = level07.positions.markers;
    const twoJumps = echoTrail(states[41], level07);
    expect(twoJumps.upcoming).toMatchObject([
      { point: { x: 22, y: 5 }, steps: [1], axis: 'ud', jump: true },
      { point: K, steps: [2], axis: 'ud', jump: false },
      { point: { x: 17, y: 9 }, steps: [3], axis: 'lr', jump: true },
    ]);
    const future = echoSegments(states[41], level07, twoJumps).filter(line => !line.history);
    expect(future).toEqual([{ axis: 'ud', history: false, points: [{ x: 22, y: 5 }, K] }]);
    expect(echoTrail(rewindTo(states.at(-1)!, 41), level07)).toEqual(twoJumps);
  });

  it('第八关到达同一个 G 时，转弯顺序决定预告 C 或 B，第三步都到 K', () => {
    const north = play(level08);
    const east = play(level08, [...level08.verifiedRoute.slice(0, 9), 'right', 'up', 'right', 'right']);
    const { A, C, B, K } = level08.positions.markers;
    for (const [states, first] of [[north, C], [east, B]] as const) {
      const before = echoTrail(states[12], level08);
      expect(before.upcoming).toMatchObject([
        { point: first, steps: [1] },
        { point: { x: 18, y: 5 }, steps: [2] },
        { point: K, steps: [3] },
      ]);
      const future = echoSegments(states[12], level08, before).filter(line => !line.history);
      expect(future).toMatchObject([{ points: [A, first, { x: 18, y: 5 }, K] }]);
      expect(echoTrail(undo(states[13]), level08)).toEqual(before);
      expect(echoTrail(rewindTo(states.at(-1)!, 12), level08)).toEqual(before);
    }
  });

  it('轨迹替代单步光圈，关闭后仅在前五关恢复光圈', () => {
    for (const level of levels) {
      expect(usesPreviewRing(level, true)).toBe(false);
      expect(usesPreviewRing(level, false)).toBe(level.number <= 5);
    }
  });
});
