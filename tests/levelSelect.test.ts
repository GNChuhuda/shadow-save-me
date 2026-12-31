import { describe, expect, it, vi } from 'vitest';
import { borrowLevels } from '../src/borrow/levels';
import { levels } from '../src/levels';
import { marketLevels } from '../src/market/levels';
import { theaterLevels } from '../src/theater/levels';
import { showLevelSelect, showMainMenu, showMiniGames } from '../src/ui/screens';

const ids = (html: string) => [...html.matchAll(/data-level-id="([^"]+)"/g)].map(match => match[1]);

it('缝光排在影团团前，独立计分，保留两关星盘番外和通关进度', () => {
  const scores = new Map([['shadow-save-me:thread-best', '6789'], ['shadow-save-me:drops-best', '12345']]);
  const getItem = vi.fn((key: string) => scores.get(key) ?? null);
  vi.stubGlobal('localStorage', { getItem });
  try {
    const onThread = vi.fn();
    const onDrops = vi.fn();
    const threadListener = vi.fn();
    const addEventListener = vi.fn();
    const root = {
      innerHTML: '',
      querySelector: (id: string) => id === '#start-thread' ? { addEventListener: threadListener }
        : id === '#start-drops' ? { addEventListener } : null,
      querySelectorAll: () => [],
    } as unknown as HTMLElement;
    showMiniGames(root, { onBack: vi.fn(), onSelect: vi.fn(), onDrops, onThread }, {
      level11: { completed: true, bestTurns: 4 },
    });
    expect(threadListener).toHaveBeenCalledWith('click', onThread);
    expect(addEventListener).toHaveBeenCalledWith('click', onDrops);
    const [thread, drops] = root.innerHTML.split('id="start-drops"');
    expect(thread).toContain('id="start-thread"');
    expect(thread).toContain('影线捕萤 · 回头打结');
    expect(thread).toContain('最高分 <b>6,789</b>');
    expect(drops).toContain('镜像与回声 · 连锁合成');
    expect(drops).toContain('最高分 <b>12,345</b>');
    expect(root.innerHTML).toContain('番外 1 / 2');
    expect(ids(root.innerHTML)).toEqual(['level11', 'level12']);
  } finally {
    vi.unstubAllGlobals();
  }
});

describe('主线选关', () => {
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

    expect(ids(root.innerHTML)).toEqual([...levels, ...theaterLevels, ...borrowLevels, ...marketLevels].map(level => level.id));
    const [, advanced] = root.innerHTML.split('id="borrow-levels"')[0].split('id="theater-advanced"');
    expect(ids(advanced)).toEqual(['theater16', 'theater17', 'theater18', 'theater19', 'theater20']);
    expect(advanced.match(/class="mini-theater"/g)).toHaveLength(5);
    expect(advanced.match(/class="stage-star collected"/g)).toHaveLength(1);
    expect(root.innerHTML).toContain(`主线 3 / ${30 + marketLevels.length}`);
    expect(root.innerHTML).toContain('★ 2 / 10');
    expect(advanced).toContain('✓ 已通关 · 最少 2 个影子');
  });

  it('借影记录最快秒数和各关摘星条件，旧拍数不计入新关卡，退出后定位到原卡片', () => {
    const focus = vi.fn();
    const root = {
      innerHTML: '',
      querySelector: (selector: string) => selector === '[data-level-id="hunt26"]'
        ? { scrollIntoView: vi.fn(), focus } : null,
      querySelectorAll: () => [],
    } as unknown as HTMLElement;
    showLevelSelect(root, levels, { onBack: vi.fn(), onSelect: vi.fn() }, {
      level11: { completed: true, bestTurns: 4 }, // 星盘番外
      borrow21: { completed: true, bestTurns: 7, routeBests: { spark: 10 } },
      borrow22: { completed: true, bestTurns: 14, routeBests: { spark: 14 } },
      hunt21: { completed: true, bestTurns: 12, routeBests: { spark: 15 } },
      hunt23: { completed: true, bestTurns: 27, routeBests: { spark: 34 } },
      hunt25: { completed: true, bestTurns: 23, routeBests: { spark: 31 } },
      hunt26: { completed: true, bestTurns: 42 },
    }, 'hunt26');
    expect(focus).toHaveBeenCalledOnce();
    expect(root.innerHTML).toContain(`主线 4 / ${30 + marketLevels.length}`);
    expect(root.innerHTML).toContain('★ 0 / 10');
    const [, borrowed] = root.innerHTML.split('id="market-levels"')[0].split('id="borrow-levels"');
    expect(ids(borrowed)).toEqual(['hunt21', 'hunt22', 'hunt23', 'hunt24', 'hunt25', 'hunt26', 'hunt27', 'hunt28', 'hunt29', 'hunt30']);
    expect(borrowed).toContain('★ 3 / 10');
    expect(borrowed).toContain('末波一斩击败狐狼可摘星');
    expect(borrowed).toContain('从头连续无伤击败无相可摘星');
    expect(borrowed).toContain('末波一网双擒可摘星');
    expect(borrowed).toContain('三灯全亮可摘星');
    expect(borrowed).toContain('✓ 已通关 · 最快 12 秒');
    expect(borrowed).toContain('已无伤通关');
    expect(borrowed).toContain('无伤通关可摘星');
    expect(borrowed).toContain('已零封紫狼');
    expect(borrowed).toContain('✓ 已通关 · 最快 27 秒');
    const [, relay, intercept] = borrowed.split(/data-level-id="hunt2[56]"/);
    expect(relay).toContain('已完美接力');
    expect(relay).toContain('✓ 已通关 · 最快 23 秒');
    expect(intercept).toContain('接力无失误且零封对手可摘星');
    expect(intercept).toContain('✓ 已通关 · 最快 42 秒');
    expect(borrowed.match(/class="mini-borrow"/g)).toHaveLength(10);
  });

  it('影市快捷入口聚焦首关，返回选关时定位原关，轮数与星星单独计入', () => {
    const first = { focus: vi.fn() };
    const second = { focus: vi.fn(), scrollIntoView: vi.fn() };
    const market = { scrollIntoView: vi.fn(), querySelector: () => first };
    const jump = vi.fn();
    const root = {
      innerHTML: '',
      querySelector: (selector: string) => {
        if (selector === '#to-market') return { addEventListener: jump };
        if (selector === '#market-levels') return market;
        if (selector === '[data-level-id="market32"]') return second;
        return null;
      },
      querySelectorAll: () => [],
    } as unknown as HTMLElement;
    showLevelSelect(root, levels, { onBack: vi.fn(), onSelect: vi.fn() }, {
      hunt30: { completed: true, bestTurns: 100, routeBests: { spark: 111 } },
      market31: { completed: true, bestTurns: 3, routeBests: { spark: 3 } },
      market32: { completed: true, bestTurns: 4 },
    }, 'market32');
    expect(second.focus).toHaveBeenCalledOnce();
    expect(jump).toHaveBeenCalledWith('click', expect.any(Function));
    jump.mock.calls[0][1]();
    expect(market.scrollIntoView).toHaveBeenCalled();
    expect(first.focus).toHaveBeenCalledOnce();
    expect(root.innerHTML).toContain(`主线 3 / ${30 + marketLevels.length}`);
    const [, section] = root.innerHTML.split('id="market-levels"');
    expect(ids(section)).toEqual(marketLevels.map(level => level.id));
    expect(section).toContain('第四章 · 影市');
    expect(section).toContain(`★ 1 / ${marketLevels.length}`);
    expect(section.match(/class="mini-market"/g)).toHaveLength(marketLevels.length);
    expect(section.match(/class="stage-star collected"/g)).toHaveLength(1);
    expect(section).toContain('✓ 已通关 · 最少 3 轮');
    expect(section).toContain('✓ 已通关 · 最少 4 轮');
    expect(section).toContain(marketLevels[1].star + '可摘星');
  });

  it('主菜单提供独立的第三章和第四章入口', () => {
    const addEventListener = vi.fn();
    const root = {
      innerHTML: '',
      querySelector: (selector: string) => ['#start-borrow', '#start-market'].includes(selector)
        ? { addEventListener } : null,
    } as unknown as HTMLElement;
    const onStartBorrow = vi.fn();
    const onStartMarket = vi.fn();
    showMainMenu(root, levels, { hunt22: { completed: true, bestTurns: 10 } }, {
      onStart: vi.fn(), onStartTheater: vi.fn(), onStartBorrow, onStartMarket, onMiniGames: vi.fn(), onSelectLevel: vi.fn(),
    });
    expect(root.innerHTML).toContain(`主线 1 / ${30 + marketLevels.length}`);
    expect(root.innerHTML).toContain('第三章</small>借影');
    expect(addEventListener).toHaveBeenCalledWith('click', onStartBorrow);
    expect(root.innerHTML).toContain('第四章</small>影市');
    expect(addEventListener).toHaveBeenCalledWith('click', onStartMarket);
  });
});
