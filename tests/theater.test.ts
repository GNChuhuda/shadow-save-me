import { describe, expect, it } from 'vitest';
import { BOX, HALF, HAT, HEIGHT, REACH, Theater, initial, onCrate } from '../src/theater/engine';
import type { Input } from '../src/theater/engine';
import { theaterLevels } from '../src/theater/levels';
import { prompt } from '../src/theater/panel';
import { cars, LEFT_MARK, RIGHT_MARK } from '../src/theater/rail';

const [tower, bridge, rail] = theaterLevels;

it('合并后主线编号连续，双轨沿用原成绩键，不读取旧凌空的进度', () => {
  expect(theaterLevels.map(({ number, id, name }) => [number, id, name])).toEqual([
    [11, 'theater11', '借肩'],
    [12, 'theater12', '乘风'],
    [13, 'theater14', '双轨'],
    [14, 'theater-pass', '回传'],
    [15, 'theater15', '引雷'],
    [16, 'theater16', '踏潮'],
    [17, 'theater17', '折光'],
    [18, 'theater18', '织桥'],
    [19, 'theater19', '逆流'],
    [20, 'theater20', '合奏'],
  ]);
});

// Horizontal movement is held. Jump and wind are separate key presses.
function play(game: Theater, ticks: number, { move, jump, wind }: Input = { move: 1 }) {
  if (!ticks) return;
  game.step({ move, jump, wind });
  for (let i = 1; i < ticks; i++) game.step({ move });
}

function climbBox(game: Theater) {
  play(game, 100);
  play(game, 60, { move: 1, jump: true });
  expect(onCrate(bridge, game.frame.actor)).toBe(true);
}

function recordJump(wait = 30) {
  const game = new Theater(bridge);
  climbBox(game);
  play(game, wait, { move: 0 });
  play(game, 60, { move: 1, jump: true });
  expect(game.save()).toBe(true);
  expect(game.join()).toBe(false);
  return game;
}

function reachBridge() {
  const game = recordJump();
  climbBox(game);
  expect(game.timeToJump()).toBe(true);
  play(game, 100, { move: 1, jump: true });
  expect(game.history.some((f) => f.effect === 'lift')).toBe(true);
  expect(game.frame.actor).toMatchObject({ grounded: true, y: bridge.platforms[1].top });
  return game;
}

describe('时间剧场 · 乘风 · 箱顶起跳', () => {
  it('箱顶静止的影子能弹跳，但仍够不到高墙', () => {
    const game = new Theater(bridge);
    climbBox(game);
    expect(game.save()).toBe(true);
    expect(game.join()).toBe(false);
    expect(game.jumpLead()).toBe(Infinity);
    climbBox(game);
    play(game, 260, { move: 1, jump: true });
    expect(game.history.some((f) => f.effect === 'bounce')).toBe(true);
    expect(game.history.some((f) => f.effect === 'lift')).toBe(false);
    expect(Math.min(...game.history.map((f) => f.actor.y))).toBeGreaterThan(bridge.platforms[1].top);
    expect(game.frame.won).toBe(false);
    game.rewind(260);
    expect(game.save()).toBe(true);
    expect(game.join()).toBe(false);
  });

  it('跟影子同时起跳够不到帽顶，在金色时机内先跳才能上墙', () => {
    const game = recordJump(65);
    climbBox(game);
    play(game, 65, { move: 0 });
    play(game, 150, { move: 1, jump: true });
    expect(game.frame.actor.x).toBe(bridge.platforms[0].right - HALF);
    expect(game.history.some((f) => f.effect === 'lift')).toBe(false);
    for (const lead of [11, 21, 39]) {
      game.retry();
      climbBox(game);
      play(game, 66 - lead, { move: 0 });
      expect(game.jumpLead()).toBe(lead);
      expect(game.timeToJump()).toBe(true);
      play(game, 100, { move: 1, jump: true });
      expect(game.frame.actor.y).toBe(bridge.platforms[1].top);
      const tick = game.history.findIndex((f) => f.effect === 'lift');
      expect(tick).toBeGreaterThan(0);
      expect(game.ghosts(tick)[0].vy).toBeLessThan(0);
      expect(game.ghosts(tick)[0].grounded).toBe(false);
    }
  });

  it('站上箱顶才提示起跳，借力后一直提示向右直到落地', () => {
    const game = recordJump();
    play(game, 10);
    play(game, 150, { move: 0 });
    expect(game.jumpLead()).toBe(31);
    expect(game.timeToJump()).toBe(false);
    game.retry();
    climbBox(game);
    expect(prompt(game)).toContain('现在跳');
    play(game, 48, { move: 1, jump: true });
    expect(prompt(game)).toContain('借力成功');
    play(game, 52);
    expect(prompt(game)).toContain('吹风');
    game.rewind(52);
    expect(prompt(game)).toContain('借力成功');
  });

  it('预告只标记箱顶一跃，随等待时间、倒带和改录更新', () => {
    const game = recordJump(55);
    expect(game.marks.jumps).toEqual([216]);
    climbBox(game);
    expect(game.timeToJump()).toBe(false);
    play(game, 25, { move: 0 });
    expect(game.timeToJump()).toBe(true);
    play(game, 40, { move: 1, jump: true });
    const before = game.frame;
    expect(game.jumpLead()).toBe(Infinity);
    game.rewind(40);
    expect(game.timeToJump()).toBe(true);
    play(game, 40, { move: 1, jump: true });
    expect(game.frame).toEqual(before);
    game.retry();
    expect(game.editLast()).toBe(true);
    game.rewind(60);
    expect(game.save()).toBe(true);
    expect(game.jumpLead()).toBe(Infinity);
  });
});

describe('时间剧场 · 双轨', () => {
  function expectRecordedCable(game: Theater) {
    const drive = game.takes[0];
    expect(game.history.map((f) => f.cable)).toEqual(
      game.history.map((_, i) => drive[Math.min(i, drive.length - 1)].cable)
    );
  }

  function ride(back: boolean) {
    const game = new Theater(rail);
    play(game, 185);
    play(game, 55, { move: 0 });
    if (back) play(game, 156, { move: -1 });
    expect(game.save()).toBe(true);
    expect(game.join()).toBe(false);
    play(game, 10);
    play(game, 40, { move: 1, jump: true });
    expect(game.frame.ride).toBe(0);
    return game;
  }

  it('录制时下层移动实时牵引，离地时缆车不动，回放保留停顿和最终位置', () => {
    const game = new Theater(rail);
    play(game, 62);
    expect(game.frame.actor.y).toBe(rail.platforms[1].top);
    expect(game.frame.cable).toBe(game.frame.actor.x);
    const preview = cars(game.frame.cable);
    expect(preview[0].x).toBeGreaterThan(cars()[0].x);
    expect(preview[1].x).toBeLessThan(cars()[1].x);
    play(game, 15, { move: 1, jump: true });
    expect(game.frame.actor.grounded).toBe(false);
    expect(cars(game.frame.cable)).toEqual(preview);
    play(game, 115);
    expect(game.frame.cable).toBeGreaterThanOrEqual(RIGHT_MARK);
    expect(game.save()).toBe(true);
    play(game, 10);
    play(game, 40, { move: 1, jump: true });
    play(game, 200, { move: 0 });
    expect(game.frame.ride).toBe(0);
    expectRecordedCable(game);
    // Even running along the lower lane cannot override the saved driver.
    game.retry();
    play(game, 80);
    expect(game.frame.actor.y).toBe(rail.platforms[1].top);
    expect(game.frame.cable).not.toBe(game.frame.actor.x);
    expectRecordedCable(game);
  });

  it('上层不能牵引自己的缆车，停在起点的影子也无法带人换乘', () => {
    const game = new Theater(rail);
    play(game, 10);
    play(game, 40, { move: 1, jump: true });
    expect(game.frame.ride).toBe(0);
    expect(cars(game.frame.cable)).toEqual(cars());
    game.retry();
    play(game, 10);
    expect(game.save()).toBe(true);
    play(game, 10);
    play(game, 40, { move: 1, jump: true });
    play(game, 136, { move: 0 });
    expect(game.frame.ride).toBe(0);
    expect(cars(game.frame.cable)).toEqual(cars());
    play(game, 118, { move: 1, jump: true });
    expect(game.frame.actor.y).toBe(rail.platforms[1].top);
    expect(game.history.some((f) => f.ride === 1)).toBe(false);
    expect(game.frame.won).toBe(false);
  });

  it('只录单程能换乘，却不能抵达终点', () => {
    const game = ride(false);
    expect(game.marks.far).toBeGreaterThan(0);
    expect(game.marks.back).toBe(-1);
    play(game, 136, { move: 0 });
    play(game, 42, { move: 1, jump: true });
    play(game, 166, { move: 0 });
    expect(game.frame.ride).toBe(1);
    play(game, 106, { move: 1, jump: true });
    expect(game.frame.won).toBe(false);
    expect(game.frame.actor.y).toBe(rail.platforms[1].top);
  });

  it('改录单程时补上折返，预告反映实际经过两面旗的时刻', () => {
    const game = ride(false);
    const far = game.marks.far;
    expect(game.editLast()).toBe(true);
    expect(game.marks.far).toBe(-1);
    play(game, 156, { move: -1 });
    expect(game.save()).toBe(true);
    expect(game.marks.far).toBe(far);
    const drive = game.takes[0];
    expect(game.marks.back).toBeGreaterThan(far);
    expect(drive[far - 1].cable).toBeLessThan(RIGHT_MARK);
    expect(drive[far].cable).toBeGreaterThanOrEqual(RIGHT_MARK);
    expect(drive[game.marks.back - 1].cable).toBeGreaterThan(LEFT_MARK);
    expect(drive[game.marks.back].cable).toBeLessThanOrEqual(LEFT_MARK);
  });

  it('两车反向行驶，玩家随车移动，回退到换乘前可以重走同一段', () => {
    const game = ride(true);
    const from = cars(game.frame.cable);
    play(game, 136, { move: 0 });
    const near = cars(game.frame.cable);
    expect(near[0].x).toBeGreaterThan(from[0].x);
    expect(near[1].x).toBeLessThan(from[1].x);
    expect(game.timeToJump()).toBe(true);
    const cross = () => {
      play(game, 42, { move: 1, jump: true });
      expect(game.frame.ride).toBe(1);
      const rider = game.frame.actor.x;
      play(game, 166, { move: 0 });
      expect(game.frame.actor.x - rider).toBeGreaterThan(190);
    };
    cross();
    const before = game.frame;
    game.rewind(208);
    expect(game.frame.ride).toBe(0);
    cross();
    expect(game.frame).toEqual(before);
    play(game, 100, { move: 1, jump: true });
    expect(game.frame).toMatchObject({ won: true, spark: true });
    expectRecordedCable(game);
    game.reset();
    expect(game.takes.length).toBe(0);
    expect(game.marks).toEqual({ jumps: [], far: -1, back: -1 });
    expect(game.frame).toEqual(initial(rail));
  });
});

describe('时间剧场 · 借肩', () => {
  it('首个动作前时间静止，空录、空中和满格时不能存影', () => {
    const game = new Theater(tower);
    play(game, 90, { move: 0 });
    expect(game.tick).toBe(0);
    expect(game.save()).toBe(false);
    expect(game.editLast()).toBe(false);
    expect(game.join()).toBe(false);
    play(game, 10, { move: 1, jump: true });
    expect(game.save()).toBe(false);
    play(game, 105);
    expect(game.save()).toBe(true);
    play(game, 20);
    expect(game.save()).toBe(false);
    expect(game.tick).toBe(20);
    expect(game.takes).toHaveLength(1);
  });

  it('单人贴墙跳和站在箱上跳都无法登高', () => {
    for (const level of [tower, bridge]) {
      const game = new Theater(level);
      if (level === tower) play(game, 115);
      else climbBox(game);
      const start = game.frame.actor;
      play(game, 60, { move: 1, jump: true });
      expect(game.frame.actor).toMatchObject({ x: start.x, y: start.y, grounded: true });
      expect(Math.min(...game.history.map((f) => f.actor.y))).toBeGreaterThan(level.platforms[1].top);
    }
  });

  it('从下穿过影子，回落踩帽弹起，第二跳摘星通关', () => {
    const game = new Theater(tower);
    play(game, 115);
    expect(game.save()).toBe(true);
    play(game, 87);
    play(game, 106, { move: 1, jump: true });
    const bounce = game.history.findIndex((f) => f.effect === 'bounce');
    expect(bounce).toBeGreaterThan(0);
    expect(game.history[bounce - 1].actor.vy).toBeGreaterThan(0);
    expect(game.history[bounce].actor.y).toBe(game.ghosts(bounce)[0].y - HAT);
    expect(game.frame.actor.y).toBe(tower.platforms[1].top);
    play(game, 90, { move: 1, jump: true });
    expect(game.frame).toMatchObject({ won: true, spark: true });
  });
});

describe('时间剧场 · 乘风', () => {
  it('本人推箱，影子可用风推动这一轮的箱子，收风和反向吹都无效', () => {
    const game = new Theater(bridge);
    play(game, 55);
    expect(game.frame.crate).toBeGreaterThan(bridge.crate!);
    game.retry();
    play(game, 15, { move: -1, wind: true });
    expect(game.frame.crate).toBe(bridge.crate);
    game.retry();
    play(game, 15, { move: 0, wind: true });
    const pushed = game.frame.crate!;
    expect(pushed).toBeGreaterThan(bridge.crate!);
    play(game, 10, { move: 0, wind: true });
    expect(game.frame.crate).toBe(pushed);
    game.rewind(10);
    expect(game.save()).toBe(true);
    expect(game.frame.crate).toBe(bridge.crate);
    play(game, 15, { move: -1 });
    expect(game.frame.crate).toBeCloseTo(pushed);
    play(game, 60, { move: 0 });
    // The last pose keeps blowing beyond the recorded crate position.
    expect(game.frame.crate).toBeGreaterThan(game.ghosts()[0].x + REACH);
    expect(game.frame.crate).toBeLessThanOrEqual(bridge.platforms[0].right - BOX);
  });

  it('即使本人开风，断桥边缘的普通跳也过不去，跌落后恢复最近的安全落脚点', () => {
    const game = reachBridge();
    play(game, 20);
    expect(game.frame.actor.x + HALF).toBeGreaterThan(bridge.platforms[1].right);
    play(game, 80, { move: 1, jump: true, wind: true });
    expect(game.frame.actor.y).toBeGreaterThan(HEIGHT);
    expect(game.history.some((f) => f.effect === 'blast')).toBe(false);
    expect(game.frame.won).toBe(false);
    game.recover();
    expect(game.frame.actor).toMatchObject({ grounded: true, y: bridge.platforms[1].top, wind: false });
    expect(game.frame.actor.x).toBeLessThan(bridge.platforms[1].right);
    expect(game.frame.spark).toBe(false);
    expect(game.takes).toHaveLength(1);
  });

  it('第二道影子朝反方向送风时无法飞越断桥', () => {
    const game = reachBridge();
    play(game, 1, { move: -1, wind: true });
    play(game, 9, { move: 0 });
    expect(game.save()).toBe(true);
    climbBox(game);
    play(game, 210, { move: 1, jump: true });
    expect(game.frame.won).toBe(false);
    expect(game.frame.actor.y).toBeGreaterThan(HEIGHT);
    expect(game.history.some((f) => f.effect === 'blast')).toBe(false);
  });

  it('两影接力能自动飞越断桥，回放逐帧对齐，已结束的影子定格', () => {
    const game = reachBridge();
    play(game, 10, { move: 0, wind: true });
    expect(game.save()).toBe(true);
    climbBox(game);
    expect(game.save()).toBe(false);
    play(game, 210, { move: 1, jump: true });
    expect(game.frame).toMatchObject({ won: true, spark: false });
    const replay = game.history;
    const blast = replay.findIndex((f) => f.effect === 'blast');
    expect(blast).toBeGreaterThan(0);
    expect(game.ghosts(blast)[1].wind).toBe(true);
    for (const tick of [0, 101, 160, 200, 270, 271, blast, game.tick]) {
      const actors = game.ghosts(tick);
      for (const [index, take] of game.takes.entries()) {
        const last = take[take.length - 1].actor;
        expect(actors[index]).toEqual(tick < take.length - 1 ? take[tick].actor : { ...last, vx: 0 });
      }
    }
    expect(game.step({ move: -1 })).toBe(false);
    expect(game.frame).toBe(replay[replay.length - 1]);
    expect(game.save()).toBe(false);
  });

  it('用风推箱的蓝影必须跳起接人，紫影在高台送风后可以接力摘星', () => {
    const game = new Theater(bridge);
    play(game, 90, { move: 0, wind: true });
    play(game, 60);
    play(game, 58, { move: 1, jump: true });
    expect(game.frame.crate).toBe(bridge.platforms[0].right - BOX);
    play(game, 30, { move: 0 });
    play(game, 60, { move: 1, jump: true });
    expect(game.save()).toBe(true);
    expect(game.join()).toBe(false);
    play(game, 150);
    play(game, 58, { move: 1, jump: true });
    play(game, 100, { move: 1, jump: true });
    expect(game.frame.actor.y).toBe(bridge.platforms[1].top);
    expect(game.history.some((f) => f.effect === 'blast')).toBe(false);
    play(game, 14, { move: 0, wind: true });
    expect(game.save()).toBe(true);
    expect(game.join()).toBe(true);
    play(game, 100, { move: 1, jump: true });
    expect(game.frame).toMatchObject({ won: true, spark: true });
  });

  it('改录时可倒回开风之前，重试保留影子，接演提前起跳可摘星过桥', () => {
    const game = reachBridge();
    const beforeWind = game.frame;
    play(game, 10, { move: 0, wind: true });
    expect(game.save()).toBe(true);
    play(game, 20);
    expect(game.join()).toBe(false);
    expect(game.editLast()).toBe(true);
    expect(game.takes).toHaveLength(1);
    game.rewind(10);
    expect(game.frame).toEqual(beforeWind);
    play(game, 8, { move: 0, wind: true });
    const second = game.history;
    expect(game.save()).toBe(true);
    play(game, 40);
    game.retry();
    expect(game.takes).toHaveLength(2);
    expect(game.frame).toEqual(initial(bridge));
    expect(game.join()).toBe(true);
    expect(game.history).toEqual(second);
    play(game, 100, { move: 1, jump: true });
    expect(game.frame).toMatchObject({ won: true, spark: true });
    expect(second).toHaveLength(269);
    expect(second.at(-1)!.won).toBe(false);
  });
});
