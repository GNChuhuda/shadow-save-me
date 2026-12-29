import { describe, expect, it } from 'vitest';
import {
  act, advance, aimTime, avatar, circle, createDuel, dashTime, flyTime, hint, inLight, lamp, mix,
  radius, seconds, shield, targets, tau, type Command, type Duel,
} from '../src/borrow/engine';
import { borrowLevels, type BorrowLevel, type Point } from '../src/borrow/levels';

const [hunt, pack] = borrowLevels;

function play(level: BorrowLevel) {
  const s = createDuel(level);
  act(s, 'pin');
  return s;
}

// Replays use elapsed seconds on the player's clock, including the slow-motion
// window and the flight animation. They never reposition a character.
function at(s: Duel, time: number, command?: Command) {
  advance(s, time - s.time);
  expect(s.time).toBeCloseTo(time, 7);
  if (command) act(s, command);
}

describe('第三章 · 反猎与围猎', () => {
  it('两只猎手交错锁定时，优先提示尚未躲开的那一击', () => {
    const s = play(pack);
    const [fox, wolf] = s.foes;
    fox.phase = wolf.phase = 'aim';
    fox.timer = 0.2;
    wolf.timer = 0.9;
    fox.lock = circle(0);
    wolf.lock = circle(s.angle + s.level.speed * (wolf.timer + dashTime));
    expect(hint(s)).toContain('紫狼锁定');
    act(s, 'turn');
    expect(hint(s)).toContain('已避开');
  });

  it('开场等待与无效时间不推进对局，钉影后白鸟仍绕场，折返只改变飞行方向', () => {
    const s = createDuel(hunt);
    advance(s, 3);
    act(s, 'turn');
    expect(s).toEqual(createDuel(hunt));
    act(s, 'pin');
    const initial = avatar(s);
    const angle = s.angle;
    for (const dt of [NaN, Infinity, -2, 0]) advance(s, dt);
    expect(s.time).toBe(0);
    advance(s, 0.4);
    expect(s.angle).toBeCloseTo(angle + 0.4 * hunt.speed);
    expect(avatar(s)).toEqual(initial);
    act(s, 'turn');
    advance(s, 0.4);
    expect(s.angle).toBeCloseTo(angle);
    expect(avatar(s)).toEqual(initial);
  });

  it('30 帧、60 帧和整段推进的命中窗口、减速与真实计时一致', () => {
    const once = play(pack);
    advance(once, 4.6);
    expect(once.clock).toBeLessThan(once.time);
    expect(seconds(once)).toBe(5);
    for (const fps of [30, 60]) {
      const s = play(pack);
      for (let frame = 0; frame < 4.6 * fps; frame++) advance(s, 1 / fps);
      expect(s.angle).toBeCloseTo(once.angle, 7);
      expect(s.clock).toBeCloseTo(once.clock, 7);
      s.foes.forEach((foe, i) => {
        expect(foe.phase).toBe(once.foes[i].phase);
        expect(foe.timer).toBeCloseTo(once.foes[i].timer, 7);
        foe.p.forEach((v, axis) => expect(v).toBeCloseTo(once.foes[i].p[axis], 7));
      });
      expect(targets(s).map(h => h.kind)).toEqual(['fox', 'wolf']);
    }
  });

  it('回弹只命中有限线段内的圆盘，刚钉住时没有攻击范围', () => {
    const initial = createDuel(hunt);
    const a = avatar(initial);
    const b = circle(initial.angle);
    const m = mix(a, b, 0.5);
    const size = Math.hypot(m[0], m[1]);
    // For a chord of the unit circle its midpoint is normal to the chord.
    const off = (r: number): Point => [m[0] * (1 - r / size), m[1] * (1 - r / size)];
    const pts = [off(radius - 0.001), off(radius + 0.001), mix(a, b, -0.5), mix(a, b, 1.5), b];
    const s = play({ ...hunt, pack: pts.map(at => ({ ...hunt.pack[0], at })) });
    expect(targets(s)).toEqual([s.foes[0], s.foes[4]]);
    act(s, 'pin');
    expect(targets(s)).toEqual([]);
    advance(s, flyTime + 0.03);
    act(s, 'pin');
    expect(s.pin).toBe(s.angle);
    expect(targets(s)).toEqual([]);
  });

  it('拔钉锁定预告中的两个目标，击中瞬间各扣一次，回弹期间战场暂停', () => {
    const s = play(pack);
    at(s, 4.6);
    const hits = targets(s);
    const clock = s.clock;
    expect(hits).toHaveLength(2);
    act(s, 'pin');
    expect(s.flight?.targets[0]).toBe(hits[0]);
    expect(s.flight?.targets[1]).toBe(hits[1]);
    expect(s.flight?.light).toBe(true);
    expect(s.light).toBe(false);
    advance(s, flyTime * 0.4);
    expect(s.foes.map(h => h.hp)).toEqual([2, 2]);
    advance(s, flyTime * 0.35);
    expect(s.clock).toBe(clock);
    expect(s.foes.map(h => h.hp)).toEqual([1, 1]);
    expect(s.foes.every(shield)).toBe(true);
    advance(s, 0.25);
    expect(s.foes.map(h => h.hp)).toEqual([1, 1]);
    expect(s.sounds.filter(e => e === 'hit')).toHaveLength(2);
  });

  it('回弹起手过滤连点，后半程可缓存一次操作并在落地时执行', () => {
    const s = play(hunt);
    act(s, 'pin');
    act(s, 'pin');
    expect(s.queued).toBeNull();
    advance(s, 0.2);
    act(s, 'turn');
    expect(s.dir).toBe(1);
    expect(s.queued).toBe('turn');
    advance(s, 0.15);
    expect(s).toMatchObject({ dir: -1, queued: null, flight: null, pin: null });
  });

  it('青灯跨越零角，影钉与鸟影均可借光，拔钉消耗光能', () => {
    const light = { start: 0, speed: 0, width: 0.2 };
    const s = play({ ...pack, light });
    expect(inLight(s, tau - 0.1)).toBe(true);
    expect(inLight(s, tau - 0.3)).toBe(false);
    for (const start of [s.pin!, s.angle]) {
      const lit = play({ ...pack, light: { ...light, start, speed: 0.2 } });
      advance(lit, 0.1);
      expect(lamp(lit)).toBeCloseTo(start + 0.02);
      expect(lit.light).toBe(true);
      act(lit, 'pin');
      expect(lit.light).toBe(false);
      expect(lit.flight?.light).toBe(true);
      advance(lit, 0.4);
      expect(lit.light).toBe(false);
    }
  });

  it('相同的回弹轨迹穿过满盾猎手，只有借到灯光时才造成伤害', () => {
    const initial = createDuel(hunt);
    const midpoint = mix(avatar(initial), circle(initial.angle), 0.5);
    const hunter = { ...hunt.pack[0], hp: 1, at: midpoint };
    for (const lit of [false, true]) {
      const s = play({
        ...pack,
        pack: [hunter],
        light: { start: lit ? initial.angle : 0, speed: 0, width: 0.2 },
      });
      advance(s, 0.02);
      expect(shield(s.foes[0])).toBe(true);
      expect(targets(s)).toHaveLength(lit ? 1 : 0);
      act(s, 'pin');
      advance(s, flyTime + 0.05);
      expect(s.mode).toBe(lit ? 'win' : 'play');
      expect(s.foes[0].hp).toBe(lit ? 0 : 1);
    }
  });

  it('赤狐锁定影钉，紫狼延后预判白鸟，折返可以避开已锁定的扑击', () => {
    for (const turn of [false, true]) {
      const s = play(pack);
      const [fox, wolf] = s.foes;
      at(s, 3);
      expect(fox.phase).toBe('aim');
      expect(fox.lock).toEqual(avatar(s));
      expect(wolf.phase).toBe('stalk');
      at(s, 8.2);
      expect(wolf.phase).toBe('aim');
      const lock = wolf.lock;
      const predicted = circle(s.angle + s.dir * pack.speed * (wolf.timer + dashTime));
      expect(lock[0]).toBeCloseTo(predicted[0]);
      expect(lock[1]).toBeCloseTo(predicted[1]);
      expect(s.life).toBe(2);
      if (turn) act(s, 'turn');
      at(s, 9.4);
      expect(wolf.lock).toEqual(lock);
      expect(wolf.phase).toBe(turn ? 'rest' : 'stun');
      expect(s.life).toBe(turn ? 2 : 1);
      expect(s.sounds.includes('steal')).toBe(!turn);
      expect(s.dir).toBe(-1);
    }
  });

  it('连续扑击受无敌时间保护，冷却结束后可再次受伤', () => {
    const s = play({
      ...hunt,
      pack: [
        { ...pack.pack[0], delay: 0.1, hp: 1 },
        { ...pack.pack[1], delay: 0.3, hp: 1 },
        { ...pack.pack[1], delay: 1.5, hp: 1 },
      ],
    });
    // Ride the bird so there's no preview slow-motion during the cooldown.
    act(s, 'pin');
    at(s, flyTime + aimTime + dashTime + 0.45);
    expect(s.life).toBe(2);
    expect(s.invincible).toBeGreaterThan(0);
    expect(s.dir).toBe(1);
    expect(s.losses.map(hit => hit.kind)).toEqual(['fox']);
    at(s, flyTime + aimTime + dashTime + 1.65);
    expect(s.life).toBe(1);
    expect(s.dir).toBe(-1);
    expect(s.losses.map(hit => hit.kind)).toEqual(['fox', 'wolf']);
  });

  it('反猎可无伤通关：反向拉线命中两次，再钉住躲开预判，趁扑空击破狐盾', () => {
    const s = play(hunt);
    const [fox] = s.foes;
    at(s, 1.65, 'pin');
    at(s, 2.2, 'turn');
    expect(fox.last).toBe(1);
    at(s, 2.3, 'pin');
    at(s, 4.6, 'pin');
    at(s, 8.5);
    expect(fox).toMatchObject({ hp: 1, phase: 'aim', last: -1 });
    expect(shield(fox)).toBe(true);
    act(s, 'pin');
    at(s, 10.1);
    expect(fox.phase).toBe('rest');
    expect(shield(fox)).toBe(false);
    expect(targets(s)).toEqual([fox]);
    act(s, 'pin');
    advance(s, 0.5);
    expect(s).toMatchObject({ mode: 'win', life: 3 });
    expect(s.sounds.filter(e => e === 'hit')).toHaveLength(3);
    const end = s.time;
    act(s, 'turn');
    advance(s, 4);
    expect(s.time).toBe(end);
    expect(s.sounds.filter(e => e === 'win')).toHaveLength(1);
  });

  it('围猎可无伤通关：首击贯穿两敌，借青灯破盾，再折返避开紫狼', () => {
    const s = play(pack);
    const [fox, wolf] = s.foes;
    at(s, 4.6, 'pin');
    at(s, 5.25, 'pin');
    at(s, 5.8, 'turn');
    expect(s.foes.map(h => h.hp)).toEqual([1, 1]);
    at(s, 8.9);
    expect(shield(fox)).toBe(true);
    expect(s.light).toBe(true);
    expect(targets(s)).toEqual([fox]);
    act(s, 'pin');
    at(s, 9.45, 'turn');
    expect(fox.hp).toBe(0);
    expect(s.mode).toBe('play');
    at(s, 9.65, 'pin');
    at(s, 10.5);
    expect(wolf.phase).toBe('rest');
    at(s, 13.8);
    expect(targets(s)).toEqual([wolf]);
    act(s, 'pin');
    advance(s, 0.5);
    expect(s).toMatchObject({ mode: 'win', life: 3 });
    expect(s.foes.map(h => h.hp)).toEqual([0, 0]);
    expect(s.sounds.filter(e => e === 'hit')).toHaveLength(4);
  });

  it.each([hunt, pack, borrowLevels[3]])('$name 不操作会落败，结算后不会继续扣血或重复播放失败音效', level => {
    const s = play(level);
    advance(s, 30);
    expect(s).toMatchObject({ mode: 'loss', life: 0 });
    const end = s.time;
    act(s, 'pin');
    advance(s, 3);
    expect(s).toMatchObject({ mode: 'loss', life: 0, flight: null, time: end });
    expect(s.sounds.filter(e => e === 'loss')).toHaveLength(1);
  });
});
