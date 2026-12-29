import { contestTargets, den, denRadius } from './contest';
import { avatar, dist, flyTime, type Duel } from './engine';
import type { FieldWarning } from './fieldFeedback';
import { covered, forecast, planPass, windup, type Pass, type Relay } from './relay';

// The gold bird becomes active when the white rebound lands. A turn queued
// during that rebound already changes which side of the fox it will cross.
function passWarning(s: Duel, r: Relay, pass: Pass): FieldWarning {
  const beforeSwap = !r.pass || !!s.flight;
  const angle = beforeSwap ? r.other : s.angle;
  const dir = beforeSwap ? r.otherDir : s.dir;
  const queued = s.flight && s.queued === 'turn';
  const hit = queued ? forecast(pass, angle, -dir) : pass.catchAt;
  const flight = s.flight ? Math.max(0, flyTime - s.flight.t) : 0;
  const left = r.pass ? flight + (hit?.time ?? windup + pass.duration) - pass.age : undefined;
  if (hit && !covered(pass, hit)) {
    return {
      label: '金乌可接火',
      tone: 'safe',
      left,
      hint: r.pass ? '保持方向 · 金乌可接火' : undefined,
    };
  }
  const turn = queued ? undefined : forecast(pass, angle, -dir);
  const canSave = turn && !covered(pass, turn);
  return {
    label: hit ? '白狐将截火' : '灵火将落地',
    left,
    tone: r.pass ? 'danger' : 'wait',
    mark: hit?.p ?? pass.end,
    hint: canSave
      ? r.pass
        ? '现在折返 · 金乌可接火'
        : '拔钉后立刻折返接火'
      : r.pass
        ? undefined
        : '先调整金线 · 再拔钉',
    riskyRelease: !r.pass && !canSave,
  };
}

export function raceWarnings(s: Duel): FieldWarning[] {
  const r = s.contest ?? s.relay;
  if (!r || s.finale || s.mode !== 'play' || s.relay?.reset) return [];
  const pass = s.relay?.pass;
  if (s.relay && pass) return pass.result ? [] : [passWarning(s, s.relay, pass)];
  if (s.flight) return [];

  const cues: FieldWarning[] = [];
  const wolf = s.foes[0];
  if (s.contest?.carrying && contestTargets(s, s.contest).length) {
    cues.push({ label: '反击会丢火', tone: 'danger', mark: avatar(s), riskyRelease: true });
  }
  if (s.relay) {
    const plan = planPass(s, s.relay);
    if (plan) cues.push(passWarning(s, s.relay, plan));
  }

  // Both aiming and dodging change the wolf's time to the altar. Report
  // proximity rather than promising an arrival time that may drift.
  if (r.stolen) {
    const near = dist(wolf.p, den) - denRadius <= (s.contest ? 0.34 : 0.19);
    cues.push(
      near
        ? { label: r.wolf === 2 ? '紫狼将取胜' : '紫狼将得分', tone: 'danger', mark: den }
        : { label: '紫狼运火', tone: 'wait' }
    );
  } else if (r.carrying && wolf.timer <= 0.5 && dist(wolf.p, avatar(s)) <= 0.68) {
    cues.push({
      label: '紫狼逼近',
      tone: 'danger',
      mark: wolf.p,
      hint: cues.length ? undefined : '小心被抢 · 带火远离紫狼',
    });
  }
  return cues;
}
