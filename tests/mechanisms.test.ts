import { describe, expect, it } from 'vitest';
import { createInitialState, step, undo } from '../src/core/engine';
import { levels } from '../src/levels';
import { level01 } from '../src/levels/level01';
import { level04 } from '../src/levels/level04';
import { level07 } from '../src/levels/level07';
import { level08 } from '../src/levels/level08';
import type { LevelDefinition } from '../src/levels/schema';
import { getMechanisms, getMechanismState, mirrorQueue } from '../src/ui/mechanisms';

function after(level: LevelDefinition, turns: number) {
  return level.verifiedRoute.slice(0, turns).reduce(
    (state, direction) => step(state, direction, level).state,
    createInitialState(level),
  );
}

describe('机关配对与站位显示', () => {
  it('换镜时预告只替换新脚步，按原顺序重演，撤销后也同步恢复', () => {
    const queue = (turn: number) => mirrorQueue(after(level07, turn), level07);
    expect(queue(0)).toEqual([null, null, 'lr']);
    expect(queue(12)).toEqual(['lr', 'lr', 'ud']);
    expect(queue(13)).toEqual(['lr', 'ud', 'ud']);
    expect(queue(14)).toEqual(['ud', 'ud', 'ud']);
    expect(queue(41)).toEqual(['ud', 'ud', 'lr']);
    expect(mirrorQueue(undo(after(level07, 41)), level07)).toEqual(queue(40));
  });

  it('每关的回声门与对应影子开关同色，同关的不同门可用颜色区分', () => {
    for (const level of levels) {
      const { pads, gates, door } = getMechanisms(level);
      const colors = new Set<string>();
      expect(gates.size).toBe(level.mechanics.instantGates.length);
      for (const { tile, ghostSwitch } of level.mechanics.instantGates) {
        const gate = gates.get(tile);
        expect(gate?.ghostSwitch).toBe(ghostSwitch);
        expect(gate?.color).toBeTruthy();
        expect(pads.get(ghostSwitch)).toMatchObject({ role: 'ghost', color: gate?.color });
        if (gate) colors.add(gate.color);
      }
      expect(colors.size).toBe(gates.size);
      if (door) expect(colors.has(door.color)).toBe(false);
    }
  });

  it('第一关 B 属于玩家，第四关 B 是 I 和 D 共用的影子开关', () => {
    const first = getMechanisms(level01);
    expect(first.door).toMatchObject({ tile: 'D', ghostSwitch: 'A', playerSwitch: 'B' });
    expect(first.pads.get('B')).toMatchObject({ role: 'player', color: first.door?.color });

    const fourth = getMechanisms(level04);
    expect(fourth.door).toMatchObject({ tile: 'D', ghostSwitch: 'B', playerSwitch: 'F' });
    expect(fourth.gates.get('I')?.ghostSwitch).toBe('B');
    expect(fourth.pads.get('B')?.role).toBe('ghost');
    expect(fourth.pads.get('F')).toMatchObject({ role: 'player', color: fourth.door?.color });
  });

  it('星印的点亮状态不随玩家离开消失，撤销可恢复前一颗星', () => {
    const { pads, door } = getMechanisms(level08);
    for (const tile of ['F', 'L']) expect(pads.get(tile)).toMatchObject({ role: 'player', color: door?.color });
    const one = getMechanismState(level08, after(level08, 18), false);
    expect(one.pressed.has('F')).toBe(false);
    expect(one.lit).toEqual(new Set(['F']));
    const both = after(level08, 29);
    expect(getMechanismState(level08, both, false).lit).toEqual(new Set(['F', 'L']));
    expect(getMechanismState(level08, undo(both), true).lit).toEqual(one.lit);
  });

  it('辅助只预告下一步可通行的门，不把预测当作实际站位', () => {
    const before = after(level01, 5);
    const preview = getMechanismState(level01, before, true);
    const normal = getMechanismState(level01, before, false);
    expect(preview.ready.has('G')).toBe(true);
    expect(normal.ready.size).toBe(0);
    expect(preview.pressed).toEqual(normal.pressed);
    expect(preview.pressed.has('A')).toBe(false);
    expect(getMechanismState(level01, after(level01, 6), false).pressed.has('A')).toBe(true);
  });

  it('第四关玩家站 B 不点亮开关，玩家单踩 F 或影子单踩 B 均不开 D', () => {
    const playerOnB = after(level04, 13);
    expect(getMechanismState(level04, playerOnB, false).pressed.has('B')).toBe(false);

    const toF = ['right', 'down', 'down', 'down', 'down', 'down', 'left', 'left', 'left', 'left'] as const;
    const playerOnF = toF.reduce((state, dir) => step(state, dir, level04).state, createInitialState(level04));
    const awayFromF = ['down', 'up', 'down'] as const;
    const ghostOnB = awayFromF.reduce((state, dir) => step(state, dir, level04).state, playerOnB);
    const playerOnly = getMechanismState(level04, playerOnF, false);
    expect(playerOnly.pressed).toEqual(new Set(['F']));
    expect(playerOnly.unlocked).toBe(false);
    const ghostOnly = getMechanismState(level04, ghostOnB, false);
    expect(ghostOnly.pressed).toEqual(new Set(['B']));
    expect(ghostOnly.unlocked).toBe(false);
  });

  it.each([
    { level: level01, turn: 8, pads: ['A', 'B'] },
    { level: level04, turn: 16, pads: ['B', 'F'] },
  ])('$level.id 同时到位后离开仍显示 D 已打开，撤销至开门前重新锁定', ({ level, turn, pads }) => {
    const atDoor = after(level, turn);
    const opened = getMechanismState(level, atDoor, false);
    expect(opened.pressed).toEqual(new Set(pads));
    expect(opened.unlocked).toBe(true);
    const away = getMechanismState(level, after(level, turn + 1), false);
    expect(away.pressed.size).toBe(0);
    expect(away.unlocked).toBe(true);
    expect(getMechanismState(level, undo(atDoor), false).unlocked).toBe(false);
  });
});
