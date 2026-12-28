import type { TheaterLevel } from './levels';
import { inWind, onCrate, type Theater } from './engine';
import { LEFT_MARK, RIGHT_MARK } from './rail';
import { postHint, stormHint } from './cues';
import { concertHint } from './concertHints';
import { prismGuide } from './prism';

const symbols = {
  toss: 'M3 16a4 4 0 1 1 8 0a4 4 0 1 1-8 0M7 8c3-7 12-7 13 3m-4-3 4 4 2-5',
  slow: 'M3 5v14l11-7zM16 6v12M21 6v12',
  back: 'M15 5l-7 7 7 7',
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  music: 'M9 17V5l12-2v12M9 17a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0M21 15a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0',
  help: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 0-1 2M12 17v.2',
  pause: 'M7 5h2v14H7zM15 5h2v14h-2z',
  trail:
    'M3 18a1 1 0 1 1 2 0a1 1 0 1 1-2 0M7 12a1 1 0 1 1 2 0a1 1 0 1 1-2 0M11 6a1 1 0 1 1 2 0a1 1 0 1 1-2 0M15 10a1 1 0 1 1 2 0a1 1 0 1 1-2 0M19 17a1 1 0 1 1 2 0a1 1 0 1 1-2 0',
  jump: 'M5 10l7-7 7 7M12 3v14M5 21h14',
  wind: 'M2 12h16a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3M3 8h5a2.5 2.5 0 1 0-2.5-2.5',
  left: 'M20 12H4m7-7-7 7 7 7',
  right: 'M4 12h16m-7-7 7 7-7 7',
  rewind: 'M12 5v14l-9-7zM21 5v14l-9-7z',
  retry: 'M3 4v6h6M4 10a8.5 8.5 0 1 1 .7 6',
  save: 'M18 12a7.5 7.5 0 1 1-15 0a7.5 7.5 0 1 1 15 0M14 3a9.5 9.5 0 0 1 0 18M13 12a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0',
  edit: 'M4 4v7h7M4 11l5-5a7 7 0 1 1 5 12h-4',
  join: 'M3 5v14l8-7zM11 5v14l8-7zM21 5v14',
  star: 'M12 2l3 6.2 7 .9-5 5 1.2 7-6.2-3.3-6.2 3.3L7 14 2 9l7-1Z',
};
type SymbolName = keyof typeof symbols;
const icon = (name: SymbolName) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[name]}"/></svg>`;
const btn = (name: SymbolName, label: string, key = '', text = true) =>
  `<button type="button" data-act="${name}" aria-label="${label}" title="${label}${key ? ' · ' + key : ''}">${icon(name)}${text ? '<span>' + label + '</span>' : ''}${key ? '<kbd>' + key + '</kbd>' : ''}</button>`;

export function markup(level: TheaterLevel, hasNext: boolean) {
  const withWind = !!level.crate;
  const post = level.motion === 'pass';
  const storm = level.motion === 'storm';
  const s = level.concert;
  return `<main class="th-stage th-${level.number}${s ? ' th-concert' : ''}">
    <div class="th-shell">
    <header class="th-header">
      <div class="th-group">${btn('back', '选关')}${btn('home', '主菜单', '', false)}</div>
      <div class="th-title"><small>第二章 · 时间剧场</small><h1><b>${level.number}</b> ${level.name}</h1></div>
      <div class="th-group">${btn('trail', '轨迹')}${btn('sound', '音效')}${btn('music', '音乐')}${btn('help', '玩法')}${btn('pause', '暂停', '', false)}</div>
    </header>
    ${s?.kind === 'prism' ? prismGuide(s) : ''}
    <section class="th-screen" aria-label="${level.description}">
      <canvas aria-label="${level.description}"></canvas>
      <div class="th-live"><i></i><span></span><time></time></div>
      <div class="th-prompt" role="status"></div>
      <div class="th-flash"></div>
    </section>
    <div class="th-rail">
      <span class="th-count">${icon('save')} 影子 <b></b></span>
      <div class="th-lines" aria-hidden="true">${Array.from({ length: level.slots + 1 }, () => '<div><i></i></div>').join('')}<em></em></div>
      <span class="th-spark" title="可选挑战 · 在通关途中收集星星">${icon('star')}<span></span></span>
      ${btn('edit', '改录', 'C')}${btn('retry', '重试', 'R')}
    </div>
    <div class="th-pad">
      <div class="th-move">${btn('left', '向左', 'A', false)}${btn('right', '向右', 'D', false)}</div>
      <div class="th-time">${btn('rewind', '倒带', 'Z')}${level.motion ? btn('slow', '慢放', 'Q') : btn('join', '接力', 'Q')}${btn('save', '留影', 'E')}${withWind ? btn('join', '接力', 'E') : ''}</div>
      <div class="th-motion">${post ? btn('toss', '抛球', 'F') : withWind ? btn('wind', '吹风', 'F') : ''}${btn('jump', '跳跃', '空格')}</div>
    </div>
    </div>
    <dialog class="th-dialog" aria-labelledby="th-dialog-title">
      <small>时间剧场 · ${level.number} ${level.name}</small>
      <h2 id="th-dialog-title" tabindex="-1"></h2>
      <div class="th-rules">
        <p>${icon('jump')}<span>左右跑动，空格跳跃。${s ? '点亮目标后，进入青色圆环。' : post ? '把光球送回左下角的时空环。' : storm ? '取到高台的光核，带到右下角的时空环。' : '到达右上角的青色圆环即可过关。'}金星是额外挑战。</span></p>
        ${s ? s.rules.map((text, i) => '<p>' + icon(i ? 'jump' : 'save') + '<span>' + text + '</span></p>').join('') : ''}
        ${post ? '<p>' + icon('toss') + '<span>先在上层右窗等表盘变金，再折回左窗。空手按 F 排练抛球，按 E 留影。</span></p><p>' + icon('left') + '<span>在楼下右窗自动取球，按 F 抛给蓝影。空手穿过消光区，赶到左窗站稳接球。回程在箱顶再跳一次可摘星。</span></p>' : ''}
        ${storm ? '<p>' + icon('jump') + '<span>影子每次跳跃落地，0.8 秒后雷会劈中落点。先在黄纹上跳，再跑回玻璃桥上跳。蓝色是排练，留影后橙色是真雷。</span></p><p>' + icon('left') + '<span>避开雷区，等吊箱落稳再跳上去。取光核后折回，趁玻璃刚碎时从桥边起跳可摘星。</span></p>' : ''}
        <p>${icon('save')}<span>移动后自动录制。站稳按 E 留影，${s ? '录满后按 E 原地开演，也可以直接移动或跳跃出发。' : '影子会重演你的动作，停在最后一帧。'}${level.motion ? '' : '跳到它的帽子上能弹得更高。'}</span></p>
        ${s && s.kind !== 'prism' ? '<p>' + icon('left') + '<span>只按跳跃会跟着脚下的平台移动。想离开平台登岸，跳跃时按住方向。</span></p>' : ''}
        ${withWind ? '<p>' + icon('jump') + '<span>把货箱推到墙下。跳上箱顶，等一秒再跳一次，落地后留影。下一趟也跳上箱顶，圆环变金时比蓝影先跳。</span></p><p>' + icon('wind') + '<span>高台上面朝右按 F 吹风，再按 E 留影。按 E 接力或从头跑，借紫影的风冲出平台。风也能推动货箱。</span></p>' : ''}
        ${level.motion === 'rail' ? '<p>' + icon('left') + '<span>走到下层，脚下的灯带会牵动两辆车。跑到金旗，等一会儿再跑回蓝旗。留影后由影子拉车，你从上层跳上蓝车，等两车靠近时换乘。</span></p>' : ''}
        <p>${level.motion ? icon('slow') + '<span>按 Q 切换半速，影子同步慢放。按 C 取回上一段录制，倒带后就能修改。' : icon('join') + '<span>留影后按 Q 直接接力，或从头与影子一起行动。按 C 调整上一道影子的位置。'}</span></p>
        <p>${icon('rewind')}<span>按住 Z 倒带。R 只重试这一趟，Esc 暂停。每段最多 90 秒。</span></p>
      </div>
      <p class="th-result"></p>
      <div class="th-actions">
        <button data-act="resume" class="primary">继续</button>
        <button data-act="next" class="primary">${hasNext ? '下一关 →' : '返回选关'}</button>
        <button data-act="replay">看回放</button>
        <button data-act="reset">重新开始</button>
      </div>
    </dialog>
  </main>`;
}

export function prompt(game: Theater): string {
  if (game.level.concert) return concertHint(game);
  const { frame: f, takes, level } = game;
  const a = f.actor;
  const n = takes.length;
  const middle = level.platforms[1];
  if (f.pass) return postHint(game);
  if (f.storm) return stormHint(game);
  if (level.motion === 'rail') {
    const station = level.platforms.at(-1)!;
    if (a.x >= station.left - 16 && a.y <= station.top) return '进入右侧时空环';
    if (!n) {
      if (f.cable === undefined) return '走下站台，试试脚下的灯带';
      if (f.cable >= RIGHT_MARK) return '两车已靠近，稍停后跑回蓝旗';
      const turned = game.history.some((frame) => (frame.cable ?? 0) >= RIGHT_MARK);
      if (f.cable <= LEFT_MARK && turned) return '折返完成，点「留影」';
      return turned ? '向左拉开两车，跑回蓝旗' : '向右牵引两车，跑到金旗';
    }
    if (a.y === middle.top) return '掉到下层了，倒带或点「重试」重新上车';
    if (f.ride === 1) {
      if (f.cable! < LEFT_MARK + 30) return '靠近车头，向右跳上终点站';
      if (game.tick >= takes[0].length - 1) return '点「改录」，让影子继续跑回蓝旗';
      return '留在金车上，等影子把你送到右侧';
    }
    if (f.ride === 0) {
      if (game.timeToJump()) return '两车靠近了，向右跳上金车';
      if (game.marks.back > 0 && game.tick >= game.marks.back) return '倒带，趁两车靠近时换乘';
      if (game.tick >= takes[0].length - 1)
        return game.marks.far < 0 ? '点「改录」，让影子跑到金旗' : '倒带，趁两车靠近时换乘';
      return '站稳，等蓝车靠近金车再跳';
    }
    if (game.marks.far < 0 || game.marks.back < 0) return '录制未跑完，可点「改录」补上折返';
    return a.x < 240 ? '起步就向右跳，落到蓝车上后松手' : '搭乘缆车去往右上方';
  }
  if (f.flight || a.x > middle.right + 16) return '抵达右侧的青色时空环';
  if (game.canJoin && level.motion === 'lift') return '点「接力」回到高台，或从头重演';
  if (f.lifted) return '借力成功，按住向右登上高台';
  if (level.motion === 'lift' && n && a.y > middle.top) {
    if (!game.marks.jumps.length) return '点「改录」，在靠墙的箱顶再跳一次';
    if (game.timeToJump()) return '现在跳！保持向右';
    if (game.jumpLead() === Infinity && a.grounded) return '错过了，倒带到蓝影起跳前再试';
    if (a.fromBox || onCrate(level, a)) return '圆环变金时，比蓝影先跳';
    return '跟着蓝影跳上箱顶，等圆环变金';
  }
  if (n && !game.tick) return '移动，和影子一起出发　·　或按「接力」直接跟上';
  if (a.y <= middle.top + 4 && a.x >= middle.left - 16) {
    if (!level.crate) return '从平台边缘向右跳，穿过时空环';
    if (game.ghosts().some((g) => g.facing === 1 && inWind(g, a.x, a.y)))
      return a.x < middle.right - 100 ? '顺风跑向边缘再起跳' : '顺风向右冲出平台，或在风中起跳';
    if (n === level.slots) {
      const wind = takes.at(-1)!.at(-1)!.actor;
      if (!wind.wind || wind.facing < 0 || wind.y !== middle.top) return '点「改录」，让影子在高台上朝右吹风';
      return '走到紫色影子的前方，等风吹来';
    }
    if (!a.wind || a.facing < 0) return '在高台面朝右，点「吹风」';
    return '保持风力，点「留影」留下第二道影子';
  }
  if (!n) {
    if (!level.crate) return a.x < 391 ? '向右跑到高墙下，点「留影」' : '在墙边站稳，点「留影」记录动作';
    if (f.crate! < 332) return '顶着货箱往右推，或用风把它吹到墙边';
    if (
      game.history.some(
        (frame) => frame.effect === 'jump' && frame.actor.fromBox && frame.actor.x >= middle.left - 130
      )
    )
      return a.grounded ? '点「留影」，记下刚才的箱顶跳跃' : '落地后点「留影」';
    if (!onCrate(level, a)) return '向右跳上货箱';
    return '在箱顶等一秒，再原地跳一次';
  }
  const first = takes[0].at(-1)!.actor;
  if (first.x < middle.left - 154) return '点「改录」，把影子留得更靠近高墙';
  return '靠近蓝影再跳，踩帽子弹起时按住向右';
}
