// Small preferences kept in the browser. When storage is unavailable (private
// mode, tests) the game still runs, the choices just do not persist.

const PREFIX = 'shadow-save-me:';

function storage(): Storage | undefined {
  try {
    return typeof globalThis.localStorage === 'undefined'
      ? undefined
      : globalThis.localStorage;
  } catch {
    return undefined;
  }
}

function read(key: string): string | null {
  try {
    return storage()?.getItem(PREFIX + key) ?? null;
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    storage()?.setItem(PREFIX + key, value);
  } catch {
    // Nothing to do without storage.
  }
}

export function loadThreadBest(): number {
  const n = Number(read('thread-best'));
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
}

export function saveThreadBest(score: number): void {
  if (Number.isSafeInteger(score) && score > loadThreadBest()) write('thread-best', String(score));
}

export function loadDropsBest(): number {
  const n = Number(read('drops-best'));
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
}

export function saveDropsBest(score: number): void {
  if (Number.isSafeInteger(score) && score > loadDropsBest()) write('drops-best', String(score));
}

/** The player's explicit choice for assist display, or null when they never toggled it. */
export function loadAssistOverride(): boolean | null {
  const value = read('assist');
  return value === 'on' ? true : value === 'off' ? false : null;
}

export function saveAssistOverride(enabled: boolean): void {
  write('assist', enabled ? 'on' : 'off');
}

export function loadTrailEnabled(): boolean {
  return read('trail') === 'on';
}

export function saveTrailEnabled(enabled: boolean): void {
  write('trail', enabled ? 'on' : 'off');
}

export function loadLettersEnabled(): boolean {
  return read('letters') !== 'off';
}

export function saveLettersEnabled(enabled: boolean): void {
  write('letters', enabled ? 'on' : 'off');
}

export function loadMuted(): boolean {
  return read('muted') === 'on';
}

export function saveMuted(muted: boolean): void {
  // Preserve the old shared preference before the first effects-only change.
  if (read('music-muted') === null) saveMusicMuted(loadMuted());
  write('muted', muted ? 'on' : 'off');
}

export function loadMusicMuted(): boolean {
  return (read('music-muted') ?? read('muted')) === 'on';
}

export function saveMusicMuted(muted: boolean): void {
  write('music-muted', muted ? 'on' : 'off');
}

export interface LevelProgress {
  readonly completed: boolean;
  readonly bestTurns: number | null;
  readonly routeBests?: Readonly<Record<string, number>>;
}

// Public level ids stay stable. A redesigned map has its own score key so a
// win in an older tab cannot overwrite best turns for the current layout.
const SCORE_KEYS = new Map([
  ['level03-v2', 'level03-v3'],
  ['level04-v2', 'level04-v3'],
  ['level05', 'level05-v2'],
  ['level06', 'level06-v2'],
  ['level07', 'level07-v2'],
  ['level09', 'level09-v2'],
]);

function readScores(): Record<string, LevelProgress> {
  try {
    const parsed: unknown = JSON.parse(read('progress') ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, LevelProgress>)
      : {};
  } catch {
    return {};
  }
}

export function loadProgress(): Readonly<Record<string, LevelProgress>> {
  const progress = readScores();
  for (const [levelId, key] of SCORE_KEYS) {
    if (progress[key]) {
      progress[levelId] = progress[key];
      delete progress[key];
    } else if (progress[levelId]) {
      // Keep credit for a past win without comparing different puzzles.
      progress[levelId] = { completed: progress[levelId].completed, bestTurns: null };
    }
  }
  return progress;
}

export function recordWin(levelId: string, turns: number, routeId?: string): LevelProgress {
  const progress = readScores();
  const key = SCORE_KEYS.get(levelId) ?? levelId;
  const previous = progress[key]?.bestTurns ?? null;
  const routeBests = { ...progress[key]?.routeBests };
  if (routeId) routeBests[routeId] = Math.min(routeBests[routeId] ?? turns, turns);
  progress[key] = {
    completed: true,
    bestTurns: previous === null ? turns : Math.min(previous, turns),
    routeBests,
  };
  write('progress', JSON.stringify(progress));
  return progress[key];
}
