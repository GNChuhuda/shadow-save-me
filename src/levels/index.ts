import { level01 } from './level01';
import { level02 } from './level02';
import { level03 } from './level03';
import { level04 } from './level04';
import { level05 } from './level05';
import { level06 } from './level06';
import type { LevelDefinition } from './schema';

export const levels: readonly LevelDefinition[] = [level01, level02, level03, level04, level05, level06];

export function getLevel(levelId: string): LevelDefinition | undefined {
  return levels.find((level) => level.id === levelId);
}
