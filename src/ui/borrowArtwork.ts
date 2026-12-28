export const borrowEmblem = `<svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
  <ellipse cx="18" cy="29" rx="16" ry="4" fill="currentColor" opacity=".35"/>
  <path d="M5 28Q9 24 7 14L5 4L15 10Q18 9 21 10L30 4L28 15Q27 24 32 28Q27 27 24 29Q19 32 15 29Q10 27 5 28Z" fill="currentColor"/>
  <path d="M14 16V20M22 16V20" stroke="#fff4ca" stroke-width="3.2" stroke-linecap="round"/>
</svg>`;

const shadow = `<ellipse rx="25" ry="6" fill="#1c1936"/>
  <path d="M-15 0Q-10-5-12-15L-14-24L-4-19Q0-20 5-19L13-25L12-15Q11-6 16 0Q10-2 6 1Q1 4-5 1Q-9-2-15 0Z"
    fill="#17152f" stroke="#fff1be" stroke-width="1.7" stroke-linejoin="round"/>
  <path d="M-3-13v4m8-4v4" stroke="#fff3c3" stroke-width="3.1" stroke-linecap="round"/>`;

function ferry(x: number, y: number, color: string): string {
  return `<g transform="translate(${x} ${y})">
    <path d="M-27-2H28L18 6H-18Z" fill="#392543"/>
    <path d="M-15-4V-14H11V-4Z" fill="#ffebb1" stroke="#462941" stroke-width="2"/>
    <path d="M-3-15V-3M0-21V-31" stroke="#38253c" stroke-width="2"/>
    <path d="M0-32L13-29L0-25ZM-22-14L-13-20H8L19-14ZM-22 0H23L18 3H-18Z" fill="${color}"/>
    <path d="M-22-14L-13-20H8L19-14Z" stroke="#462941" stroke-width="1.6"/>
    <path d="M-27 8H27M-18 11H9" stroke="#ffe3af" stroke-width="1.4"/>
  </g>`;
}

function bird(x: number, y: number, angle: number, color: string): string {
  return `<g transform="translate(${x} ${y}) rotate(${angle})">
    <path d="M-21 6L-10 0Q-20-5-25-15L0-5L19-18Q17-8 10-3Q16-4 20 0L12 2L1 6L-9 4Z"
      fill="${color}" stroke="#242047" stroke-width="1.6"/>
    <path d="M-24-14L-2-3L18-17M-8 3L3 4L14 0" stroke="#fffae2" stroke-width="1.8"/>
  </g>`;
}

export const borrowArtwork = {
  21: {
    theme: '水上换乘', accent: '#ffca87',
    scene: `<defs><linearGradient id="pier-sunset" x2="0" y2="1">
      <stop stop-color="#df8792"/><stop offset=".45" stop-color="#ffd892"/><stop offset="1" stop-color="#ab576f"/>
    </linearGradient></defs>
    <path d="M0 0H210V118H0Z" fill="url(#pier-sunset)"/>
    <circle cx="102" cy="35" r="28" fill="#ffe1a5" opacity=".54"/>
    <circle cx="102" cy="35" r="21" fill="#fff2bc"/>
    <path d="M0 31L28 22L76 45L105 38L147 44L185 21L210 28V53H0" fill="#cb7883"/>
    <path d="M0 37L38 44L57 38L119 49L151 39L210 32V53H0Z" fill="#835270"/>
    <path d="M167 45L171 17H180L184 45ZM167 15L175 7L184 15Z" fill="#4d395d"/>
    <path d="M171 17H180V22H171Z" fill="#fff2bc"/>
    <path d="M47 12q6-1 8 4q2-6 8-6M35 17q4-1 6 3q0-4 5-4" stroke="#47324d" stroke-width="1.5"/>
    <path d="M84 53H118L138 118H68Z" fill="#ffda90" opacity=".48"/>
    <path d="M0 74H18M78 58H109M96 64H123M86 73H114M108 88H143M149 95H192M30 109H80M112 105H134" stroke="#ffe4aa" stroke-width="2"/>
    ${ferry(45,60,'#ffb73f')}${ferry(156,71,'#7eecda')}
    <path d="M46 74L70 101M157 83L132 98" stroke="#553250" stroke-dasharray="3 3" stroke-width="1.6"/>
    <ellipse cx="133" cy="98" rx="29" ry="6" fill="#241f41" stroke="#80f3df" stroke-width="1.7"/>
    <g transform="translate(70 100)">${shadow}</g>
    <path d="M42 99V80" stroke="#3a233c" stroke-width="2"/><path d="M42 73L47 79L42 85L37 79Z" fill="#ffef9a" stroke="#4a2b4d" stroke-width="1.5"/>`,
  },
  22: {
    theme: '飞影接力', accent: '#9edfff',
    scene: `<defs><linearGradient id="roof-moon" x2="0" y2="1">
      <stop stop-color="#243967"/><stop offset="1" stop-color="#c696cc"/>
    </linearGradient></defs>
    <path d="M0 0H210V118H0Z" fill="url(#roof-moon)"/>
    <circle cx="124" cy="28" r="26" fill="#ffdc99" opacity=".12"/>
    <path d="M127 11A17 17 0 1 0 141 35A15 15 0 0 1 127 11" fill="#ffe4a2"/>
    <path d="M40 9V17M36 13H44M99 24V30M96 27H102M155 47V53M152 50H158M184 12V18M181 15H187" stroke="#fffbe4"/>
    <path d="M0 70L13 58L32 71L54 58L72 73L113 61L145 70L169 57L188 69L210 56V100H0Z" fill="#655494"/>
    <path d="M0 79L24 65L43 83L90 66L102 80H113V61L124 44L135 61V77L153 66L164 80L194 58L210 70V111H0Z" fill="#343162"/>
    <path d="M118 65V71M124 65V71M130 65V71M19 77V82M26 77V82M156 78V83M187 72V78M195 72V78" stroke="#ffdb96" stroke-width="3"/>
    <path d="M0 97L52 76L106 96L144 79L210 97V118H0Z" fill="#615d9c"/>
    <path d="M0 97L52 76L106 96L144 79L210 97M2 111L51 88L106 107L146 91L210 109" stroke="#a1bcf6" stroke-width="2"/>
    ${bird(32,46,15,'#ffb460')}${bird(79,29,-18,'#79f6e4')}${bird(176,36,-2,'#c3a2ff')}
    <path d="M33 57Q98 80 79 39Q113 14 173 47" stroke="#ffeca9" stroke-dasharray="3 4" stroke-width="1.6"/>
    <g transform="translate(67 104)">${shadow}</g>`,
  },
};
