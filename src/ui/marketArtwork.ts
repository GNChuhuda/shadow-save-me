export const marketEmblem = `<svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
  <g stroke="currentColor" stroke-width="2" stroke-linejoin="round">
    <path d="M13 7 2 12l7 17 5-2M15 8 6 10l4 18 4-1"/>
    <rect x="12" y="5" width="19" height="26" rx="3" transform="rotate(10 21 18)"/>
  </g>
  <path d="M22 9Q21 15 15.5 17Q21 19 20 27Q22 20 28 19Q22 16 22 9Z" fill="currentColor"/>
</svg>`;

const lamps = (x: number, y: number) => `<g transform="translate(${x} ${y})">
  <circle r="24" fill="#ff942f" opacity=".08"/><circle r="14" fill="#ffb02f" opacity=".12"/>
  <path d="M0-36V-11M0 8V20M-2 12V18M2 12V18" stroke="#ffc878"/>
  <ellipse rx="9" ry="10" fill="#f57239" stroke="#ffca85"/>
  <ellipse rx="5.5" ry="10" fill="#ffca5e"/><ellipse rx="2" ry="9" fill="#fff6b6"/>
  <path d="M-5-10H5M-5 10H5" stroke="#6f3731" stroke-width="3"/>
  <path d="M-5-11H5M-5 11H5" stroke="#ffda8d"/>
</g>`;

const night = `<rect width="210" height="118" fill="#10203b"/>
  <circle cx="104" cy="37" r="35" fill="#ffda94" opacity=".13"/>
  <circle cx="104" cy="37" r="29" fill="#ffe5b0"/>
  <path d="M0 25 18 39 34 32 67 57 87 43 116 54 143 29 154 34 190 14 210 21V90H0Z" fill="#4b5571"/>
  <path d="M0 41 35 53 68 40 97 68 128 44 155 48 180 30 210 45V89H0Z" fill="#213c57"/>
  <path d="M0 54Q22 59 30 46Q42 55 57 48L52 54V68H165V59L158 53Q184 59 191 46Q204 56 210 50V100H0Z" fill="#111e34"/>
  <path d="M5 62H45M169 63H210" stroke="#f6b76c" stroke-dasharray="3 4" stroke-width="5"/>
  <ellipse cx="105" cy="104" rx="130" ry="44" fill="#342024" stroke="#dea86f" stroke-width="3"/>
  <ellipse cx="105" cy="104" rx="119" ry="39" fill="#174545" stroke="#ad7c48" stroke-width="1.5"/>
  <ellipse cx="105" cy="104" rx="112" ry="35" stroke="#d3c47b" stroke-width="1" stroke-opacity=".48"/>
  <path d="M0 0H210Q160 13 128 5T63 4Q41 13 0 8Z" fill="#201b30"/>
  ${lamps(17, 23)}${lamps(191, 29)}
  <path d="M34 20h20m78 4h20m-7-4h11m-98 8h14" stroke="#ffca8d" stroke-width="1.5" opacity=".62"/>`;

function card(x: number, y: number, rotation: number, fill: string, face: string) {
  return `<g transform="translate(${x} ${y}) rotate(${rotation})">
    <rect x="-17" y="-27" width="40" height="65" rx="5" fill="#0c1026" opacity=".6"/>
    <rect x="-20" y="-32" width="40" height="64" rx="5" fill="${fill}" stroke="#ffe0a1" stroke-width="1.6"/>
    <path d="M-16-23l6-5H10l6 5V23l-6 5H-10l-6-5Z" stroke="#ffc885" opacity=".75"/>
    <path d="M0-26l3 4-3 4-3-4ZM0 26l3-4-3-4-3 4Z" fill="#ffdd9e"/>
    <circle r="14" stroke="#ffda8b" stroke-width=".8" stroke-dasharray="2 1"/>
    ${face}
  </g>`;
}

const sun = `<path d="M0-12 3-7 9-9 7-3 12 0 7 3 9 9 3 7 0 12-3 7-9 9-7 3-12 0-7-3-9-9-3-7Z" fill="#ffb75c"/>
  <circle r="6" fill="#fff4bb"/>`;
const moon = `<path d="M4-10A11 11 0 1 0 11 4A10 10 0 0 1 4-10Z" fill="#fff4cc"/>
  <path d="M7-11l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="#f7b8ff"/>`;
const fan = `<g transform="translate(135 95) rotate(22)">
  <path d="M0 0-38-29Q-5-66 38-29L0 0Z" fill="#ffba66" stroke="#ffebad" stroke-width="2"/>
  <path d="M0 0-38-29Q-30-38-22-40ZM0 0-10-46H3ZM0 0 14-44 26-38Z" fill="#ec813c"/>
  <path d="M-19-14Q0-34 19-14L0 0Z" fill="#823335"/>
  <path d="M-32-25Q0-56 32-25M-24-19Q0-42 24-19" stroke="#fff4b1" stroke-width="1.5"/>
  <path d="M-38-29 7 6M-9 7 38-29M0 0-22-40M0 0-10-46M0 0 4-46M0 0 17-42" stroke="#763723" stroke-width="1.4"/>
  <circle r="3.4" fill="#a3242d" stroke="#ffe497" stroke-width="1.4"/>
</g>`;
const seal = `<g transform="translate(125 66) rotate(12)">
  <rect x="-24" y="-24" width="48" height="48" rx="5" fill="#b1243e" stroke="#ffe5ae" stroke-width="2"/>
  <rect x="-20" y="-20" width="40" height="40" rx="3" stroke="#ffba7d"/>
  <path d="M-14-11l10-4M-14-11V9l10-4M-14-3h10M2 16V-12H14V9H8" fill="none" stroke="#ffe8b5" stroke-width="4" stroke-linecap="square"/>
</g>`;

export const marketArtwork = {
  31: {
    theme: '双面牌',
    accent: '#ffd790',
    scene: night + card(65, 63, -18, '#105462', moon) + card(94, 59, 6, '#a53c29', sun) + fan,
  },
  32: {
    theme: '读影加价',
    accent: '#ffabb4',
    scene: night + card(78, 67, -24, '#9e3d25', sun) + card(98, 55, -7, '#463568', moon) + seal,
  },
  33: {
    theme: '精准合点',
    accent: '#65e3df',
    scene:
      night +
      card(64, 67, -19, '#105462', sun) +
      card(99, 53, -4, '#473464', moon) +
      card(
        140,
        67,
        19,
        '#65e3df',
        '<circle r="14" fill="#15223c"/><path d="M-8 -3H8M-8 3H8" stroke="#fff2bd" stroke-width="2" stroke-linejoin="round"/>'
      ),
  },
  34: {
    theme: '存影与放影',
    accent: '#469cc8',
    scene:
      night +
      card(64, 67, -19, '#105462', moon) +
      card(99, 53, -4, '#473464', sun) +
      card(
        140,
        67,
        19,
        '#469cc8',
        '<circle r="14" fill="#15223c"/><path d="M-4 -10H4L3 -4Q13 6 3 10H-3Q-13 6 -3 -4ZM-7 3Q-4 0 0 3T7 3" stroke="#fff2bd" stroke-width="2" stroke-linejoin="round"/>'
      ),
  },
  35: {
    theme: '锦梭续影',
    accent: '#d49bff',
    scene:
      night +
      card(64, 67, -19, '#105462', sun) +
      card(99, 53, -4, '#473464', moon) +
      card(
        140,
        67,
        19,
        '#d49bff',
        '<circle r="14" fill="#15223c"/><path d="M0 -11L8 0L0 11L-8 0Z M0 -6V6M-10 0H10" stroke="#fff2bd" stroke-width="2" stroke-linejoin="round"/>'
      ),
  },
  36: {
    theme: '借走本体',
    accent: '#ca70bc',
    scene:
      night +
      card(64, 67, -19, '#105462', moon) +
      card(99, 53, -4, '#473464', sun) +
      card(
        140,
        67,
        19,
        '#ca70bc',
        '<circle r="14" fill="#15223c"/><path d="M-10 0Q0 -12 10 0Q0 12 -10 0ZM0 -3A3 3 0 1 0 .1 -3" stroke="#fff2bd" stroke-width="2" stroke-linejoin="round"/>'
      ),
  },
  37: {
    theme: '隔轮回响',
    accent: '#8fbaf5',
    scene:
      night +
      card(64, 67, -19, '#105462', sun) +
      card(99, 53, -4, '#473464', moon) +
      card(
        140,
        67,
        19,
        '#8fbaf5',
        '<circle r="14" fill="#15223c"/><path d="M-8 -9H8L-6 9H6ZM-5 -6H5M-4 6H4" stroke="#fff2bd" stroke-width="2" stroke-linejoin="round"/>'
      ),
  },
  38: {
    theme: '隔轮穿针',
    accent: '#9392dc',
    scene:
      night +
      card(64, 67, -19, '#105462', moon) +
      card(99, 53, -4, '#473464', sun) +
      card(
        140,
        67,
        19,
        '#9392dc',
        '<circle r="14" fill="#15223c"/><path d="M-10 -1Q-7 -10 0 0T10 0Q7 -10 0 0T-10 -1M-7 8H7" stroke="#fff2bd" stroke-width="2" stroke-linejoin="round"/>'
      ),
  },
  39: {
    theme: '双面变招',
    accent: '#ea9974',
    scene:
      night +
      card(64, 67, -19, '#105462', sun) +
      card(99, 53, -4, '#473464', moon) +
      card(
        140,
        67,
        19,
        '#ea9974',
        '<circle r="14" fill="#15223c"/><path d="M0 -11Q-15 -3 -8 6L0 11 8 6Q15 -3 0 -11V11M-7 -1L-3 1M7 -1L3 1" stroke="#fff2bd" stroke-width="2" stroke-linejoin="round"/>'
      ),
  },
  40: {
    theme: '长明终局',
    accent: '#e7b953',
    scene:
      night +
      card(64, 67, -19, '#105462', moon) +
      card(99, 53, -4, '#473464', sun) +
      card(
        140,
        67,
        19,
        '#e7b953',
        '<circle r="14" fill="#15223c"/><path d="M0 -12L3 -4L11 -7L6 0L10 6L2 5L0 12L-3 5L-10 6L-6 0L-11 -7L-3 -4Z" stroke="#fff2bd" stroke-width="2" stroke-linejoin="round"/>'
      ),
  },
};
