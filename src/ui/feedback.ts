import { getInstantGate, getTurn, isInstantGateReady } from '../core/rules';
import type { GameState, StepResult } from '../core/types';
import type { LevelDefinition } from '../levels/schema';

export interface Feedback {
  readonly message: string;
  readonly success: boolean;
}

export interface FeedbackOptions {
  /** Also reveal when a gate's condition lines up for the very next step. */
  readonly assist?: boolean;
}

export function initialFeedback(level: LevelDefinition): string {
  return level.initialFeedback;
}

export function feedbackForEvent(
  result: StepResult,
  state: GameState,
  level: LevelDefinition,
  options: FeedbackOptions = {},
): Feedback {
  const gate = result.gate
    ? getInstantGate(level, result.gate.tile)
    : undefined;
  const door = level.mechanics.persistentDoor;

  switch (result.event) {
    case 'already-won':
      return {
        message: `第 ${level.number} 关已经完成。可以再玩一次，或返回关卡选择。`,
        success: true,
      };
    case 'wall-blocked':
      return { message: '前面是墙壁。换一条路线，想想怎样用空间绕路来调整影子的时间。', success: false };
    case 'echo-gate-blocked':
      return {
        message:
          gate?.blockedMessage ??
          '⌛ 回声门拒绝通行：这一步结束时，影子没有站在对应开关上。',
        success: false,
      };
    case 'floor-blocked':
      return {
        message: '这块地板已经被影子踩塌，不能再通行。此步未计入回合。',
        success: false,
      };
    case 'exit-door-blocked':
      return {
        message: `出口门还锁着：只有影子在 ${door?.ghostSwitch ?? 'A'}、你站在 ${door?.playerSwitch ?? 'B'} 的同一回合，它才会永久开启。`,
        success: false,
      };
    case 'door-unlocked':
      return {
        message: `✦ 双线同步成功！影子在 ${door?.ghostSwitch ?? 'A'}，你在 ${door?.playerSwitch ?? 'B'}，出口门 ${door?.tile ?? 'D'} 已永久解锁！`,
        success: true,
      };
    case 'won':
      return {
        message: `通关！共走了 ${getTurn(state)} 步。你完成了“${level.title}”的时间同步。`,
        success: true,
      };
    case 'echo-gate-passed':
      return {
        message: gate?.passedMessage ?? '✦ 成功穿过回声门！',
        success: true,
      };
    case 'ghost-appeared':
      return {
        message: `影子出现了！标记圈是影子下一步的位置。它每一拍都在复现你 ${level.delay} 步前的站位。`,
        success: false,
      };
    case 'standing-on-a':
      return {
        message: `你站到了 ${result.switchTile ?? 'A'}。影子要 ${level.delay} 步后才会跟到这里，留意它下一步会出现在哪。`,
        success: false,
      };
    case 'standing-on-b-without-ghost':
      return {
        message: `你在 ${door?.playerSwitch ?? 'B'}，但影子没在 ${door?.ghostSwitch ?? 'A'}。需要让两个位置在同一回合满足条件。`,
        success: false,
      };
    case 'moved': {
      const turn = getTurn(state);
      // A collapse changes the map for good, so it is always reported, assist or not.
      if (result.collapsed) {
        return {
          message: `已走 ${turn} 步。影子踩塌了一块易碎地板，那里不能再通行了。`,
          success: false,
        };
      }
      if (!options.assist) {
        return { message: `已走 ${turn} 步。`, success: false };
      }
      const readyGates = level.mechanics.instantGates.filter((candidate) =>
        isInstantGateReady(state, level, candidate.tile),
      );
      return {
        message:
          readyGates.length > 0
            ? `第 ${turn} 步：${readyGates.map((candidate) => candidate.tile).join('、')} 门的下一步条件已经对齐。`
            : `已走 ${turn} 步。`,
        success: false,
      };
    }
  }
}
