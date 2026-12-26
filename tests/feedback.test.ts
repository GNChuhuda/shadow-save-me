import { describe, expect, it } from 'vitest';
import { createInitialState, step } from '../src/core/engine';
import { isInstantGateReady } from '../src/core/rules';
import type { Direction, GameState } from '../src/core/types';
import { level01 } from '../src/levels/level01';
import { level02 } from '../src/levels/level02';
import { level03 } from '../src/levels/level03';
import { level04 } from '../src/levels/level04';
import { level06 } from '../src/levels/level06';
import { level07 } from '../src/levels/level07';
import type { LevelDefinition } from '../src/levels/schema';
import { feedbackForEvent } from '../src/ui/feedback';

function follow(route: readonly Direction[], level: LevelDefinition): GameState {
  return route.reduce(
    (state, direction) => step(state, direction, level).state,
    createInitialState(level),
  );
}

describe('反馈文字与辅助显示', () => {
  // 离开 A 两步后，影子下一步会回到 A：此刻回声门是对齐的。
  const aligned = follow(['down', 'down', 'right', 'left', 'up'], level01);
  const gateAlignedMove = step(follow(['down', 'down', 'right', 'left'], level01), 'up', level01);

  it.each([[level06, 7], [level07, 11]] as const)('镜像关 $0.id 仅在辅助开启时预告对称位置的开关', (level, turn) => {
    const before = follow(level.verifiedRoute.slice(0, turn - 1), level);
    const moved = step(before, level.verifiedRoute[turn - 1], level);
    expect(moved.switchTile).toBe('A');
    expect(feedbackForEvent(moved, moved.state, level).message).toBe(`已走 ${turn} 步。`);
    expect(feedbackForEvent(moved, moved.state, level, { assist: true }).message).toContain('影子踩 A');
  });

  it('第一关出现影子时，提示与光圈或三步轨迹一致', () => {
    const result = step(follow(['down', 'down'], level01), 'down', level01);
    expect(result.event).toBe('ghost-appeared');
    expect(feedbackForEvent(result, result.state, level01).message).toContain('光圈');
    const visible = feedbackForEvent(result, result.state, level01, { showTrail: true });
    expect(visible.message).toContain('1、2、3');
    expect(visible.message).not.toContain('光圈');
  });

  it('踩换镜台立即显示新镜面', () => {
    for (const [turn, mode, color] of [[12, '上下', '金色'], [18, '左右', '青色']] as const) {
      const before = follow(level07.verifiedRoute.slice(0, turn - 1), level07);
      const result = step(before, level07.verifiedRoute[turn - 1], level07);
      const { message } = feedbackForEvent(result, result.state, level07, { showTrail: true });
      expect(message).toContain(`已切到${mode}镜像`);
      expect(message).toContain(`3 步后跳到${color}菱形`);
      const hidden = feedbackForEvent(result, result.state, level07, { showTrail: false });
      expect(hidden.message).toContain(`已切到${mode}镜像`);
      expect(hidden.message).not.toContain('菱形');
    }
  });

  it('测试前提：这确实是一步普通移动，且门已经对齐', () => {
    expect(gateAlignedMove.moved).toBe(true);
    expect(gateAlignedMove.event).toBe('moved');
    expect(isInstantGateReady(aligned, level01, 'G')).toBe(true);
  });

  it('辅助显示关闭时，普通移动不会透露门已经对齐', () => {
    const feedback = feedbackForEvent(gateAlignedMove, aligned, level01, { assist: false });

    expect(feedback.message).toBe('已走 5 步。');
  });

  it('辅助显示开启时，门对齐的那一步会给出提示', () => {
    const feedback = feedbackForEvent(gateAlignedMove, aligned, level01, { assist: true });

    expect(feedback.message).toContain('G');
    expect(feedback.message).toContain('对齐');
  });

  it('重回 A 时，辅助优先提示眼前的 G 通行机会', () => {
    const before = follow(level01.verifiedRoute.slice(0, 4), level01);
    const onA = step(before, 'down', level01);
    expect(feedbackForEvent(onA, onA.state, level01, { assist: true }).message).toContain('下一步影子踩 A，可进 G');
    expect(feedbackForEvent(onA, onA.state, level01, { assist: false }).message).not.toContain('下一步');
  });

  it('关卡里常驻显示的文字不直接点破解法，答案留给提示系统', () => {
    const alwaysVisible = (level: LevelDefinition): string =>
      [
        level.tagline,
        level.description,
        level.initialFeedback,
        ...level.guide.steps,
        level.guide.detail,
        ...level.mechanics.instantGates.map((gate) => gate.blockedMessage),
        ...level.mechanics.instantGates.map((gate) => gate.passedMessage),
      ].join(' ');

    expect(alwaysVisible(level02)).not.toMatch(/A 后立即|从 A 向右|[↑↓←→]{2}/);
    expect(level02.hints[1]).toContain('踩 A 后立即');
    expect(alwaysVisible(level01)).not.toContain('绕路');
    expect(level02.hints[2]).toContain('↑ ↑ ↑ → →');
  });

  it('影子踩塌地板会如实告知，不依赖辅助显示', () => {
    const before = follow(level03.verifiedRoute.slice(0, 3), level03);
    const collapse = step(before, 'left', level03);

    expect(collapse.collapsed).toHaveLength(1);
    for (const assist of [false, true]) {
      const feedback = feedbackForEvent(collapse, collapse.state, level03, { assist });
      expect(feedback.message).toContain('踩塌');
      expect(feedback.message).toContain('已走 4 步');
    }
  });

  it('被塌陷挡住时说明原因，并提示这一步没有计入回合', () => {
    const beside = follow(
      [...level03.verifiedRoute.slice(0, 4), 'down', 'down', 'down', 'down', 'left', 'left', 'right'],
      level03,
    );
    const blocked = step(beside, 'right', level03);
    const feedback = feedbackForEvent(blocked, beside, level03);

    expect(feedback.message).toContain('踩塌');
    expect(feedback.message).toContain('未计入回合');
    expect(feedback.success).toBe(false);
  });

  it('出口门的提示文字跟随本关实际使用的开关', () => {
    const junction = follow(['right', 'down', 'down', 'down', 'down', 'down', 'left', 'left', 'left'], level04);
    const onF = step(junction, 'left', level04);
    const feedback = feedbackForEvent(onF, onF.state, level04);

    expect(feedback.message).toContain('F');
    expect(feedback.message).toContain('B');
  });

  it('第四关提示区分两人的位置，并说明共同开启 D', () => {
    expect(level04.initialFeedback).toMatch(/影子踩 B.*你踩 F.*同时.*D/);
    const beforeB = follow(level04.verifiedRoute.slice(0, 12), level04);
    const onB = step(beforeB, 'down', level04);
    const feedback = feedbackForEvent(onB, onB.state, level04);
    expect(feedback.message).toMatch(/影子踩 B.*进 I.*同时踩 F 开 D/);
  });

  it('第四关永久开门后再踩 F，不再提示影子缺席', () => {
    const afterUnlock = follow(level04.verifiedRoute.slice(0, 17), level04);
    const backToF = step(afterUnlock, 'left', level04);
    const feedback = feedbackForEvent(backToF, backToF.state, level04);
    expect(feedback.message).toContain('D 已永久开启');
    expect(feedback.success).toBe(true);
  });

  it('未开 D 就从 I 抵达终点，应解释出口为何不通', () => {
    const before = follow([
      ...level04.verifiedRoute.slice(0, 13), 'left', 'right', 'down', 'down', 'right',
      ...level04.verifiedRoute.slice(40, 45),
    ], level04);
    const exit = step(before, 'up', level04);
    expect(exit.state.won).toBe(false);
    expect(feedbackForEvent(exit, exit.state, level04).message).toContain('出口仍锁着');
  });
});
