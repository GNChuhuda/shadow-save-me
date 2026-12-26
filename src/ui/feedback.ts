import {
  bridgeAxis,
  echoPosition,
  getFarGhost,
  getGhost,
  getInstantGate,
  getPlayer,
  getTile,
  getTurn,
  isExitDoorOpen,
  isInstantGateReady,
  isSealLit,
  nextBeat,
  mirrorAxis,
  pointsEqual,
} from '../core/rules';
import type { GameState, StepResult } from '../core/types';
import type { LevelDefinition } from '../levels/schema';
import { usesPreviewRing } from './echoTrail';

export interface Feedback {
  readonly message: string;
  readonly success: boolean;
}

export interface FeedbackOptions {
  /** Also reveal when a gate's condition lines up for the very next step. */
  readonly assist?: boolean;
  readonly showTrail?: boolean;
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
  const who = level.mechanics.dualEcho ? '紫影' : '影子';
  const echoes = door && `${door.farSwitch ? '蓝影踩 ' + door.farSwitch + '、' : ''}${who}踩 ${door.ghostSwitch}`;
  const lock = door && `${echoes}、你踩 ${door.playerSwitch}`;

  switch (result.event) {
    case 'already-won':
      return {
        message: `第 ${level.number} 关已完成。`,
        success: true,
      };
    case 'wall-blocked':
      return { message: '前面是墙，这步不计数。', success: false };
    case 'bridge-blocked': {
      const direction = bridgeAxis(state, level, 1) === 'horizontal' ? '左右' : '上下';
      return { message: `下一步桥面只允许${direction}进入。撞桥不计步。`, success: false };
    }
    case 'far-ghost-appeared':
      if (level.mechanics.rotatingBridges && getTile(level, getPlayer(state)) === 'P') {
        return { message: '两个影子都将经过 P。金色箭头标出转桥的那一步。', success: true };
      }
      return { message: '蓝影出现了。顶部两排箭头分别预告紫影和蓝影的脚步。', success: true };
    case 'mirror-flipped': {
      const vertical = mirrorAxis(state) === 'ud';
      const name = vertical ? '上下' : '左右';
      if (!options.showTrail) {
        return { message: `已切到${name}镜像。影子将在 ${level.delay} 步后换镜。`, success: true };
      }
      const color = vertical ? '金色' : '青色';
      return { message: `已切到${name}镜像。${level.delay} 步后跳到${color}菱形。`, success: true };
    }
    case 'pulse-blocked':
      return { message: `下一步是第 ${nextBeat(state)} 拍，${result.pulse} 号闸关闭。撞闸不计步。`, success: false };
    case 'echo-gate-blocked':
      return {
        message:
          gate?.blockedMessage ??
          '进门时，影子要踩在对应开关上。',
        success: false,
      };
    case 'floor-blocked':
      return {
        message: '影子踩塌了这块地板。此步未计入回合。',
        success: false,
      };
    case 'exit-door-blocked':
      if (door?.secondPlayerSwitch) {
        const pending = [door.playerSwitch, door.secondPlayerSwitch].filter((tile) => !isSealLit(state, tile));
        return { message: `还需点亮 ${pending.join(' 和 ')}。等${echoes} 时踩星印。`, success: false };
      }
      return {
        message: door
          ? `${lock}，同时开 ${door.tile}。`
          : '出口门还锁着。',
        success: false,
      };
    case 'seal-lit': {
      const first = state.firstSeal?.tile;
      const other = first === door?.playerSwitch ? door?.secondPlayerSwitch : door?.playerSwitch;
      return { message: `★ ${first} 已点亮。下次让${echoes}，你踩 ${other}。`, success: true };
    }
    case 'door-unlocked':
      if (door?.secondPlayerSwitch) return { message: `★ 双星已点亮，${door.tile} 永久开启！`, success: true };
      return {
        message: door
          ? `${lock}，${door.tile} 已永久开启！`
          : '出口门已永久开启！',
        success: true,
      };
    case 'won':
      return {
        message: `通关！共走了 ${getTurn(state)} 步。`,
        success: true,
      };
    case 'echo-gate-passed':
      return {
        message: gate?.passedMessage ?? '✦ 成功穿过回声门！',
        success: true,
      };
    case 'ghost-appeared':
    case 'standing-on-a': {
      // The echo often appears on the same turn the player first reaches a switch.
      const tile = result.switchTile ?? getTile(level, echoPosition(getPlayer(state), level, mirrorAxis(state)));
      if (level.mechanics.dualEcho) {
        const match = level.mechanics.instantGates.find(g => g.ghostSwitch === tile || g.farSwitch === tile);
        if (match) {
          const far = match.farSwitch === tile;
          return { message: `${far ? '蓝影' : '紫影'}将在 ${level.delay * (far ? 2 : 1)} 步后踩 ${tile}，对应 ${match.tile} 门。`, success: false };
        }
        return { message: '紫影出现了，蓝影再过三步就到。', success: false };
      }
      const target = level.mechanics.instantGates.find((gate) => gate.ghostSwitch === tile);
      if (!target && usesPreviewRing(level, options.showTrail ?? false)) {
        return { message: '影子出现了！光圈标出它的下一步。', success: false };
      }
      if (!target && !options.showTrail) {
        return { message: '影子出现了。可在上方开启轨迹。', success: false };
      }
      if (!target && level.mechanics.rotate) return { message: '右院的 1、2、3 是顺时针转过 90° 的三步。', success: false };
      if (!target && level.mechanics.switchableMirror) return { message: '右岸按 1、2、3 落脚。青色 ↔ 左右镜，金色 ↕ 上下镜。', success: false };
      if (!target) return { message: '沿亮线看 1、2、3，就是影子接下来的三步。', success: false };
      // Let players infer the matching squares after the opening demonstration.
      if (level.mechanics.mirror && !options.assist) {
        return { message: `已走 ${getTurn(state)} 步。`, success: false };
      }
      if (options.assist && isInstantGateReady(state, level, target.tile)) {
        return { message: `下一步影子踩 ${tile}，可进 ${target.tile}。`, success: true };
      }
      if (door?.secondPlayerSwitch && tile === door.ghostSwitch && !isExitDoorOpen(state)) {
        return { message: `${level.delay} 步后影子踩 ${tile}，你能赶到哪颗星？`, success: false };
      }
      if (door && tile === door.ghostSwitch && !isExitDoorOpen(state)) {
        return {
          message: `${level.delay} 步后影子踩 ${tile}，你可进 ${target.tile}，或同时踩 ${door.playerSwitch} 开 ${door.tile}。`,
          success: false,
        };
      }
      return {
        message: `${level.delay} 步后影子踩 ${tile}，那一步可进 ${target.tile}。`,
        success: false,
      };
    }
    case 'standing-on-b-without-ghost':
      if (door?.secondPlayerSwitch) {
        const tile = getTile(level, getPlayer(state))!;
        if (isSealLit(state, tile)) return { message: `★ ${tile} 已点亮，离开后仍会亮着。`, success: true };
        if (door.farSwitch) {
          const blue = pointsEqual(getFarGhost(state, level), level.positions.markers[door.farSwitch]);
          const purple = pointsEqual(getGhost(state, level), level.positions.markers[door.ghostSwitch]);
          return {
            message: `${tile} 未亮。蓝影${blue ? '已' : '没'}踩 ${door.farSwitch}，紫影${purple ? '已' : '没'}踩 ${door.ghostSwitch}。`,
            success: false,
          };
        }
        return { message: `你到了 ${tile}，影子还没踩中 ${door.ghostSwitch}。`, success: false };
      }
      if (door && isExitDoorOpen(state)) {
        return { message: `${door.tile} 已永久开启。`, success: true };
      }
      if (door && level.mechanics.dualEcho) return { message: `${lock}，要在同一步到位。`, success: false };
      return {
        message: door
          ? `你已踩到 ${door.playerSwitch}。影子要同时踩 ${door.ghostSwitch} 才能开 ${door.tile}。`
          : '还需要影子同时踩住另一个开关。',
        success: false,
      };
    case 'moved': {
      const turn = getTurn(state);
      if (door && !isExitDoorOpen(state) && getTile(level, getPlayer(state)) === level.mechanics.exit.tile) {
        return { message: `出口仍锁着。先让${lock}，同时开 ${door.tile}。`, success: false };
      }
      // A collapse changes the map for good, so it is always reported, assist or not.
      if (result.collapsed) {
        return {
          message: `已走 ${turn} 步。影子踩塌了一块地板。`,
          success: false,
        };
      }
      if (level.mechanics.rotatingBridges) {
        const near = getGhost(state, level), far = getFarGhost(state, level);
        const nearPressed = near && getTile(level, near) === 'P';
        const farPressed = far && getTile(level, far) === 'P';
        if (nearPressed || farPressed) {
          const axis = bridgeAxis(state, level) === 'horizontal' ? '横' : '竖';
          const actor = nearPressed && farPressed ? '双影同时' : nearPressed ? '紫影' : '蓝影';
          return { message: `${actor}踩 P，桥面现在是${axis}向。`, success: true };
        }
        if (getTile(level, getPlayer(state)) === 'P') {
          return { message: '已踩 P。紫影三步后到，蓝影六步后到。', success: false };
        }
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
            ? `${readyGates.map((candidate) => candidate.tile).join('、')} 门将在下一步对齐。`
            : `已走 ${turn} 步。`,
        success: false,
      };
    }
  }
}
