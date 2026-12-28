import { drawActor } from './actor';
import { concertSet, drawConcert, overview } from './concertArt';
import { sealed } from './concert';
import { drawSealedPortal, drawLoomStatus } from './goalArt';
import { drawBackdrop } from './backdrop';
import { drawScaffold } from './scaffold';
import { drawLift, drawRail } from './motion';
import { drawPostSet, drawPostAction } from './postArt';
import { drawStormSet, drawStormAction } from './stormArt';
import { glass, starActive, STAR_WINDOW } from './storm';
import { BOX, HEIGHT, REACH, WIDTH, at, type Actor, type Frame, type Theater } from './engine';

type Brush = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function dot(c: Brush, x: number, y: number, r: number, color: string | CanvasGradient, h = r) {
  c.beginPath();
  c.ellipse(x, y, r, h, 0, 0, TAU);
  c.fillStyle = color;
  c.fill();
}

function halo(c: Brush, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color + 'ee');
  g.addColorStop(1, color + '00');
  dot(c, x, y, r, g);
}

function wheel(c: Brush, x: number, y: number, r: number, theta: number, color: string, segments: number) {
  c.save();
  c.translate(x, y);
  c.rotate(theta);
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = color;
  for (let i = 0; i < segments; i++) {
    const major = i % 3 === 0;
    c.fillRect(major ? -2 : -1, -r - 1, major ? 4 : 2, major ? 8 : 4);
    c.rotate(TAU / segments);
  }
  c.restore();
}

function portal(c: Brush, x: number, y: number, time: number, left = false) {
  c.save();
  c.translate(x, y - 59);
  halo(c, 0, 0, 92, '#61ffef');
  c.fillStyle = '#292841';
  for (const i of [-1, 1]) {
    c.fillRect(i * 30 - 6, 34, 12, 25);
    c.fillStyle = '#fed799';
    c.fillRect(i * 30 - 4, 37, 6, 21);
    c.fillStyle = '#292841';
  }
  dot(c, 0, 0, 51, '#282645');
  wheel(c, 0, 0, 49, time * 0.18, '#fbd084', 36);
  const swirl = c.createRadialGradient(0, 0, 0, 0, 0, 41);
  swirl.addColorStop(0, '#11456b');
  swirl.addColorStop(0.7, '#1b937f');
  swirl.addColorStop(1, '#7cfff9');
  dot(c, 0, 0, 41, swirl);
  wheel(c, 0, 0, 39, -time * 0.49, '#b2fff5', 9);
  for (let i = 0; i < 15; i++) {
    const a = i * 4.6 + time;
    const r = 29 * (0.5 + 0.5 * Math.cos(time + i));
    dot(c, Math.cos(a) * r, Math.sin(a) * r, (i % 2) + 1, '#dbfff5ad');
  }
  c.scale((left ? -1 : 1) * (1 + 0.08 * Math.sin(time * 3)), 1);
  c.fillStyle = '#f7ffe5';
  c.fill(new Path2D('M-17 -4H1V-14L17 0 1 14V4H-17Z'));
  c.restore();
}

function star(c: Brush, x: number, y: number, time: number) {
  c.save();
  c.translate(x, y + 4 * Math.sin(time * 2.7));
  halo(c, 0, 0, 34, '#ffb936');
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? 17 : 8.6;
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
  c.strokeStyle = '#994627';
  c.lineWidth = 4;
  c.stroke();
  c.strokeStyle = '#fff6c3';
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = '#ffbd40';
  c.fill();
  dot(c, -3, -2, 3, '#fffacd');
  c.restore();
}

function crate(c: Brush, x: number, y: number) {
  c.save();
  c.translate(x, y);
  dot(c, 0, -1, 62, '#190f2e99', 5);
  for (const side of [-30, 30]) {
    dot(c, side, -9, 10, '#1c2036');
    wheel(c, side, -9, 7, x / 9, '#edbd88', 6);
  }
  const timber = c.createLinearGradient(0, -70, 0, -14);
  timber.addColorStop(0, '#ffcc80');
  timber.addColorStop(1, '#b35024');
  c.fillStyle = timber;
  c.strokeStyle = '#402332';
  c.lineWidth = 4;
  c.beginPath();
  c.roundRect(-BOX + 1, -71, BOX * 2 - 2, 58, 4);
  c.stroke();
  c.fill();
  for (let i = -42; i < 42; i += 12) {
    c.fillStyle = '#77362680';
    c.fillRect(i, -68, 2, 51);
    c.fillStyle = '#ffd18794';
    c.fillRect(i + 2, -68, 2, 51);
  }
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    const p = new Path2D('M-42 -62L42 -22');
    c.lineWidth = 11;
    c.stroke(p);
    c.lineWidth = 7;
    c.strokeStyle = '#f1af60';
    c.stroke(p);
    c.fillStyle = '#36416b';
    c.fillRect(37, -70, 10, 56);
    for (const h of [-63, -21]) dot(c, 42, h, 2.5, '#fff0a0');
    c.restore();
  }
  c.fillStyle = '#ffe190';
  c.fillRect(-BOX, -72, BOX * 2, 4);
  dot(c, 0, -42, 17, '#443342');
  c.strokeStyle = '#ffdf8c';
  c.lineWidth = 3;
  c.stroke(new Path2D('M-10 -42H8M2 -49L10 -42 2 -35'));
  c.restore();
}

function wind(c: Brush, a: Actor, time: number, ghost: number) {
  c.save();
  c.translate(a.x, a.y - 31);
  c.scale(a.facing, 1);
  const color = ghost === 2 ? '#e1ccff' : '#88fdff';
  const sheet = c.createLinearGradient(14, 0, REACH, 0);
  sheet.addColorStop(0, color + 'a0');
  sheet.addColorStop(0.48, color + '4d');
  sheet.addColorStop(1, color + '00');
  c.fillStyle = sheet;
  c.fill(new Path2D('M16 -3Q160 -47 282 -26V28Q150 54 16 3'));
  c.lineCap = 'round';
  for (let i = 0; i < 15; i++) {
    const u = (i * 0.618 + time * 1.28) % 1;
    const x = 18 + u * (REACH - 42);
    const y = (Math.sin(4 * i) * 27 + 5 * Math.sin(time * 5 + i)) * Math.min(1, u * 3.1);
    c.globalAlpha = Math.sin(Math.PI * u);
    c.strokeStyle = i % 3 === 0 ? '#ffffff' : color;
    c.lineWidth = (i % 3) + 1;
    c.beginPath();
    c.moveTo(x - 24 * u, y + 4 * Math.cos(time * 4 + i));
    c.quadraticCurveTo(x, y, x + 22, y - 3);
    c.stroke();
    if (i % 3 === 1) c.stroke(new Path2D(`M${x + 14} ${y - 8}l8 5-7 7`));
  }
  c.restore();
}

function spring(c: Brush, x: number, y: number, time: number, color: string) {
  c.save();
  c.translate(x, y + 4 * Math.sin(time * 4));
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const p = new Path2D('M-9 4L0 -3 9 4M-9 -4L0 -11 9 -4');
  c.lineWidth = 6;
  c.strokeStyle = '#201a44a6';
  c.stroke(p);
  c.lineWidth = 3.5;
  c.strokeStyle = color;
  c.stroke(p);
  c.restore();
}

function burst(c: Brush, f: Frame, age: number) {
  const { x, y } = f.actor;
  const color =
    f.effect === 'lift'
      ? '#ffde5c'
      : f.effect === 'bounce'
        ? '#c8ffff'
        : f.effect === 'blast'
          ? '#f9dfff'
          : '#fff2c5';
  c.save();
  c.globalAlpha = 1 - age;
  for (let i = 0; i < 13; i++) {
    const d = Math.sin(i * 22) * age;
    dot(c, x + 60 * d, y - 5 - age * ((i * 6) % 49), 3.4 * (1 - age) + 1, color);
  }
  c.beginPath();
  c.ellipse(x, y - 2, 24 + age * 38, 5 + age * 5, 0, 0, TAU);
  c.strokeStyle = color;
  c.lineWidth = 4 * (1 - age);
  c.stroke();
  c.restore();
}

function postalPose(game: Theater, tick: number, actor: Actor, ghost: boolean) {
  const ball = game.history[tick].pass;
  if (!ball) return actor;
  const carrying = ghost ? ball.phase === 'carried' : ball.phase === 'held' || ball.phase === 'caught';
  let reach = carrying ? 0.8 : 0;
  for (let i = 0; i < 16 && i <= tick; i++) {
    const frame = game.history[tick - i].pass!;
    if (ghost ? frame.ghostToss : frame.toss) {
      reach = 1 - i / 16;
      break;
    }
  }
  const facing = carrying ? ((ball.x < actor.x ? -1 : 1) as 1 | -1) : actor.facing;
  return { ...actor, reach, facing };
}

/** Static artwork stays on its own canvas. Only the performers and lights move. */
export function createScene(canvas: HTMLCanvasElement, game: Theater) {
  const level = game.level;
  const cache = document.createElement('canvas');
  const scale = Math.min(2, Math.max(1, window.devicePixelRatio));
  cache.width = canvas.width = WIDTH * scale;
  cache.height = canvas.height = HEIGHT * scale;
  const scene = cache.getContext('2d')!;
  scene.scale(scale, scale);
  if (level.concert) concertSet(scene, level);
  else if (level.motion === 'pass') drawPostSet(scene);
  else if (level.motion === 'storm') drawStormSet(scene);
  else {
    drawBackdrop(scene, level.number);
    drawScaffold(scene, level);
  }
  const c = canvas.getContext('2d', { alpha: false })!;
  c.scale(scale, scale);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pan = 0;
  return (tick: number, time: number, reverse: boolean, trail: boolean, preview = 0) => {
    const f = game.history[tick];
    const actor = f.actor;
    const ghosts = game.ghosts(tick);
    const t = reduced ? 0 : time;
    c.drawImage(cache, 0, 0, WIDTH, HEIGHT);
    if (!reduced && !f.storm && !f.pass)
      for (let i = 0; i < 49; i++) {
        const x = (i * 509 + time * (4 + (i % 9))) % WIDTH;
        const y = HEIGHT - ((i * 137 + time * (7 + (i % 17))) % HEIGHT);
        dot(c, x, y, 1 + (i % 2), '#fffbca88');
      }
    if (f.storm) drawStormAction(c, game, tick, t, reduced);
    if (f.performance) drawConcert(c, game, tick, t, trail, ghosts, preview);
    c.save();
    if (f.performance && sealed(level.concert!, f.performance)) {
      drawSealedPortal(
        c,
        level.goal,
        level.platforms.at(-1)!.top,
        f.performance.note,
        level.concert!.notes.length,
        t
      );
    } else {
      if (
        (f.pass && f.pass.phase !== 'caught') ||
        (f.storm && !f.storm.core) ||
        (f.performance && f.performance.note !== level.concert!.notes.length)
      )
        c.globalAlpha = 0.56;
      portal(c, level.goal, level.platforms.at(-1)!.top, t, level.goal < 600);
    }
    c.restore();
    if (!f.spark && (!f.storm || f.storm.glassAge < 0 || starActive(f.storm))) {
      c.save();
      if ((f.storm && !starActive(f.storm)) || (f.pass && !['carried', 'down'].includes(f.pass.phase)))
        c.globalAlpha = 0.48;
      if (f.storm && starActive(f.storm)) {
        c.beginPath();
        c.arc(level.spark.x, level.spark.y, 26, -TAU / 4, TAU * (0.75 - f.storm.glassAge / STAR_WINDOW));
        c.strokeStyle = '#fff3b1';
        c.lineWidth = 3;
        c.stroke();
      }
      star(c, level.spark.x, level.spark.y, t);
      c.restore();
    }
    if (f.crate !== undefined) crate(c, f.crate, level.platforms[0].top);
    if (level.motion === 'rail')
      drawRail(c, f.cable, game.history[tick - 1]?.cable, level.platforms[1].top, t, ghosts[0] ?? actor);

    const cast = [...ghosts, actor];
    for (const a of cast) {
      if (a.grounded) dot(c, a.x, a.y, 25, '#170f38a0', 5);
    }
    if (trail && !f.performance) {
      for (const [n, take] of game.takes.entries()) {
        for (let i = 0; i < take.length; i += 6) {
          const a = take[i].actor;
          if (i > 0 && Math.abs(a.x - take[i - 1].actor.x) + Math.abs(a.y - take[i - 1].actor.y) < 1)
            continue;
          dot(c, a.x, a.y - 4, 2.6, n ? '#f2d8ffb0' : '#baffffc5');
        }
      }
    }
    for (const [i, g] of ghosts.entries()) {
      const color = i === 0 ? '#a1faff' : '#dfc9ff';
      const take = game.takes[i];
      const end = at(take, take.length);
      if (!level.motion && tick < take.length - 1 && Math.hypot(g.x - end.x, g.y - end.y) > 42) {
        c.save();
        c.globalAlpha = 0.53;
        drawActor(c, end, t, i === 0 ? 1 : 2);
        c.restore();
        dot(c, end.x, end.y, 24, color, 2);
      }
      // Stagger silhouettes in depth when several performers share one spot.
      // Keep the actual contact point fixed so the landing cue remains true.
      const overlap = Math.max(0, 1 - Math.hypot(actor.x - g.x, actor.y - g.y) / 54);
      const dx = overlap * (i === 0 && ghosts.length === 2 ? 44 : 25);
      const pose = { ...g, x: g.x - Math.min(dx, g.x - 17) };
      if (g.wind) wind(c, pose, t, i + 1);
      drawActor(c, postalPose(game, tick, pose, true), t, i === 0 ? 1 : 2);
      if (level.motion === 'lift' && i === 0 && actor.y > level.platforms[1].top)
        drawLift(c, pose, game.jumpLead(tick), game.timeToJump(tick));
      if (!level.motion && g.grounded && (!g.wind || g.y > level.platforms[1].top) && tick >= take.length - 1)
        spring(c, g.x, g.y - 81, t, color);
    }
    if (
      actor.wind &&
      !ghosts.some(
        (g) => g.wind && g.facing === actor.facing && Math.hypot(g.x - actor.x, g.y - actor.y) < 22
      )
    )
      wind(c, actor, t, 0);
    if (reverse || f.flight > 0 || actor.vy < -600) {
      c.save();
      for (let i = 4; i > 0; i--) {
        const sample = game.history[tick - i * 2];
        if (sample) {
          c.globalAlpha = 0.33 - i * 0.055;
          drawActor(c, sample.actor, t, reverse ? 2 : 1);
        }
      }
      c.restore();
    }
    drawActor(c, postalPose(game, tick, actor, false), t, 0);
    if (!reduced)
      for (let i = Math.max(0, tick - 20); i <= tick; i++) {
        const past = game.history[i];
        if (past.effect && past.effect !== 'wind') burst(c, past, (tick - i) / 21);
        if (past.spark && !game.history[i - 1]?.spark)
          burst(c, { ...past, actor: { ...past.actor, ...level.spark } }, (tick - i) / 21);
      }
    if (f.pass) drawPostAction(c, game, tick, t, reduced);
    // A narrow portrait display follows the performer. On wider screens the
    // entire set fits without any camera movement.
    let target = Math.min(1, Math.max(0, (actor.x - 210) / 700));
    // Frame the incoming strike as well as the returning runner. Never let
    // the performer go off screen, even if they linger on the high ledge.
    if (
      f.storm?.core &&
      actor.y <= glass.top &&
      actor.x > glass.right &&
      (f.storm.warning?.target === 'bridge' || f.storm.glassAge >= 0)
    ) {
      const visible = (canvas.clientWidth * HEIGHT) / Math.max(1, canvas.clientHeight);
      if (visible < WIDTH) {
        const focus = f.storm.warning?.x ?? (glass.left + glass.right) / 2;
        const desired = (focus + actor.x - visible) / 2;
        const edge = actor.x - visible + 90;
        target = Math.max(
          0,
          Math.min(1, Math.max(edge, Math.min(desired, actor.x - 110)) / (WIDTH - visible))
        );
      }
    }
    const visible = (canvas.clientWidth * HEIGHT) / Math.max(1, canvas.clientHeight);
    if (f.performance?.practice && ghosts.length && visible < WIDTH) {
      const mid = (ghosts[0].x + actor.x) / 2 - visible / 2;
      target = Math.max(
        0,
        Math.min(1, Math.min(actor.x - 65, Math.max(actor.x - visible + 65, mid)) / (WIDTH - visible))
      );
    }
    pan = reduced || !tick ? target : pan + (target - pan) * 0.13;
    if (f.performance && !preview) {
      const offset = (Math.round(100 * pan) / 100) * (WIDTH - visible);
      if (visible < WIDTH - 1) overview(c, game, tick, offset, visible, ghosts);
      drawLoomStatus(c, game, tick, t, visible, offset);
    }
    canvas.style.objectPosition = preview ? '50% 50%' : Math.round(100 * pan) + '% 50%';
  };
}
