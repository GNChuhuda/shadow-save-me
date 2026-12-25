import { pointsEqual } from '../core/rules';
import type { GameState } from '../core/types';
import type { LevelDefinition, RouteChoice } from '../levels/schema';
import type { LevelProgress } from './settings';

/** Use only the final path, so a detour removed by undo or rewind earns no credit. */
export function completedRoute(level: LevelDefinition, state: GameState): RouteChoice | undefined {
  if (!state.won || !level.routes) return;
  // Crossing an unlit pad on the way back does not count towards the order.
  if (level.mechanics.persistentDoor?.secondPlayerSwitch) {
    return level.routes.find(({ via }) => via === state.firstSeal?.tile);
  }
  for (const [turn, point] of state.path.entries()) {
    const match = level.routes.find(({ via, afterUnlock }) =>
      (!afterUnlock || (state.doorUnlockedAt !== null && turn >= state.doorUnlockedAt)) &&
      pointsEqual(point, typeof via === 'string' ? level.positions.markers[via] : via),
    );
    if (match) return match;
  }
}

export function routeBadges(level: LevelDefinition, progress?: LevelProgress, currentId?: string): string {
  if (!level.routes) return '';
  const badges = level.routes.map(({ id, label }) => {
    const best = progress?.routeBests?.[id];
    const current = id === currentId ? ' current' : '';
    return best
      ? `<span class="level-badge done${current}">✓ ${label} · ${best} 步</span>`
      : `<span class="level-badge">○ ${label}</span>`;
  });
  return `<span class="route-badges" role="group" aria-label="各路线最佳步数">${badges.join('')}</span>`;
}
