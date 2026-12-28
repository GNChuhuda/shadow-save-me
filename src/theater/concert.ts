import type { Actor, Frame, Recording } from './engine';
import type { Platform, TheaterLevel } from './levels';

export const RUNWAY = 514;
export const SEA = 350;
export const MIN_SPAN = 105;
export const MAX_SPAN = 345;
export const WELL = 80;
export const AFTERGLOW = 24;
export const TAPE_OFFSET = 200;
export type Point = { x: number; y: number };
export type Beam = { x: number; pad: number; floor: number };
export interface Concert {
  kind: 'tide' | 'prism' | 'loom' | 'ice' | 'finale';
  // Starting positions on the rehearsal track, in recording order.
  starts: number[];
  reverse?: boolean;
  notes: Point[];
  beams: Beam[];
  spikes: number[];
  rules: string[];
}

type Act = Omit<TheaterLevel, 'motion' | 'slots' | 'id'> & { concert: Concert };

const acts: Act[] = [
  {
    number: 16,
    name: '踏潮',
    description: '借两次浪峰登岸，带回对岸的月光。',
    platforms: [
      { left: 994, right: 1200, top: 172 },
      { left: 0, right: 206, top: 172 },
    ],
    goal: 90,
    spark: { x: 740, y: 186 },
    concert: {
      kind: 'tide',
      starts: [90],
      notes: [{ x: 1100, y: 139 }],
      beams: [],
      spikes: [465, 806],
      rules: [
        '下层控制浪板。跑动、折返和起跳都会被浪板照搬。站稳后留影，上层的你会随板出发。',
        '越过红刺，去右岸取月光，再回左岸。岸太高，试试让浪板先跳，你再从浪峰起跳。',
      ],
    },
  },
  {
    number: 17,
    name: '折光',
    description: '右边的镜片对调三道光幕的颜色，左边的镜片让它们复原。',
    platforms: [
      { left: 0, right: 226, top: 344 },
      { left: 340, right: 514, top: 266 },
      { left: 620, right: 813, top: 345 },
      { left: 936, right: 1200, top: 260 },
    ],
    goal: 1110,
    spark: { x: 547, y: 132 },
    concert: {
      kind: 'prism',
      starts: [76],
      notes: [
        { x: 745, y: 312 },
        { x: 409, y: 233 },
      ],
      spikes: [],
      beams: [
        { x: 300, pad: 300, floor: 360 },
        { x: 550, pad: 650, floor: 360 },
        { x: 900, pad: 300, floor: 360 },
      ],
      rules: [
        '起步前点上方的 ① 或 ② 预览。三个图形从左到右代表三道光幕。跳过下层的蓝菱或粉环，对应的光幕就会短暂熄灭。',
        '先向右取 ①，让蓝菱和粉环对调，再折回取 ② 复原。只有上层光幕换色，下层棱镜始终不动。',
      ],
    },
  },
  {
    number: 18,
    name: '织桥',
    description: '先摘短弦音符，再摘长弦音符。集齐两枚才能打开出口。',
    platforms: [{ left: 1000, right: 1200, top: 176 }],
    goal: 1110,
    spark: { x: 614, y: 182 },
    concert: {
      kind: 'loom',
      starts: [250, 50],
      notes: [
        { x: 405, y: 148 },
        { x: 900, y: 148 },
      ],
      beams: [],
      spikes: [640],
      rules: [
        '正式演出时，先碰到左边的短弦音符，再碰右边的长弦音符。两枚都打勾，出口才会开启。金星可不拿。',
        '录紫影时，第一处跟紧蓝影，第二处多落后一些。两人同时跳，弦才会升高。让白针落进金色区域，再从弦上跳起来碰音符。',
      ],
    },
  },
  {
    number: 19,
    name: '逆流',
    description: '冰舟倒着重演录制。三次破开冰幕，往返取回极光。',
    platforms: [{ left: 0, right: 183, top: 175 }],
    goal: 82,
    spark: { x: 593, y: 139 },
    concert: {
      kind: 'ice',
      starts: [82],
      reverse: true,
      notes: [
        { x: 368, y: 148 },
        { x: 857, y: 148 },
      ],
      beams: [{ x: 603, pad: 603, floor: 400 }],
      spikes: [220],
      rules: [
        '在右端留影，冰舟从录制终点倒放到起点。想好先去哪里，排练时把路线反过来走。末尾等候也会倒放。',
        '每次经过中间的冰幕，都需要影子在蓝纹上跳起。先取左侧音符，折返取右侧，再借冰舟回到左岸。',
      ],
    },
  },
  {
    number: 20,
    name: '合奏',
    description: '蓝影倒放、紫影正放。两次折返，合奏最后三个音符。',
    platforms: [{ left: 1002, right: 1200, top: 175 }],
    goal: 1114,
    spark: { x: 553, y: 182 },
    concert: {
      kind: 'finale',
      starts: [961, 257],
      reverse: true,
      notes: [
        { x: 747, y: 148 },
        { x: 367, y: 148 },
        { x: 951, y: 148 },
      ],
      beams: [],
      spikes: [553],
      rules: [
        '蓝影在右边起步，到最左边留影。它将倒放这一段。紫影正放，从蓝影前方出发，跟着蓝影一起折返。',
        '底轨亮带是紫影的位置范围。两人合跳才能升弦。按顺序演奏右、左、右三个音符，越过红刺，跳上右岸。',
      ],
    },
  },
];
export const concerts: TheaterLevel[] = acts.map((level) => ({
  ...level,
  id: 'theater' + level.number,
  motion: 'concert',
  slots: level.concert.starts.length === 2 ? 2 : 1,
}));

export interface Deck extends Platform {
  x: number;
  solid: boolean;
}
export interface Performance {
  take: number;
  practice: boolean;
  deck?: Deck;
  /** A neutral jump stays over the moving deck until the player steers. */
  follow?: boolean;
  open: number[];
  note: number;
  /** Rewindable evidence for the still-missing note, independent of the final pose. */
  hadLift?: boolean;
  hadSpan?: boolean;
  offKey?: boolean;
  reason?: 'fall' | 'beam' | 'spike';
}

export function performer(take: Recording, tick: number, reverse: boolean) {
  if (reverse) {
    const index = Math.max(0, take.length - 1 - tick);
    const a = take[index].actor;
    return { ...a, vx: index ? -a.vx : 0, vy: index ? -a.vy : 0 };
  }
  return tick < take.length - 1 ? take[tick].actor : { ...take.at(-1)!.actor, vx: 0 };
}

export function partner(stage: Concert, x: number) {
  return x + (stage.reverse ? TAPE_OFFSET : -TAPE_OFFSET);
}
export function span(stage: Concert, blue: number, purple: number) {
  return stage.reverse ? purple - blue : blue - purple;
}

function platform(stage: Concert, players: readonly Actor[]): Deck | undefined {
  if (stage.kind === 'prism') return;
  const [blue, purple] = players;
  const duet = stage.starts.length === 2;
  // During the first rehearsal, project the ideal partner at a fixed offset.
  const other = duet ? (purple?.x ?? partner(stage, blue.x)) : blue.x;
  const d = span(stage, blue.x, other);
  const x = (other + blue.x) / 2;
  const half = duet ? Math.max(8, Math.abs(d) / 2) : 83;
  const height = RUNWAY - Math.max(blue.y, purple?.y ?? blue.y);
  return {
    x,
    left: x - half,
    right: x + half,
    top: SEA - height * 0.9,
    solid: !duet || (d >= MIN_SPAN && d <= MAX_SPAN),
  };
}

export function startConcert(f: Frame, level: TheaterLevel, takes: readonly Recording[]) {
  const stage = level.concert!;
  const practice = takes.length < level.slots;
  const a = f.actor;
  if (practice) {
    a.x = stage.starts[takes.length];
    a.y = RUNWAY;
    if (stage.kind === 'finale' && !takes.length) a.facing = -1;
  }
  const players = takes.map((t, i) => performer(t, 0, !i && !!stage.reverse));
  if (practice) players.push(a);
  const deck = platform(stage, players);
  if (deck && !practice) {
    a.x = deck.x;
    a.y = deck.top;
    if (level.goal < 600 && stage.reverse) a.facing = -1;
  }
  f.performance = { practice, take: takes.length, open: stage.beams.map(() => 0), note: 0, deck };
}

export function project(
  stage: Concert,
  prev: Performance,
  ghosts: readonly Actor[],
  live?: Actor
): Performance {
  const cast = live ? [...ghosts, live] : ghosts;
  const blue = cast[0];
  const open = stage.beams.map(({ pad }, i) =>
    Math.abs(blue.x - pad) <= WELL && RUNWAY - blue.y >= 27 ? AFTERGLOW : Math.max(0, prev.open[i] - 1)
  );
  return { ...prev, deck: platform(stage, cast), open };
}

// Clocks belong to the light sources. Rewire the curtains, not the timers:
// a shard cannot lengthen an opening or reset the recording on rewind.
export function beamSource(stage: Concert, p: Pick<Performance, 'note'>, index: number) {
  return stage.kind === 'prism' && p.note === 1 ? (index === 1 ? 0 : 1) : index;
}

export function sealed(stage: Concert, p: Performance) {
  return (stage.kind === 'loom' || stage.kind === 'prism') && p.note < stage.notes.length;
}

export function missedGoal(level: TheaterLevel, f: Frame) {
  const s = level.concert,
    p = f.performance;
  if (!s || !p || p.practice || !sealed(s, p)) return false;
  const exit = level.platforms.at(-1)!;
  return f.actor.grounded && f.actor.y === exit.top && f.actor.x >= exit.left - 16;
}

export function canKeep(stage: Concert, frame: Frame) {
  const p = frame.performance!;
  if (p.take || !stage.reverse) return true;
  return stage.kind === 'finale' ? frame.actor.x <= 130 : frame.actor.x >= 1020;
}

export function targetSpan(s: Concert, index: number) {
  if (s.kind !== 'loom') return [MIN_SPAN, MAX_SPAN];
  return index === 0 ? [MIN_SPAN, 210] : [240, MAX_SPAN];
}

// Rehearsal has no collected notes. Follow the nearer target on the track.
export function cueIndex(stage: Concert, p: Performance) {
  if (!p.practice || !p.deck || stage.kind !== 'loom') return p.note;
  return p.deck.x > (stage.notes[0].x + stage.notes[1].x) / 2 ? 1 : 0;
}
export function onCrest(frame: Frame) {
  const p = frame.performance;
  return !!(
    p &&
    !p.practice &&
    p.deck?.solid &&
    !frame.failed &&
    frame.actor.grounded &&
    frame.actor.y === p.deck.top &&
    p.deck.top < SEA - 73
  );
}
export function tuned(s: Concert, index: number, d?: Deck) {
  if (!d) return true;
  const [min, max] = targetSpan(s, index);
  const gap = d.right - d.left;
  return d.solid && gap >= min && gap <= max;
}

export function finishConcert(level: TheaterLevel, f: Frame) {
  const st = level.concert!,
    p = f.performance!,
    a = f.actor;
  if (p.practice) return;
  if (st.beams.some(({ x }, i) => !p.open[beamSource(st, p, i)] && Math.abs(a.x - x) < 21)) p.reason = 'beam';
  // Match the tapered teeth. Clearing the shorter outside spikes is safe.
  if (
    st.spikes.some((x) => {
      const distance = Math.abs(x - a.x);
      return distance < 35 && a.y > SEA - 64 + Math.max(0, distance - 12);
    })
  )
    p.reason = 'spike';
  if (a.y > SEA + 56) p.reason = 'fall';
  if (p.reason) {
    f.failed = 1;
    return;
  }
  const near = (v: Point, r: number) => Math.hypot(a.x - v.x, a.y - 32 - v.y) < r;
  if (st.kind === 'loom' && p.deck && st.notes[p.note]) {
    // At least 20 units of lift are needed to touch the note even at the apex.
    // A neutral jump follows the string; allow a running jump from either edge.
    const dx = Math.abs(st.notes[p.note].x - p.deck.x);
    if (p.deck.solid && p.deck.top < SEA - 20 && dx < 190) {
      p.hadLift = true;
      if (tuned(st, p.note, p.deck)) p.hadSpan = true;
    }
  }
  if (st.notes[p.note] && near(st.notes[p.note], 40)) {
    if (tuned(st, p.note, p.deck)) {
      p.note++;
      if (st.kind === 'loom') p.offKey = p.hadLift = p.hadSpan = false;
    } else if (st.kind === 'loom') p.offKey = true;
  }
  if (near(level.spark, 30)) f.spark = true;
  f.won =
    p.note === st.notes.length &&
    a.grounded &&
    a.y === level.platforms.at(-1)!.top &&
    (st.kind === 'loom' ? a.x >= level.goal - 33 : Math.abs(a.x - level.goal) <= 33);
}
