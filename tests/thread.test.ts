import { describe, it, expect } from 'vitest';
import { DELAY, HZ, knot, Pond, TANK, touches, type Point } from '../src/thread/pond';

const drawLoop = (center: Point, r: number) =>
  Array.from({ length: 65 }, (_, i) => ({
    x: center.x + r * Math.cos((i * Math.PI) / 32),
    y: center.y + r * Math.sin((i * Math.PI) / 32),
  }));

describe('缝光 · 实线捕萤和水痕结莲', () => {
  it('亮线扫到才收，鱼身端点、延长线和贴身的短线都不能收', () => {
    const a = { x: 20, y: 50 },
      b = { x: 220, y: 50 };
    expect(touches(a, b, { x: 45, y: 40 })).toBe(true);
    expect(touches(a, b, { x: 45, y: 67 })).toBe(false);
    expect(touches(a, b, a)).toBe(false);
    expect(touches(a, b, { x: 300, y: 50 })).toBe(false);
    expect(touches(a, { x: 50, y: 50 }, { x: 36, y: 50 })).toBe(false);
    expect(touches(b, b, b)).toBe(false);
  });
  it('只有围住莲心并回到旧轨迹上的环才算结，往返与半圈无效', () => {
    const p = { x: 80, y: 90 },
      loop = drawLoop(p, 46);
    expect(knot(loop, p)).toBeDefined();
    expect(knot(loop.slice(0, 39), p)).toBeUndefined();
    expect(knot(loop, { x: 160, y: 90 })).toBeUndefined();
    expect(knot(drawLoop(p, 8), p)).toBeUndefined();
    const line = loop.map((o) => ({ ...o, y: 90 }));
    expect(knot(line, p)).toBeUndefined();
  });
  it('开始前不消耗流光。影子精准重走 1.6 秒前的位置和朝向', () => {
    const g = new Pond(42);
    g.step(30);
    expect(g.time).toBe(0);
    const start = g.head;
    g.steer(40, 70);
    g.step(1 / HZ);
    const one = g.head;
    g.steer(305, 87);
    g.step(DELAY - 1 / HZ);
    expect(g.echo).toEqual(start);
    g.step(1 / HZ);
    expect(g.echo).toEqual(one);
    g.step(2.5);
    expect(g.echo).toEqual(g.head);
  });
  it('首莲可以按示范路径围住，奖励一次并清除未触发的红刺', () => {
    const g = new Pond(6);
    const p = g.lotus;
    g.steer(p.x + 42, p.y);
    g.step(0.65);
    g.energy = 10;
    g.lights.push({ ...p, id: 112, born: g.time, kind: 'ink', vx: 0, vy: 0 });
    const events = drawLoop(p, 42).flatMap((o) => {
      g.steer(o.x, o.y);
      return g.step(1 / HZ);
    });
    expect(events.filter((e) => e.kind === 'knot')).toHaveLength(1);
    expect(g.knots).toBe(1);
    expect(g.lights.some((o) => o.kind === 'ink')).toBe(false);
    expect(g.energy).toBeGreaterThan(14);
    expect(g.blooming).toBe(false);
    g.step(5.2);
    expect(g.blooming).toBe(true);
    expect(g.knots).toBe(1);
    expect(g.lotus).not.toEqual(p);
  });
  it('同一根线上的连续萤火获得倍率，碰刺只扣一次且有预警期', () => {
    const g = new Pond(2);
    g.steer(g.head.x, g.head.y);
    g.lights.length = 0;
    const mid = { x: (g.head.x + g.echo.x) / 2, y: (g.head.y + g.echo.y) / 2, vx: 0, vy: 0 };
    for (let i = 0; i < 4; i++) g.lights.push({ ...mid, id: 100 + i, kind: 'firefly', born: -1 });
    g.lights.push({ ...mid, id: 110, kind: 'ink', born: -1.57 });
    const first = g.step(1 / HZ);
    expect(first.map((e) => e.points)).toEqual([50, 50, 50, 100]);
    expect(g.combo).toBe(4);
    expect(g.energy).toBeCloseTo(TANK);
    const next = g.step(1 / HZ);
    expect(next.map((e) => e.kind)).toEqual(['ink']);
    expect(g.energy).toBeCloseTo(TANK - 3 - 1 / HZ);
    expect(g.combo).toBe(0);
    expect(g.bestCombo).toBe(4);
    expect(g.step(0.15)).toEqual([]);
  });
  it('相同输入在不同刷新率下结果相同，结束后冻结计分', () => {
    function swim(fps: number) {
      const g = new Pond(123);
      for (let i = 0; i < 16; i++) {
        g.steer(i % 2 === 0 ? 20 : 340, (i * 87) % 500);
        for (let j = 0; j < fps; j++) g.step(1 / fps);
      }
      const snapshot = {
        score: g.score,
        head: g.head,
        echo: g.echo,
        energy: g.energy,
        lights: g.lights.slice(),
      };
      g.step(70);
      expect(g.over).toBe(true);
      expect(g.energy).toBe(0);
      const score = g.score,
        time = g.time;
      g.steer(20, 20);
      expect(g.step(10)).toEqual([]);
      expect(g.time).toBe(time);
      expect(g.score).toBe(score);
      return snapshot;
    }
    expect(swim(30)).toEqual(swim(144));
  });
  it('双环要求两鱼同时到位，提前到金环还需等待影鱼', () => {
    const g = new Pond(24);
    g.steer(145, 120);
    g.step(16);
    expect(g.rings).toBeDefined();
    const { violet, gold } = g.rings!;
    g.steer(violet.x, violet.y);
    for (let i = 0; g.arrival === undefined && i < 90; i++) g.step(1 / HZ);
    expect(g.arrival).toBeCloseTo(DELAY);
    g.steer(gold.x, gold.y);
    g.step(DELAY - 1 / HZ);
    expect(g.syncs).toBe(0);
    expect(g.step(1 / HZ).some((e) => e.kind === 'sync' && e.points >= 600)).toBe(true);
    expect(g.syncs).toBe(1);
    expect(g.rings).toBeUndefined();
    g.step(2.01);
    expect(g.blooming).toBe(true);
  });
  it('错过双环不会自动扣分，静止不能重复获得奖励', () => {
    const g = new Pond(28);
    g.steer(15, 15);
    g.step(16);
    expect(g.rings).toBeDefined();
    const score = g.score;
    g.step(10.1);
    expect(g.rings).toBeUndefined();
    expect(g.syncs).toBe(0);
    expect(g.score).toBe(score);
  });
  it('交替结莲、归位与捕萤，游戏能越过六阶段，没有固定倒计时终点', () => {
    const g = new Pond(5);
    for (let i = 0; i < HZ * 150; i++) {
      if (g.rings) {
        const p = g.arrival === undefined ? g.rings.violet : g.rings.gold;
        g.steer(p.x, p.y);
      } else if (g.blooming)
        g.steer(g.lotus.x + 48 * Math.cos(g.time * 5), g.lotus.y + 48 * Math.sin(g.time * 5));
      else if (i % 42 === 0) {
        const m = g.lights.find((o) => o.kind === 'firefly')!;
        g.steer(m.x + (m.x - g.head.x) * 0.34, m.y + (m.y - g.head.y) * 0.34);
      }
      g.step(1 / HZ);
    }
    expect(g.over).toBe(false);
    expect(g.tier).toBe(5);
    expect(g.knots).toBeGreaterThan(10);
    expect(g.syncs).toBeGreaterThan(3);
    expect(g.score).toBeGreaterThan(1000);
    expect(g.wake.length).toBe(97);
    expect(g.lights.length).toBeLessThanOrEqual(9);
  });
});
