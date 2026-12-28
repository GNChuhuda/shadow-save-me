import { describe, expect, it, vi } from 'vitest';
import { levels } from '../src/levels';
import { theaterLevels } from '../src/theater/levels';
import { showLevelSelect } from '../src/ui/screens';

describe('时间剧场选关', () => {
  it('进阶五关接在前五关之后，旧成绩和摘星只计入对应关卡', () => {
    const root = {
      innerHTML: '',
      querySelector: () => null,
      querySelectorAll: () => [],
    } as unknown as HTMLElement;
    showLevelSelect(root, levels, { onBack: vi.fn(), onSelect: vi.fn() }, {
      theater13: { completed: true, bestTurns: 1 }, // Retired stage.
      theater14: { completed: true, bestTurns: 1, routeBests: { spark: 1 } }, // 双轨.
      theater16: { completed: true, bestTurns: 1 },
      theater20: { completed: true, bestTurns: 2, routeBests: { spark: 2 } },
    });

    const ids = (html: string) => [...html.matchAll(/data-level-id="([^"]+)"/g)].map(match => match[1]);
    expect(ids(root.innerHTML)).toEqual([...levels, ...theaterLevels].map(level => level.id));
    const [, advanced] = root.innerHTML.split('id="theater-advanced"');
    expect(ids(advanced)).toEqual(['theater16', 'theater17', 'theater18', 'theater19', 'theater20']);
    expect(advanced.match(/class="mini-theater"/g)).toHaveLength(5);
    expect(advanced.match(/class="stage-star collected"/g)).toHaveLength(1);
    expect(root.innerHTML).toContain('主线 3 / 20');
    expect(root.innerHTML).toContain('★ 2 / 10');
    expect(advanced).toContain('✓ 已通关 · 最少 2 个影子');
  });
});
