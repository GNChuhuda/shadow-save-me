import type { Duel } from './engine';
import type { FieldLoss } from './fieldFeedback';

export function fieldRules(s: Duel) {
  if (s.weave)
    return s.weave.defend
      ? '狼或狐碰到亮灯就会熄灭它。三盏灯至少要守住两盏。'
      : '每逃出一只紫狼，生命 −1。看清出口，提前拦截。';
  if (s.contest || s.relay) return '丢火还能夺回。紫狼把火送到右台才得 1 分，先得 3 分的获胜。';
  if (s.trick) return '白狐扑中本体，生命 −1。虚影引狐撞灯时，本体也要离开红圈。';
  return s.level.light
    ? '赤狐扑中小影或紫狼抢到鸟影，都会扣 1 点生命。'
    : '赤狐扑中小影，生命 −1。右上角提示「已避开」时，保持路线就安全。';
}

function describe({ kind, detail }: FieldLoss) {
  switch (kind) {
    case 'fox':
      return '赤狐扑中小影';
    case 'wolf':
      return '紫狼抢到鸟影';
    case 'whiteFox':
      return '白狐扑中本体';
    case 'underLamp':
      return '白狐扑中灯下本体';
    case 'escape':
      return '紫狼逃出' + detail;
    case 'wolfLamp':
      return '紫狼扑灭' + detail;
    case 'foxLamp':
      return '白狐扑灭' + detail;
    case 'score':
      return '灵火送到右台';
    case 'dropped':
      return '反击掉火';
    case 'stolen':
      return '紫狼抢走灵火';
    case 'block':
      return '白狐拦截传火';
    case 'fall':
      return '灵火落地';
  }
}

export function fieldNotice(loss: FieldLoss) {
  const cause = describe(loss);
  switch (loss.kind) {
    case 'wolfLamp':
    case 'foxLamp':
      return { cause, delta: '−1 灯', tone: 'lamp' };
    case 'score':
      return { cause, delta: '紫狼 +1', tone: 'score' };
    case 'dropped':
      return { cause, delta: '可取回', tone: 'miss' };
    case 'stolen':
    case 'block':
    case 'fall':
      return { cause, delta: '未计分', tone: 'miss' };
    default:
      return { cause, delta: '−1', tone: 'hit' };
  }
}

export function fieldHistory(s: Duel) {
  if (!s.losses.length) return '';
  const race = s.contest || s.relay;
  const title = race ? '失误与丢分记录' : s.weave?.defend ? '熄灯记录' : '扣血记录';
  const rows = s.losses
    .slice()
    .reverse()
    .map((loss) => {
      const { cause, delta, tone } = fieldNotice(loss);
      const where = loss.wave ? '第 ' + loss.wave + ' 波' : loss.score;
      return `<li data-tone="${tone}"><time>${loss.at.toFixed(1)} 秒</time>${where ? '<span>' + where + '</span>' : ''}<strong>${cause}</strong><b>${delta}</b></li>`;
    });
  const legend = race ? '<small>比分　小影 ∶ 紫狼</small>' : '';
  return `<section class="br-wounds br-field-history"><h3>${title}${legend}</h3><ol>${rows.join('')}</ol></section>`;
}
