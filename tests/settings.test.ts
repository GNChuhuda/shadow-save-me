import { afterEach, describe, expect, it, vi } from 'vitest';
import { level05 } from '../src/levels/level05';
import { routeBadges } from '../src/ui/routes';
import { loadAssistOverride, loadMuted, loadProgress, recordWin } from '../src/ui/settings';

afterEach(() => vi.unstubAllGlobals());

function saveFile(scores: object) {
  const data = new Map([
    ['shadow-save-me:progress', JSON.stringify(scores)],
    ['shadow-save-me:assist', 'off'],
    ['shadow-save-me:muted', 'on'],
  ]);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
  return () => JSON.parse(data.get('shadow-save-me:progress')!);
}

describe('第五关改版后的成绩', () => {
  it('保留旧通关标记，旧步数不再显示或参与新版路线排名', () => {
    const old = { completed: true, bestTurns: 39, routeBests: { first: 45, second: 39 } };
    const readSaved = saveFile({ level05: old });
    const carried = loadProgress()[level05.id];
    expect(carried).toEqual({ completed: true, bestTurns: null });
    expect(routeBadges(level05, carried)).toEqual(routeBadges(level05));
    recordWin(level05.id, 64, 'first');
    recordWin(level05.id, 60, 'second');
    recordWin(level05.id, 62, 'first');
    recordWin(level05.id, 66, 'second');
    expect(loadProgress()).toEqual({
      level05: { completed: true, bestTurns: 60, routeBests: { first: 62, second: 60 } },
    });
    expect(readSaved().level05).toEqual(old);
    expect(loadAssistOverride()).toBe(false);
    expect(loadMuted()).toBe(true);
  });

  it('没有第五关记录时，读取和保存其他关卡都不会新增该关', () => {
    const scores = { level01: { completed: true, bestTurns: 11 } };
    const readSaved = saveFile(scores);
    expect(loadProgress()).toEqual(scores);
    const level06 = recordWin('level06', 38, 'inner');
    expect(readSaved()).toEqual({ ...scores, level06 });
    recordWin(level05.id, 50, 'first');
    expect(loadProgress()).toMatchObject({ ...scores, level06, level05: { bestTurns: 50 } });
  });
});
