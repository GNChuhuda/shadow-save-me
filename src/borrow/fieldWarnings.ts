import type { BossWarning } from './bossWarnings';
import { foxContact, trickDash } from './deception';
import { avatar, circle, hunterRisk, strikeIn, type Duel } from './engine';
import type { FieldWarning } from './fieldFeedback';
import { raceWarnings } from './raceWarnings';
import { weaveWarnings } from './weaveWarnings';

export type CombatWarning = BossWarning | FieldWarning;

export function fieldWarnings(s: Duel): FieldWarning[] {
  if (s.mode !== 'play' || s.finale) return [];
  if (s.weave) return weaveWarnings(s, s.weave);
  if (s.contest || s.relay) return raceWarnings(s);
  if (s.flight) return [];

  const cues: FieldWarning[] = [];
  for (const h of s.foes) {
    if (!h.hp || (h.phase !== 'aim' && h.phase !== 'dash')) continue;
    const r = s.trick;
    if (r) {
      if (r.feint) return [{ label: '白狐佯攻', tone: 'wait' }];
      const left = h.timer + (h.phase === 'aim' ? trickDash : 0);
      const predicted = circle(s.pin ?? s.angle + s.dir * s.level.speed * left);
      const contact = foxContact(r, h.lock, predicted);
      if (contact === 'underLamp' || contact === 'whiteFox') {
        return [
          {
            label: contact === 'underLamp' ? '白狐扑灯下' : '白狐扑小影',
            left,
            tone: 'danger',
            mark: avatar(s),
            hint:
              contact === 'underLamp'
                ? s.pin === null
                  ? '红眼真冲 · 避开灯下'
                  : '红眼真冲 · 拔钉离开灯下'
                : s.pin === null
                  ? '红眼真冲 · 钉住或折返'
                  : '红眼锁定 · 拔钉躲避',
          },
        ];
      }
      return [
        {
          label: r.focus >= 0 ? '引狐撞灯' : contact === 'hidden' ? '暗处藏身' : '已避开白狐',
          tone: 'safe',
          left,
          hint: contact === 'hidden' ? '保持路线 · 暗处能藏身' : '保持路线 · 避开红圈',
        },
      ];
    }
    const left = strikeIn(h);
    const wolf = h.kind === 'wolf';
    if (hunterRisk(s, h, left)) {
      cues.push({
        label: wolf ? '紫狼抢鸟影' : '赤狐扑小影',
        left,
        tone: 'danger',
        mark: wolf ? circle(s.angle) : avatar(s),
      });
    } else {
      cues.push({ label: wolf ? '已避开紫狼' : '已避开赤狐', left, tone: 'safe' });
    }
  }
  return cues;
}
