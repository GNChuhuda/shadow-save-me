import { describe, it, expect } from 'vitest';
import { Theater, type Input } from '../src/theater/engine';
import { theaterLevels } from '../src/theater/levels';
import { UPPER, LOWER, UP_TICKS, DOWN_TICKS } from '../src/theater/pass';
import { DELAY, DROP, STREET, STAR_WINDOW } from '../src/theater/storm';
import { prompt } from '../src/theater/panel';

const post = theaterLevels.find((l) => l.motion === 'pass')!;
const tower = theaterLevels.find((l) => l.motion === 'storm')!;

// Each row represents a held direction with a single tap on its first frame.
function play(game: Theater, n: number, move: Input['move'] = 0, press?: 'jump' | 'toss') {
  for (let i = 0; i < n; i++)
    game.step({ move, jump: i === 0 && press === 'jump', toss: i === 0 && press === 'toss' });
}

function rehearseBall(pause = 120) {
  const g = new Theater(post);
  play(g, 224, 1);
  play(g, pause);
  play(g, 220, -1);
  expect(g.save()).toBe(false);
  play(g, 1, 0, 'toss');
  expect(g.frame.pass).toMatchObject({ phase: 'practice', toss: true, preview: DOWN_TICKS });
  expect(g.save()).toBe(true);
  expect(g.frame.actor.y).toBe(LOWER);
  expect(g.ghosts()[0].y).toBe(UPPER);
  return g;
}

function fetchBall(g: Theater) {
  play(g, 115, 1);
  play(g, 119, 1, 'jump');
  expect(g.frame.pass?.phase).toBe('held');
}

describe('回传 · 两层邮局', () => {
  it('空抛只在上层有效，未到右窗就回头不能直接过关', () => {
    const g = new Theater(post);
    play(g, 16, -1);
    play(g, 40, 0, 'toss');
    expect(g.save()).toBe(false);
    expect(g.frame.won).toBe(false);
    play(g, 310, 1);
    play(g, 124, 0, 'toss');
    expect(g.frame.pass?.rehearsed).toBe(false);
    expect(g.save()).toBe(false);
  });
  it('上抛、随影折返、左窗回收，空抛恰好在末帧也只触发一次', () => {
    const g = rehearseBall();
    fetchBall(g);
    play(g, 10, 0, 'toss');
    expect(g.frame.pass?.phase).toBe('up');
    const mid = g.tick;
    play(g, 84, -1);
    expect(g.history[mid - 9 + UP_TICKS].pass?.phase).toBe('carried');
    const past = g.frame;
    g.rewind(84);
    play(g, 84, -1);
    expect(g.frame).toEqual(past);
    play(g, 26, -1, 'jump');
    play(g, 14);
    play(g, 27, 0, 'jump');
    expect(g.frame.spark).toBe(true);
    play(g, 88, -1);
    play(g, 148);
    const release = g.takes[0].length - 1;
    expect(g.history[release - 1].pass?.phase).toBe('carried');
    expect(g.history[release].pass?.phase).toBe('down');
    expect(g.history[release + DOWN_TICKS].pass?.phase).toBe('caught');
    expect(g.history.filter((f) => f.pass?.ghostToss)).toHaveLength(1);
    expect(g.frame.won).toBe(false);
    play(g, 100, -1);
    expect(g.frame.won).toBe(true);
  });
  it('不能直接带球穿越消光区，失误后能倒带重抛', () => {
    const g = rehearseBall();
    fetchBall(g);
    const pickup = g.tick;
    play(g, 180, -1);
    expect(g.frame.pass?.miss).toBe('dark');
    expect(g.frame.won).toBe(false);
    expect(g.step({ move: 1 })).toBe(false);
    g.rewind(g.tick - pickup);
    play(g, 44, 0, 'toss');
    expect(g.frame.pass?.phase).toBe('carried');
  });
  it('两端接球都依赖录制时刻，迟到或没折返都会漏接', () => {
    const g = rehearseBall();
    fetchBall(g);
    play(g, 170);
    play(g, 55, 0, 'toss');
    expect(g.frame.pass?.miss).toBe('blue');
    g.retry();
    fetchBall(g);
    play(g, 410, 0, 'toss');
    expect(g.frame.pass?.miss).toBe('player');
    expect(g.frame.won).toBe(false);
    expect(g.editLast()).toBe(true);
    g.rewind(1);
    expect(g.save()).toBe(false);
    expect(g.frame.pass?.phase).toBe('practice');
    play(g, 50);
    play(g, 5, 0, 'toss');
    expect(g.save()).toBe(true);
    expect(g.takes[0].findIndex((f) => f.pass?.toss)).toBe(615);
    g.reset();
    expect(g.frame.actor.y).toBe(UPPER);
    expect(g.frame.pass?.ready).toBe(false);
  });
});

function rehearseStorm() {
  const g = new Theater(tower);
  play(g, 146, 1);
  play(g, 50, 1, 'jump');
  play(g, 135);
  expect(g.frame.storm?.boxAge).toBe(-1);
  expect(g.save()).toBe(false);
  play(g, 58, -1);
  play(g, 60, -1, 'jump');
  expect(g.save()).toBe(true);
  return g;
}
function climb(g: Theater) {
  play(g, 166, 1);
  play(g, 118);
  play(g, 40, 1, 'jump');
  play(g, 57, 1, 'jump');
  play(g, 14);
  expect(g.frame.storm?.core).toBe(true);
}

describe('引雷 · 断缆与碎桥', () => {
  it('排练只预告，连跳不会吞掉前一次落地的雷', () => {
    const g = new Theater(tower);
    play(g, 194, 1);
    play(g, 47, 0, 'jump');
    play(g, 104, 0, 'jump');
    const hits = g.history.flatMap((f, i) => (f.storm?.strike ? [i] : []));
    expect(hits).toEqual(g.history.flatMap((f, i) => (f.effect === 'land' ? [i + DELAY] : [])));
    expect(hits).toHaveLength(2);
    expect(g.frame.storm).toMatchObject({ practice: true, boxAge: -1, glassAge: -1, hit: false });
    expect(g.frame.won).toBe(false);
  });
  it('两道雷严格跟随影子落地，末帧之后仍落雷，倒带能恢复吊索与整桥', () => {
    const g = rehearseStorm();
    const [first, second] = g.takes[0].flatMap((f, i) => (f.effect === 'land' ? [i + DELAY] : []));
    expect(second).toBeGreaterThan(g.takes[0].length);
    play(g, 15, 1);
    play(g, second + 50 - 15);
    const end = g.frame;
    expect(g.history[first - 1].storm?.warning?.left).toBe(1);
    expect(g.history[first].storm).toMatchObject({ boxAge: 0, strike: { target: 'rope' } });
    expect(g.history[first + DROP].storm?.boxAge).toBe(DROP);
    expect(g.history[second].storm).toMatchObject({ glassAge: 0, strike: { target: 'bridge' } });
    expect(g.history.filter((f) => f.storm?.strike)).toHaveLength(2);
    expect(g.ghosts()[0].y).toBe(335);
    g.rewind(51);
    expect(g.frame.storm?.glassAge).toBe(-1);
    g.rewind(second - first);
    expect(g.frame.storm?.boxAge).toBe(-1);
    play(g, second - first + 51);
    expect(g.frame).toEqual(end);
  });
  it('玩家起跳不引雷，原地等在吊箱下会中雷，可倒带避开', () => {
    const g = rehearseStorm();
    play(g, 68, 1, 'jump');
    expect(g.frame.storm?.warning).toBeUndefined();
    g.retry();
    play(g, 193, 1);
    play(g, 104);
    expect(g.frame.storm?.hit).toBe(true);
    expect(prompt(g)).toContain('倒带');
    g.rewind(g.tick - 165);
    play(g, 120);
    expect(g.frame.storm?.boxAge).toBe(DROP);
    expect(g.frame.storm?.hit).toBe(false);
    expect(g.editLast()).toBe(true);
    g.rewind(60);
    expect(g.frame.storm?.aimedGlass).toBe(false);
    expect(g.save()).toBe(false);
  });
  it('走入落箱下方会受击，绕过光核从缺口落下不能通关', () => {
    const g = rehearseStorm();
    play(g, 166, 1);
    play(g, 78);
    play(g, 30, 1);
    expect(g.frame.storm?.hit).toBe(true);
    g.retry();
    play(g, 166, 1);
    play(g, 345);
    play(g, 90, -1);
    play(g, 190, 1);
    expect(g.frame.actor.y).toBe(STREET);
    expect(g.frame.actor.x).toBeGreaterThan(tower.goal);
    expect(g.frame.won).toBe(false);
  });
  it('借落箱登台，折返跳入刚碎的玻璃桥，沿底层摘星通关', () => {
    const g = rehearseStorm();
    climb(g);
    play(g, 132, -1);
    play(g, 90, -1, 'jump');
    expect(g.frame.actor.y).toBe(STREET);
    expect(g.frame.spark).toBe(true);
    play(g, 230, 1);
    expect(g.frame.won).toBe(true);
  });
  it('错过摘星窗口仍可通关，重试会还原所有机关', () => {
    const g = rehearseStorm();
    climb(g);
    play(g, STAR_WINDOW + 120);
    play(g, 213, -1);
    play(g, 230, 1);
    expect(g.frame.won).toBe(true);
    expect(g.frame.spark).toBe(false);
    g.retry();
    expect(g.frame.storm).toMatchObject({ practice: false, core: false, boxAge: -1, glassAge: -1 });
    g.reset();
    expect(g.frame.storm?.practice).toBe(true);
  });
});
