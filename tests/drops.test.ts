import { describe, expect, it } from 'vitest';
import {
  CHAIN_TIME,
  COOLDOWN,
  DANGER_TIME,
  DELAY,
  DropGame,
  HEIGHT,
  LINE,
  RADII,
  WIDTH,
  type Ball,
} from '../src/drops/physics';

function piece(id: number, level: number, x: number, shadow = false): Ball {
  const r = RADII[level];
  return { x, y: HEIGHT - r, id, level, r, vx: 0, vy: 0, age: 1, angle: 0, omega: 0, shadow };
}

function tower() {
  const g = new DropGame(3);
  let y = HEIGHT;
  for (const level of [9, 8, 9]) {
    const ball = piece(g.balls.length + 1, level, WIDTH / 2);
    ball.y = y - ball.r;
    y -= 2 * ball.r;
    g.balls.push(ball);
  }
  return g;
}

describe('影团团', () => {
  it('锁定实际落点的镜像与阶数，冷却期间不能重复投放', () => {
    const g = new DropGame(10);
    const { current, next } = g;
    const r = RADII[current];
    expect(g.drop(NaN)).toBe(false);
    expect(g.drop(-12)).toBe(true);
    expect(g.current).toBe(next);
    expect(g.balls[0]).toMatchObject({ x: r, shadow: false, level: current });
    expect(g.pending).toMatchObject({ x: WIDTH - r, level: current, remaining: DELAY });
    expect(g.step(DELAY - 1 / 120)).toEqual([]);
    expect(g.drop(170)).toBe(false);
    expect(g.step(1 / 120)).toMatchObject([{ type: 'shadow', x: WIDTH - r, level: current }]);
    expect(g.pending).toBeNull();
    expect(g.balls[1]).toMatchObject({ x: WIDTH - r, shadow: true, level: current });
    expect(g.ready).toBe(false);
    g.step(COOLDOWN - DELAY);
    expect(g.ready).toBe(true);
    expect(g.warning).toBe(0);
  });

  it('直投带自旋，触地后滚动减速直至停止，正中直投仍可合影', () => {
    const g = new DropGame(10);
    g.drop(30);
    const a = g.balls[0];
    g.step(DELAY);
    expect(a.x).toBe(30);
    expect(a.angle).toBeGreaterThan(0);
    expect(g.balls[1].omega).toBeLessThan(0);
    g.step(0.5);
    expect(a.vx).toBeGreaterThan(0);
    expect(a.omega * a.r).toBeCloseTo(a.vx);
    g.step(3);
    expect(a.x).toBeGreaterThan(45);
    expect(g.balls[1].x).toBeCloseTo(WIDTH - a.x);
    const stopped = { ...a };
    g.step(1);
    expect(a).toMatchObject({ x: stopped.x, angle: stopped.angle, vx: 0, omega: 0 });
    const center = new DropGame(10);
    center.drop(WIDTH / 2);
    center.step(2);
    expect(center.balls).toHaveLength(1);
    expect(center.score).toBe(15);
  });

  it('甩投预览和镜像完全一致，回声锁定上次本体的起点、方向和等级', () => {
    const g = new DropGame(1);
    expect(g.canRecall).toBe(false);
    const first = g.getPreview(-50, 1.5, true);
    expect(first.recall).toBe(false);
    expect(first.vx).toBe(g.getPreview(-50, 1).vx);
    expect(first.vx).toBeGreaterThan(0);
    expect(first.shadowVx).toBe(-first.vx);
    expect(g.previous).toBeNull();
    g.drop(-50, 1);
    g.step(DELAY);
    expect(g.balls[0].x).toBeGreaterThan(first.x);
    expect(g.balls[1]).toMatchObject({ x: first.shadowX, vx: first.shadowVx });
    g.step(COOLDOWN - DELAY);
    const next = g.getPreview(200, -0.5, true);
    expect(next).toMatchObject({
      shadowX: first.x,
      shadowLevel: first.level,
      shadowVx: first.vx,
      recall: true,
    });
    expect(next.level).not.toBe(first.level);
    expect(g.recharge).toBe(0);
    g.drop(200, -0.5, true);
    expect(g.pending).toMatchObject({ x: first.x, level: first.level, vx: first.vx });
    expect(g.drop(300)).toBe(false);
    expect(g.recharge).toBe(2);
    expect(g.previous).toEqual({ x: 200, level: next.level, vx: next.vx });
    g.step(DELAY);
    expect(g.balls.at(-1)).toMatchObject({ x: first.x, level: first.level, vx: first.vx, shadow: true });
    for (let i = 1; i >= 0; i--) {
      g.step(1);
      expect(g.getPreview(120, 0, true)).toMatchObject({ recall: false, shadowX: WIDTH - 120 });
      g.drop(120, 0, true);
      expect(g.recharge).toBe(i);
    }
    g.step(1);
    expect(g.canRecall).toBe(true);
    expect(g.getPreview(100, 0, true).shadowX).toBe(120);
  });

  it('斜向接触时旋转会传给另一颗球', () => {
    const g = new DropGame(8);
    const a = { ...piece(1, 0, 100), y: 220, vx: 100, omega: 8 };
    const b = { ...piece(2, 1, 129), y: 220 };
    g.balls.push(a, b);
    g.step(1 / 120);
    expect(a.omega).toBeLessThan(7);
    expect(b.omega).toBeLessThan(0);
    expect(b.vx).toBeGreaterThan(0);
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(a.r + b.r);
  });

  it('多层堆叠静止后，挤压不会让它们原地自旋', () => {
    const g = new DropGame(1);
    for (let n = 0; n < 26; n++) {
      g.drop((n * 173) % WIDTH, Math.sin(n * 3), n % 3 === 1);
      g.step(1.3);
    }
    g.step(8);
    expect(g.over).toBe(false);
    const poses = g.balls.map((b) => ({ ...b }));
    g.step(1);
    expect(g.balls.length).toBe(poses.length);
    g.balls.forEach((b, i) => {
      expect(b.angle).toBeCloseTo(poses[i].angle, 2);
      expect(b.x).toBeCloseTo(poses[i].x, 1);
      expect(b.y).toBeCloseTo(poses[i].y, 1);
    });
  });

  it('十次投放包含全部起手等级，固定种子和输入不受刷新率影响', () => {
    function run(fps: number) {
      const game = new DropGame(2);
      const levels: number[] = [];
      for (let i = 0; i < 10; i++) {
        levels.push(game.current);
        expect(game.drop((i * 83) % WIDTH)).toBe(true);
        for (let f = 0; f < fps; f++) game.step(1 / fps);
      }
      expect(levels.sort()).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 3, 3]);
      return { balls: game.balls, score: game.score, combo: game.bestCombo };
    }
    const a = run(30);
    expect(a.score).toBeGreaterThan(0);
    expect(run(144)).toEqual(a);
  });

  it('异色相碰加成，连续合成升级和倍数一致，连击过期只保留记录', () => {
    const g = new DropGame(12);
    g.balls.push(piece(11, 0, 167), piece(12, 0, 193, true), { ...piece(13, 1, 180), y: 435 });
    expect(g.step(0.6)).toMatchObject([
      { type: 'merge', level: 1, mixed: true, points: 15, combo: 1 },
      { type: 'merge', level: 2, mixed: false, points: 40, combo: 2 },
    ]);
    expect(g.balls).toMatchObject([{ level: 2, shadow: false }]);
    expect(g.score).toBe(55);
    expect(g.highest).toBe(2);
    g.step(CHAIN_TIME);
    expect(g.combo).toBe(0);
    expect(g.bestCombo).toBe(2);
  });

  it('两个紫影仍合成紫影，最高阶成对清空且不生成无效阶数', () => {
    const g = new DropGame(8);
    g.balls.push(piece(11, 0, 40, true), piece(12, 0, 66, true));
    g.step(0.2);
    expect(g.balls).toMatchObject([{ level: 1, shadow: true }]);
    const top = RADII.length - 1;
    g.balls.splice(0, 1, piece(13, top, 92), piece(14, top, 268, true));
    expect(g.step(0.1)).toMatchObject([{ type: 'clear', level: top, mixed: true, points: 15360 }]);
    expect(g.balls).toHaveLength(0);
    expect(g.highest).toBe(top);
    expect(g.score).toBe(15370);
  });

  it('位置重合和高速落下不会产生非法坐标或越过实体', () => {
    const g = new DropGame(7);
    g.balls.push(
      { ...piece(11, 2, 180), y: 340 },
      { ...piece(12, 1, 180), y: 340 },
      { ...piece(13, 0, 80), y: 0, vy: 5000 }
    );
    g.step(2);
    for (const b of g.balls) {
      expect(b.x).toBeGreaterThanOrEqual(b.r);
      expect(b.x).toBeLessThanOrEqual(WIDTH - b.r);
      expect(b.y).toBeCloseTo(HEIGHT - b.r, 0);
      for (const other of g.balls)
        if (b !== other) {
          expect(Math.hypot(b.x - other.x, b.y - other.y)).toBeGreaterThanOrEqual(b.r + other.r - 0.1);
        }
    }
  });

  it('警戒线持续超时才结束，清除高处的团可以解除危机', () => {
    const rescue = tower();
    rescue.step(DANGER_TIME / 2);
    expect(rescue.warning).toBeCloseTo(0.5);
    expect(rescue.over).toBe(false);
    rescue.balls.pop();
    rescue.step(DANGER_TIME);
    expect(rescue.warning).toBe(0);
    expect(rescue.ready).toBe(true);
    const g = tower();
    expect(g.balls[2].y - g.balls[2].r).toBeLessThan(LINE);
    expect(g.step(DANGER_TIME)).toMatchObject([{ type: 'over' }]);
    expect(g.over).toBe(true);
    expect(g.warning).toBe(1);
    expect(g.drop(90)).toBe(false);
    expect(g.step(5)).toEqual([]);
    expect(g.time).toBe(DANGER_TIME);
  });
});

it('左右交替的金紫合成攒星，清场只消除最高三个，不能反复使用', () => {
  const g = new DropGame(7);
  for (const [x, stars] of [
    [60, 1],
    [60, 1],
    [300, 2],
    [60, 3],
  ]) {
    g.balls.length = 0;
    g.balls.push(piece(1, 0, x - 12), piece(2, 0, x + 12, true));
    g.step(0.1);
    expect(g.stars).toBe(stars);
    if (stars < 3) expect(g.sweep()).toEqual([]);
  }
  g.balls.length = 0;
  for (let i = 0; i < 5; i++) g.balls.push(piece(i, i, 55 * i));
  expect(g.sweep().map((b) => b.level)).toEqual([4, 3, 2]);
  expect(g.stars).toBe(0);
  expect(g.sweep()).toEqual([]);
  expect(g.balls).toHaveLength(2);
});
