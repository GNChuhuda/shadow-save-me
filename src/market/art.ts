import type { CardId } from './levels';

const icons = {
  levels: '<path d="M10 5 3 12l7 7M3 12h14a4 4 0 0 1 4 4v3"/>',
  menu: '<path d="m2 11 10-9 10 9M5 9v12h14V9M10 21v-6h4v6"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2c-1.5 1.1-2 1.3-2 3m0 3v.2"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q6 7 0 14"/>',
  music:
    '<path d="M9 17V6l11-3v12M9 9l11-3"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/>',
  undo: '<path d="m3 4 0 7 7 0M3 11a9 9 0 1 1 3 8"/>',
  hint: '<path d="M9 17c0-4-4-3.5-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM10 21h4M12 17v-6m-2-2 2 2 2-2"/>',
  history: '<path d="M4 3h15v18H4zM8 3v18m3-13h5m-5 4h5m-5 4h3"/>',
  sun: '<circle fill="currentColor" cx="12" cy="12" r="4.5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  moon: '<path fill="currentColor" d="M14.8 2.4A9.7 9.7 0 1 0 22 15.2 9.3 9.3 0 0 1 14.8 2.4Z"/><path d="M18 3v5m-2.5-2.5h5"/>',
  lamp: '<path d="M12 1v2m0 15v5M8 4h8M8 18h8"/><path fill="currentColor" stroke="none" d="M9 5h6a6 6 0 0 1 0 12H9A6 6 0 0 1 9 5"/><path stroke="#50211c" stroke-width="1" d="M10 5q-3 6 0 12m4-12q3 6 0 12"/>',
  reset: '<path d="M14 3a9 9 0 1 0 7 9M14 3l-3-2m3 2-4 4"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
};
export function icon(id: keyof typeof icons) {
  return `<svg aria-hidden="true" class="mk-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[id]}</svg>`;
}

// Each miniature is its own ink print. The two selectable ends sit outside
// this illustration, so the name never covers a value on a narrow table.
const landscapes: Record<CardId, [string, string, string, string]> = {
  moon: [
    '#163750',
    '#558994',
    '#a2dedd',
    `
    <circle cx="61" cy="37" r="32" fill="#d5f9ef" opacity=".22"/>
    <circle cx="61" cy="37" r="26" fill="#fff3c0"/>
    <path d="M65 16q-16 3-21 14l6 4 2-5 10-3Z M75 31l-8 13 10 6 5-13Z" fill="#eccd93" opacity=".45"/>
    <path d="M0 79 28 41 48 62 66 51 97 74 120 40V116H0Z" fill="#49768b"/>
    <path d="M0 55 21 68 38 63 53 80 69 75 87 61 108 72 120 56V120H0Z" fill="#214359"/>
    <path d="m0 80 44 4 23 6 53-6v28H0" fill="#76aaac"/>
    <path d="M38 87h36m-25 5h31m-38 6h22" stroke="#ffe5a2" stroke-width="2"/>
    <g fill="#142c43"><path d="M16 88h23V78h-4V60H21v18h-5ZM28 32l2 11q3 7 12 9l-3 3H16l-3-3q10-1 13-9Z"/>
    <path d="M14 68q9 0 14-10 4 9 15 10l-2 3H16ZM12 80q10-2 16-9 4 8 16 9l-3 3H15ZM25 55h6v12h-6Z"/>
    <path d="M120 58q-38 16-40 47H41L0 90v30h120Z"/></g><path d="M26 71h4v6h-4Z" fill="#ffcf6b"/>`,
  ],
  firefly: [
    '#073b38',
    '#33817a',
    '#ffc467',
    `
    <path fill="#183f40" d="M0 66 9 34 14 57 28 39 47 82 83 69 95 34 104 51 120 26V120H0"/>
    <path fill="#0c2d39" d="M0 0h13q-1 43 15 60Q14 6 34 0h5Q21 28 41 82L1 90Zm99 0q-16 57 0 81l12-14-8-26 14-31V0Z"/>
    <g fill="#78a478"><path d="M102 0q-40 1-42 19 28-1 42-19M22 23Q50 9 50 40 33 39 22 23M88 83q6-31 31-33-5 19-31 33M11 67q15-6 33 18-24 2-33-18"/></g>
    <path d="M0 78q19-6 44 10 39-4 76-21v57H0Z" fill="#0b373b"/>
    <g fill="#ffe98e"><path d="M56 45Q25 8 34 38q6 12 22 7M58 44Q90 2 81 36q-6 14-23 8" opacity=".74"/>
    <path d="M57 45Q24 46 37 55q8 4 20-10M58 45q34 5 21 12-9 3-21-12" opacity=".48"/>
    <ellipse cx="57" cy="55" rx="5.5" ry="11"/><ellipse cx="57" cy="55" rx="14" ry="19" opacity=".14"/>
    <circle cx="26" cy="55" r="2"/><circle cx="84" cy="19" r="2"/><circle cx="90" cy="68" r="3"/><circle cx="47" cy="78" r="2"/></g>`,
  ],
  stars: [
    '#222447',
    '#5c548d',
    '#eab6ee',
    `
    <path d="M0 8Q65 65 120 6M0 79Q55 51 116 65M34 0q6 77 82 83" fill="none" stroke="#ddbce9" stroke-width="1" opacity=".6"/>
    <g fill="#ffe9af"><path d="m39 8 5 23 17 5-17 5-5 23-5-23-18-5 18-5Z"/>
    <path d="m78 20 4 24 19 5-19 5-4 23-5-23-17-5 17-5Z"/></g>
    <circle cx="39" cy="36" r="19" fill="#ffd78e" opacity=".2"/><circle cx="78" cy="49" r="21" fill="#e9d6f9" opacity=".2"/>
    <path d="m0 75 24 7 13-10 25 16 16-5 24-19 18 10v46H0Z" fill="#343559"/>
    <path d="M0 76q53 28 120-1v45H0Z" fill="#1c2544"/>`,
  ],
  lantern: [
    '#522138',
    '#a94739',
    '#ffcd86',
    `
    <path d="M0 6q54 10 120-1M60 7v21M8 0v39m106-39v32" stroke="#ffd194" fill="none" stroke-width="2"/>
    <path fill="#52201c" d="M0 13h15l15 10H0ZM93 20l11-6h16v8ZM0 86l12-5 17-19 11 15 19 10q34-4 43-24l18 9v48H0Z"/>
    <circle cx="60" cy="47" r="37" fill="#ffaf4d" opacity=".28"/><path d="M47 25h26c28 0 30 44 1 44H46c-29 0-28-44 1-44Z" fill="#ff8d3f" stroke="#ffc462" stroke-width="2"/>
    <path d="M50 26q-22 21 0 43M70 26q22 21 0 43M56 26q-12 21 0 43M64 26q12 21 0 43" stroke="#ffda7f" stroke-width="2" fill="none"/>
    <path d="M60 32q-19 30 0 28 18 0 0-28Z" fill="#fff2a1"/>
    <path d="M47 22h26m-26 49h26M60 72v16" stroke="#ffe98a" stroke-width="4"/>`,
  ],
  loom: [
    '#632869',
    '#cd779e',
    '#ffe497',
    `
    <circle cx="60" cy="48" r="30" fill="#301d51" stroke="#ffc999" stroke-width="2"/>
    <path d="M0 30Q30 74 60 44T120 46M0 48Q30 85 60 54T120 50M0 60Q30 9 60 48T120 36" stroke="#f7bfd4" fill="none" stroke-width="2"/>
    <path d="M60 9 75 47 60 81 45 47Z" fill="#f9cc86" stroke="#fff0c6" stroke-width="2"/>
    <path d="M60 26 67 47 60 68 53 47Z" fill="#994781"/><circle cx="60" cy="47" r="5" fill="#b1fff5"/>`,
  ],
  mist: [
    '#213854',
    '#7996ae',
    '#d4e5f3',
    `
    <circle cx="38" cy="29" r="16" fill="#ffc9a1"/>
    <path fill="#6d8399" d="M0 82 46 35l18 10 19-23 37 41v46H0"/>
    <path fill="#36506b" d="M0 69 28 50l22 19 17-9 21 8 32-17v63H0"/>
    <path fill="#c7dae0" d="M0 55q98 45 120-4v42H0Z"/>
    <path d="M0 45q32 4 39 26L3 88ZM120 64 79 78 58 88 12 78 0 86v34h120Z" fill="#163451"/>
    <path d="M0 32Q18 39 27 50M0 65q57 38 120-12" stroke="#f5ebd9" stroke-width="2" fill="none"/>
    <path fill="#fff4d4" d="M28 30q23-2 35 7 8-25 39-24-23 7-32 28l-7 6Q52 35 28 30Z"/>
    <path fill="#273857" d="M31 14q13 0 16 6 4-6 16-6-10 4-16 12Z"/>`,
  ],
};
export function print(card: CardId) {
  const [sky, haze, accent, art] = landscapes[card];
  return `<svg class="mk-print" viewBox="0 0 120 114" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="mk-${card}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient></defs>
    <rect width="120" height="114" fill="url(#mk-${card})"/>${art}
    <path d="M14 11h6m-3-3v6m76 17h7m-3-3v6M47 17h4m-2-2v4M16 69h6m-3-3v6m51-50h4m-2-2v4" stroke="${accent}" stroke-width="1.6"/>
    <path fill="${sky}" d="M0 81Q60 96 120 81v40H0Z"/><path d="M0 81Q60 96 120 81" fill="none" stroke="#efd18b" stroke-width="1.5"/>
  </svg>`;
}
