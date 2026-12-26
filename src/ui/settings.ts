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

/** The player's explicit choice for assist display, or null when they never toggled it. */
export function loadAssistOverride(): boolean | null {
  const value = read('assist');
  return value === 'on' ? true : value === 'off' ? false : null;
}

export function saveAssistOverride(enabled: boolean): void {
  write('assist', enabled ? 'on' : 'off');
}

export function loadMuted(): boolean {
  return read('muted') === 'on';
}

export function saveMuted(muted: boolean): void {
  write('muted', muted ? 'on' : 'off');
}

export interface LevelProgress {
  readonly completed: boolean;
  readonly bestTurns: number | null;
  readonly routeBests?: Readonly<Record<string, number>>;
}

// The remade fifth level keeps its public id. Keep scores separate so that
// even an older tab saving a win cannot replace the new layout's scores.
const LEVEL05_SCORES = 'level05-v2';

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
  const { [LEVEL05_SCORES]: current, ...progress } = readScores();
  if (current) {
    progress.level05 = current;
  } else if (progress.level05) {
    progress.level05 = { completed: progress.level05.completed, bestTurns: null };
  }
  return progress;
}

export function recordWin(levelId: string, turns: number, routeId?: string): LevelProgress {
  const progress = readScores();
  const key = levelId === 'level05' ? LEVEL05_SCORES : levelId;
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
