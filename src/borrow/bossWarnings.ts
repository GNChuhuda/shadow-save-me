import { contestSpeed, project } from './contest';
import { circle, dist, ease, flyTime, mix, type Duel } from './engine';
import {
  body,
  busy,
  clawRadius,
  delay,
  featherRisk,
  nearSeal,
  recoilRisk,
  slashRadius,
  type Finale,
} from './finale';
import type { Point } from './levels';
import { mirrorNetDuration, opposite } from './mirror';
import { covered, planPass, windup, type Pass } from './relay';
import { inNet } from './weave';

export type BossWarning = {
  label: string;
  left?: number;
  tone: 'danger' | 'wait' | 'safe' | 'clock';
  mark?: 'body' | 'bird' | 'core' | 'fire' | 'landing';
  hint?: string;
  riskyRelease?: boolean;
};

const lookahead = 1.3;
function willDevour(f: Finale, pass: Pass, flight: number, until: number) {
  return f.lights[2].out !== null && f.hunger < until && pass.age + f.hunger - flight >= windup;
}

// Predict along the current path only. Reversals, pins and changing birds
// update this estimate immediately. Collision tests still use the real position.
function projectedBody(s: Duel, f: Finale, left: number) {
  if (s.pin !== null) return body(s);
  if (s.flight) {
    const time = s.flight.t + left;
    if (time < flyTime) return mix(s.flight.from, s.flight.to, ease(time / flyTime));
    left = time - flyTime;
  }
  return circle(s.angle + s.dir * contestSpeed(s, f) * left);
}

// Unlike a slash, a net can hurt on entry at any time while it is active.
function approachingNet(s: Duel, f: Finale, center: Point, start: number, end: number) {
  if (s.pin !== null) return inNet(body(s), center);
  // Sample backwards from the expiry time so a grazing pass cannot flicker
  // in and out of the forecast as the start of the lookahead window moves.
  const stop = Math.min(end, lookahead);
  if (start > stop) return false;
  for (let time = stop; time > start; time -= 1 / 120)
    if (inNet(projectedBody(s, f, time), center)) return true;
  return inNet(projectedBody(s, f, start), center);
}

// The scene and the HUD share the same warnings, even with optional trails off.
// A warning describes a potential hit. Only hurt() records actual damage.
export function bossWarnings(s: Duel, f: Finale): BossWarning[] {
  if (!f.phase || s.mode !== 'play' || busy(f)) return [];
  const cues: BossWarning[] = [];
  if (f.phase === 1) {
    if (f.attack === 'feint') {
      cues.push({ label: '虚爪换位', left: f.timer, tone: 'wait' });
    } else if (f.attack === 'feather') {
      const risk = featherRisk(s, f);
      cues.push({
        label: risk ? '飞羽瞄准白燕' : '白燕已避开',
        left: f.timer,
        tone: risk ? 'danger' : 'safe',
        mark: risk ? 'bird' : undefined,
        hint: risk ? '白燕将中箭 · 折返避开紫圈' : '白燕已错开落点 · 保持方向',
      });
    } else if (f.attack === 'claw' && !f.strike && f.target) {
      const risk = dist(projectedBody(s, f, f.timer), f.target) < clawRadius;
      cues.push({
        label: risk ? '巨爪抓小影' : '已避开巨爪',
        left: f.timer,
        tone: risk ? 'danger' : 'safe',
        mark: risk ? 'body' : undefined,
        hint: risk
          ? s.pin === null
            ? '小影将进入红圈 · 注意避开'
            : '红爪锁定小影 · 织墙脱身'
          : undefined,
      });
    }
    const cuts = f.blades.filter((b) => b.left > 0);
    const risky = cuts.find(
      (b) =>
        (s.pin !== null || b.left <= lookahead) &&
        project(b.a, b.b, projectedBody(s, f, b.left)).distance <= slashRadius
    );
    const cut = risky ?? cuts[0];
    if (cut)
      cues.push({
        label: '红线影斩',
        left: cut.left,
        tone: risky ? 'danger' : 'clock',
        mark: risky ? 'body' : undefined,
        hint: risky ? '小影会被斩中 · 避开红线和两端' : undefined,
      });
  } else if (f.phase === 2) {
    const r = s.relay!;
    const pass = r.pass;
    // There is no phase timeout check during a throw or its result animation.
    if (pass) {
      if (pass.result) return [];
      const hit = pass.catchAt;
      const flight = s.flight ? Math.max(0, flyTime - s.flight.t) : 0;
      const left = flight + (hit?.time ?? windup + pass.duration) - pass.age;
      if (willDevour(f, pass, flight, left)) {
        cues.push({
          label: '无相吞火',
          left: f.hunger,
          tone: 'danger',
          mark: 'fire',
          hint: '红环将吞火 · 赶在收拢前接住',
        });
      } else if (!hit || covered(pass, hit)) {
        cues.push({
          label: hit ? '白狐将截火' : '灵火将落地',
          left,
          tone: 'danger',
          mark: 'landing',
          hint: hit ? '白狐封住落点 · 折返改道' : '金乌将错过 · 试试折返',
        });
      } else {
        cues.push({ label: '金乌接火', left, tone: 'safe' });
      }
    } else {
      cues.push({
        label: r.carrying ? '点灯倒数' : '夺火倒数',
        left: f.timer,
        tone: f.timer <= 3 ? 'danger' : 'clock',
        hint:
          r.carrying && f.timer <= 3
            ? nearSeal(s, f) >= 0
              ? '点灯即将超时 · 现在点亮'
              : '点灯即将超时 · 飞向暗灯'
            : undefined,
      });
      // Warn before release as well. A late throw may leave no time to recover.
      const plan = !r.carrying && planPass(s, r);
      if (plan && willDevour(f, plan, flyTime, flyTime + (plan.catchAt?.time ?? windup + plan.duration)))
        cues.push({
          label: '传火会被吞',
          left: f.hunger,
          tone: 'danger',
          riskyRelease: true,
          hint: '等红环收拢后再传火',
        });
      else if (plan && (!plan.catchAt || covered(plan, plan.catchAt)))
        cues.push({ label: plan.catchAt ? '白狐守落点' : '金线会错过', tone: 'wait' });
      else if (!r.carrying && f.attack === 'devour' && f.hunger > windup + flyTime)
        cues.push({ label: '吞火将至', left: f.hunger, tone: 'wait' });
      else if (f.raidTarget >= 0) cues.push({ label: '紫狼袭灯', left: f.raid, tone: 'wait' });
    }
  } else {
    const e = f.echo;
    if (e.net) {
      const risk = approachingNet(s, f, e.net.p, 0, e.net.left);
      cues.push({
        label: '紫网生效中',
        left: e.net.left,
        tone: risk ? 'danger' : 'wait',
        mark: risk ? 'body' : undefined,
        hint: risk ? '小心分身网 · 远离紫色菱形' : undefined,
      });
    }
    for (const action of e.actions) {
      if (action.kind === 'net' && !action.center) continue;
      const left = action.at + delay - f.elapsed;
      const wall = action.kind === 'wall';
      const risk = wall
        ? (s.pin !== null || left <= lookahead) &&
          project(action.a, action.b, opposite(projectedBody(s, f, left))).distance < slashRadius
        : approachingNet(s, f, opposite(action.center!), left, left + mirrorNetDuration);
      cues.push({
        label: wall ? '分身镜斩' : '分身布网',
        left,
        tone: risk ? 'danger' : 'wait',
        mark: risk ? 'body' : undefined,
        hint: risk ? (wall ? '小影会被镜斩击中 · 避开紫线' : '紫网将至 · 离开紫色菱形') : undefined,
      });
    }
    if (recoilRisk(s, f))
      cues.unshift({
        label: '织墙会反震',
        tone: 'danger',
        mark: 'core',
        riskyRelease: true,
        hint: '白线穿过未缚核心 · 先换金乌',
      });
    cues.push(
      f.bound
        ? { label: '核心已缚', left: f.bound, tone: 'safe' }
        : { label: '暗月侵蚀', left: f.timer, tone: f.timer <= 3 ? 'danger' : 'clock' }
    );
  }
  return cues;
}
