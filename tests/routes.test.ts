import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialState, rewindTo, step } from '../src/core/engine';
import { level01 } from '../src/levels/level01';
import { level02 } from '../src/levels/level02';
import { level03 } from '../src/levels/level03';
import { level04 } from '../src/levels/level04';
import { completedRoute, routeBadges } from '../src/ui/routes';
import { loadProgress, recordWin } from '../src/ui/settings';

afterEach(() => vi.unstubAllGlobals());

describe('路线挑战', () => {
  it('六条实际通关路线各有记录，回溯到未通关时不计成绩', () => {
    const arrows = { '↑': 'up', '↓': 'down', '←': 'left', '→': 'right' } as const;
    for (const [level, primary, alternate, alternateRoute] of [
      [level02, 'inner', 'outer', '↑↑↑→→↓↓→→→↓↓↓→→→→→↑↑↑↑↑'],
      [level03, 'lower', 'upper', '↓↓←←←←←↓↓←↓↓→→→→→→↑↑→→↑→→→↓↓↓↓←↓↓↓←←←'],
      [level04, 'upper', 'lower', '→↓↓←←←←←←↓↓↓↓→→↑→→↑↑↑→→↑↑←←←←←←←←↓↓↓↓↓↓→→↓↓→→→↓→→↑'],
    ] as const) {
      const other = Array.from(alternateRoute, (symbol) => arrows[symbol as keyof typeof arrows]);
      for (const [moves, id] of [[level.verifiedRoute, primary], [other, alternate]] as const) {
        let state = createInitialState(level);
        for (const direction of moves) {
          const result = step(state, direction, level);
          expect(result.moved).toBe(true);
          state = result.state;
        }
        expect(completedRoute(level, state)?.id).toBe(id);
        expect(completedRoute(level, rewindTo(state, moves.length - 1))).toBeUndefined();
      }
    }
  });

  it('每条路只保留自己的最好成绩，旧版和第一关保持独立', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });
    recordWin(level01.id, 11);
    recordWin('level02', 11);
    expect(loadProgress()[level02.id]).toBeUndefined();
    recordWin(level02.id, 25, 'outer');
    recordWin(level02.id, 19, 'inner');
    recordWin(level02.id, 23, 'outer');
    recordWin(level02.id, 21, 'inner');
    const progress = loadProgress();
    expect(progress[level02.id]).toMatchObject({ bestTurns: 19, routeBests: { outer: 23, inner: 19 } });
    expect(progress.level02.bestTurns).toBe(11);
    expect(progress.level01.bestTurns).toBe(11);
    expect(routeBadges(level02, progress[level02.id])).toContain('✓ 外圈 I · 23 步');
    expect(routeBadges(level01, progress.level01)).toBe('');
  });
});
