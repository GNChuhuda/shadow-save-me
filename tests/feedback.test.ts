import { describe, expect, it } from 'vitest';
import { createInitialState, step } from '../src/core/engine';
import { isInstantGateReady } from '../src/core/rules';
import type { Direction, GameState } from '../src/core/types';
import { level01 } from '../src/levels/level01';
import { level02 } from '../src/levels/level02';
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

    expect(alwaysVisible(level02)).not.toContain('岔路');
    expect(alwaysVisible(level02)).not.toContain('两条');
    expect(alwaysVisible(level01)).not.toContain('绕路');
    expect(level02.hints[2]).toContain('↓ ↓ → → ↑');
  });
});
