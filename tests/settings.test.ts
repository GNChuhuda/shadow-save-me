import { afterEach, describe, expect, it, vi } from 'vitest';
import { level05 } from '../src/levels/level05';
import { routeBadges } from '../src/ui/routes';
import {
  loadThreadBest, saveThreadBest, loadDropsBest, saveDropsBest, loadAssistOverride, loadLettersEnabled, loadMusicMuted, loadMuted, loadProgress, loadTrailEnabled, recordWin,
  saveAssistOverride, saveLettersEnabled, saveMusicMuted, saveMuted, saveTrailEnabled,
} from '../src/ui/settings';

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

it('缝光的纪录与影团团、主线分开保存', () => {
  const data = saveFile({});
  saveDropsBest(660);
  saveThreadBest(340);
  saveThreadBest(NaN);
  saveThreadBest(310);
  expect(loadThreadBest()).toBe(340);
  expect(loadDropsBest()).toBe(660);
  expect(data()).toEqual({});
});

it('影团团只保存更高的合法分数，不影响主线存档', () => {
  const read = saveFile({ market40: { completed: true } });
  expect(loadDropsBest()).toBe(0);
  saveDropsBest(450);
  saveDropsBest(300);
  saveDropsBest(Infinity);
  expect(loadDropsBest()).toBe(450);
  expect(read()).toEqual({ market40: { completed: true } });
});

describe('声音偏好', () => {
  it('沿用旧版静音设置，之后开关音效和音乐互不影响', () => {
    saveFile({});
    expect(loadMusicMuted()).toBe(true);
    saveMuted(false);
    expect(loadMuted()).toBe(false);
    expect(loadMusicMuted()).toBe(true);
    saveMusicMuted(false);
    saveMuted(true);
    expect(loadMusicMuted()).toBe(false);
    expect(loadMuted()).toBe(true);
  });

  it('没有偏好时默认播放音乐，存储不可用也能操作', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(loadMusicMuted()).toBe(false);
    expect(() => saveMusicMuted(true)).not.toThrow();
    expect(() => saveMuted(true)).not.toThrow();
  });
});

describe('棋盘显示偏好', () => {
  it('默认显示字母，切换字母、轨迹和门预告互不影响', () => {
    saveFile({});
    expect(loadLettersEnabled()).toBe(true);
    saveLettersEnabled(false);
    saveTrailEnabled(true);
    saveAssistOverride(true);
    expect(loadLettersEnabled()).toBe(false);
    saveLettersEnabled(true);
    expect(loadLettersEnabled()).toBe(true);
    expect(loadTrailEnabled()).toBe(true);
    expect(loadAssistOverride()).toBe(true);
  });

  it('默认关闭，保存开关且与门预告、声音和成绩互不影响', () => {
    const progress = { level01: { completed: true, bestTurns: 11 } };
    const readSaved = saveFile(progress);
    expect(loadTrailEnabled()).toBe(false);
    saveTrailEnabled(true);
    expect(loadTrailEnabled()).toBe(true);
    expect(loadAssistOverride()).toBe(false);
    saveAssistOverride(true);
    saveTrailEnabled(false);
    expect(loadTrailEnabled()).toBe(false);
    expect(loadAssistOverride()).toBe(true);
    expect(loadMuted()).toBe(true);
    expect(readSaved()).toEqual(progress);
  });

  it('浏览器不允许存储时仍可进入游戏', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(() => saveLettersEnabled(false)).not.toThrow();
    expect(loadLettersEnabled()).toBe(true);
    expect(loadTrailEnabled()).toBe(false);
    expect(() => saveTrailEnabled(true)).not.toThrow();
  });
});

describe('改版后的关卡成绩', () => {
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
    const level08 = recordWin('level08', 66, 'north');
    expect(readSaved()).toEqual({ ...scores, level08 });
    recordWin(level05.id, 50, 'first');
    expect(loadProgress()).toMatchObject({ ...scores, level08, level05: { bestTurns: 50 } });
  });

  it.each([
    ['level03-v2', 'level03-v3', 'lower', 29],
    ['level04-v2', 'level04-v3', 'upper', 45],
    ['level06', 'level06-v2', 'inner', 38],
    ['level07', 'level07-v2', 'inner', 53],
    ['level09', 'level09-v2', 'north', 62],
  ] as const)('%s 的旧通关记录保留，刷新成绩只改新版分数', (id, key, route, turns) => {
    const old = { completed: true, bestTurns: turns, routeBests: { [route]: turns } };
    const fifth = { completed: true, bestTurns: 48, routeBests: { second: 48 } };
    const saved = { [id]: old, 'level05-v2': fifth };
    const readSaved = saveFile(saved);
    expect(loadProgress()).toEqual({ [id]: { completed: true, bestTurns: null }, level05: fifth });
    expect(readSaved()).toEqual(saved);

    const current = recordWin(id, 70, route);
    expect(current).toEqual({ completed: true, bestTurns: 70, routeBests: { [route]: 70 } });
    expect(readSaved()).toEqual({ ...saved, [key]: current });
    expect(loadProgress()).toEqual({ [id]: current, level05: fifth });
    expect(loadAssistOverride()).toBe(false);
    expect(loadMuted()).toBe(true);
  });
});
