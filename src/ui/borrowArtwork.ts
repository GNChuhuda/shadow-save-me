export const borrowEmblem = `<svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
  <ellipse cx="18" cy="29" rx="16" ry="4" fill="currentColor" opacity=".35"/>
  <path d="M5 28Q9 24 7 14L5 4L15 10Q18 9 21 10L30 4L28 15Q27 24 32 28Q27 27 24 29Q19 32 15 29Q10 27 5 28Z" fill="currentColor"/>
  <path d="M14 16V20M22 16V20" stroke="#fff4ca" stroke-width="3.2" stroke-linecap="round"/>
</svg>`;

const skyline = `<path d="M-10 47H10V31H-10ZM-8 29H8V18H-8ZM-6 17H6V9H-6ZM-1 11V-1H1V11Z"/>
  <path d="M-15 6Q-6 8 0 0Q6 8 15 6L9 11H-9ZM-17 16Q-6 18 0 10Q6 18 17 16L10 21H-10ZM-20 28Q-8 30 0 20Q8 30 20 28L11 34H-11Z"/>
  <path d="M-5 35V40M0 35V40M5 35V40M-3 23V26M3 23V26M0 12V15" stroke="#ffdc98" stroke-width="2"/>`;

const shadow = `<g transform="translate(49 98)">
  <ellipse rx="25" ry="6" fill="#1c1936" stroke="#ffe9a6" stroke-width="1.8"/>
  <path d="M-15 0Q-10-5-12-15L-14-24L-4-19Q0-20 5-19L13-25L12-15Q11-6 16 0Q10-2 6 1Q1 4-5 1Q-9-2-15 0Z"
    fill="#17152f" stroke="#fff1be" stroke-width="1.7" stroke-linejoin="round"/>
  <path d="M-3-13v4m8-4v4" stroke="#fff3c3" stroke-width="3.1" stroke-linecap="round"/>
  <path d="M-10-6L-19-3L-29-9L-24-10L-27-16Z" fill="#ff9160" stroke="#ffedc1"/>
  <path d="M-20 0L-25-22" stroke="#ffd96b" stroke-width="3"/>
  <path d="M-32-23L-20-26L-20-21L-16-17L-31-13L-29-18Z" fill="#ff942c" stroke="#fff2bb" stroke-width="1.4"/>
</g>`;

const fox = `<ellipse cx="3" rx="23" ry="5" fill="#282040"/>
  <path d="M4-3Q15-1 14-13Q11-27 29-24Q24-22 24-15Q23-3 7-2Z" fill="#d03044" stroke="#ffbb8d" stroke-width="1.4"/>
  <path d="M29-24Q24-22 24-15L19-19L16-15L15-20Q18-26 29-24Z" fill="#fff0bd"/>
  <path d="M-10 0L-5-16H7L11 0H6L0-6L-5 0Z" fill="#70244b" stroke="#ffe4a8"/>
  <path d="M-15-12L-16-31L-5-24H5L15-30L12-13L-3-4Z" fill="#eb5445" stroke="#ffdfa6" stroke-width="1.8"/>
  <path d="M-15-13L-10-16L-3-10L6-16L13-13L-3-4Z" fill="#ffdfa6"/>
  <path d="M-11-20L-5-17L-9-15ZM7-20L-1-17L4-15ZM-6-10H0L-3-7Z" fill="#411f42"/>`;

const wolf = `<ellipse rx="25" ry="6" fill="#241c42"/>
  <path d="M-9 0Q-27-2-30-14L-22-12L-27-22L-8-13Z" fill="#8061d5" stroke="#f1dbff" stroke-width="1.5"/>
  <path d="M-14-6L-9-19H11L15 0H7L2-6L-6 0H-12L-9-6Z" fill="#52359b" stroke="#ebd1ff"/>
  <path d="M-19-11L-14-19L-13-34L-4-26L8-27L15-35L17-17L21-12L5-4Z" fill="#9468e4" stroke="#e9dcff" stroke-width="1.8"/>
  <path d="M-16-13L-9-17L3-11L12-17L18-12L4-4Z" fill="#f2dfff"/>
  <path d="M-9-21L0-17L-5-16ZM13-22L6-17L11-16ZM0-11H8L4-7Z" fill="#33215a"/>
  <path d="M3-25L6-21L3-17L0-21Z" fill="#7efaff"/>`;

function swallow(x: number, y: number, gold: boolean): string {
  return `<g transform="translate(${x} ${y}) scale(${gold ? '-1 1' : '1 1'})">
    <path d="M-26-3L-8-4Q-18-16-21-18Q-7-17 3-6Q6-10 13-7L21-4L12-2Q8 3-2 4L-19 15L-14 3L-26 6L-19 0Z"
      fill="${gold ? '#ffb33d' : '#fff7e8'}" stroke="#39305b" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M-12 4L4-4L-17-15L-10-6L0-4Z" fill="${gold ? '#ef683c' : '#99bcd3'}"/>
    <path d="M-14 9L8-2L12-2L-4 5Z" fill="#fff9d7"/>
    <circle cx="10" cy="-5" r="1.5" fill="#352745"/>
  </g>`;
}

function ward(x: number, y: number): string {
  return `<g transform="translate(${x} ${y})">
    <ellipse rx="22" ry="6" fill="#ff875d" opacity=".5"/>
    <circle cy="-17" r="31" fill="url(#ward-glow)"/>
    <path d="M-4-6H4L5-2H10V1H-10V-2H-5Z" fill="#251b43" stroke="#eeac74"/>
    <rect x="-7" y="-24" width="14" height="16" rx="3" fill="#ff6248" stroke="#ffdc85" stroke-width="1.5"/>
    <path d="M-8-9H8L6-6H-6ZM-11-24L0-31L11-24L8-22H-8Z" fill="#411d4a" stroke="#ffaf5d"/>
    <path d="M-3-22V-10M3-22V-10" stroke="#ffd073" stroke-width="2"/>
    <path d="M0-21L3-16L0-11L-3-16Z" fill="#fffadc"/>
    <circle cy="-32" r="2" fill="#ffcf7e"/>
  </g>`;
}

const whiteFox = `
  <ellipse cy="2" rx="23" ry="6" fill="#271f46"/>
  <path d="M5-4Q20-7 17-22Q13-37 32-37Q26-34 29-24Q32-11 18-5Q29-16 39-11Q36-1 5-1Z"
    fill="#d6daff" stroke="#fff9f0" stroke-width="1.8"/>
  <path d="M18-26Q17-36 32-37L25-31L28-27L23-28L22-23Z" fill="#9d78ce"/>
  <path d="M-12 0L-9-16H9L15 0H8L2-6L-5 0Z" fill="#a599e8" stroke="#fff"/>
  <path d="M-17-16L-22-39L-8-29H5L19-39L14-16L19-12L-3-3L-21-12Z" fill="#faf7ff" stroke="#d6eaff" stroke-width="2"/>
  <path d="M-18-34L-10-28L-16-24ZM15-34L7-28L12-24ZM-4-26L0-21L-4-16L-8-21Z" fill="#c076ae"/>
  <path d="M-16-21L-5-17L-12-15ZM10-21L-1-17L6-15ZM-7-10H0L-3-7Z" fill="#472558"/>
  <path d="M-14-19L-9-17M8-19L3-17" stroke="#ff604a" stroke-width="2"/>
  <path d="M-15-12L-5-9L-11-8ZM12-12L1-9L8-8Z" fill="#e48089"/>`;

function relaySky(intercept: boolean): string {
  const id = intercept ? 'intercept' : 'relay';
  const [sky, haze, ridge, roof] = intercept
    ? ['#23194f', '#bd6296', '#593671', '#312350']
    : ['#21617e', '#ffbd73', '#4a6984', '#214563'];
  return `<defs>
    <linearGradient id="${id}-sky" x2="0" y2="1">
      <stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/>
    </linearGradient>
    <radialGradient id="${id}-fire"><stop stop-color="#ffde75"/><stop offset="1" stop-color="#ff8039" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="210" height="118" fill="${roof}"/>
  <rect width="210" height="80" fill="url(#${id}-sky)"/>
  <circle cx="59" cy="47" r="30" fill="#ffdfa3" opacity=".15"/>
  <circle cx="59" cy="47" r="21" fill="${intercept ? '#e6d5ff' : '#ffecab'}"/>
  <path d="M0 47L22 39L44 57L67 40L88 53L119 32L151 54L184 35L210 51V80H0Z" fill="${ridge}"/>
  <path d="M0 60L33 51L64 65L92 50L138 61L176 48L210 60V80H0Z" fill="${roof}"/>
  <g fill="${roof}">
    <g transform="translate(12 30) scale(.73)">${skyline}</g>
    <g transform="translate(194 34) scale(.63)">${skyline}</g>
  </g>
  <ellipse cx="105" cy="102" rx="116" ry="35" fill="${ridge}" stroke="${haze}" stroke-width="2"/>
  <ellipse cx="105" cy="99" rx="94" ry="25" fill="${roof}" stroke="${haze}" stroke-width="1.6"/>
  <path d="M49 98L167 27" stroke="#ffb141" stroke-width="5"/>
  <path d="M49 98L167 27" stroke="#fff8af" stroke-width="2"/>
  <path d="M49 98L43 21" stroke="#abf8fc" stroke-width="2" stroke-dasharray="4 3"/>
  ${swallow(43, 21, false)}${swallow(167, 27, true)}`;
}

function passFire(id: 'relay' | 'intercept', x: number, y: number): string {
  return `<path d="M58 65Q83 -5 ${x} ${y}" stroke="#ff9048" stroke-width="4" stroke-linecap="round"/>
  <path d="M58 65Q83 -5 ${x} ${y}" stroke="#ffefa1" stroke-width="2" stroke-dasharray="4 4"/>
  <g transform="translate(${x} ${y})">
    <circle r="29" fill="url(#${id}-fire)"/>
    <path d="M10 6Q4 13 -7 7Q-13 3 -15 -8L-8 -5L-13 -19Q0 -16 4 -6L7 -11Q15 -4 10 6Z" fill="#fc682e" stroke="#ffefaa" stroke-width="2"/>
    <path d="M6 5Q-1 9 -5 -2L0 0L-2 -7Q8 -1 6 5Z" fill="#fff7b3"/>
  </g>`;
}

function weaveSky(night: boolean): string {
  const id = night ? 'siege' : 'weave';
  const ink = night ? '#1a2052' : '#412245';
  const ridge = night ? '#34477d' : '#9e4974';
  const sky = night ? ['#10103d', '#729ede'] : ['#b85883', '#ffcc8d'];
  const edge = night ? '#accfff' : '#ffb9a7';
  return `<defs>
    <linearGradient id="${id}-sky" x2="0" y2="1">
      <stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/>
    </linearGradient>
    <pattern id="${id}-net" patternUnits="userSpaceOnUse" width="14" height="14">
      <path d="M0 0L14 14M0 14L14 0" stroke="#ffca49" stroke-width="1.7"/>
    </pattern>
    ${night ? '<radialGradient id="beacon-glow"><stop stop-color="#fff270"/><stop offset=".45" stop-color="#ff8f2f" stop-opacity=".58"/><stop offset="1" stop-color="#ff4f13" stop-opacity="0"/></radialGradient>' : ''}
  </defs>
  <rect width="210" height="118" fill="${ink}"/>
  <rect width="210" height="68" fill="url(#${id}-sky)"/>
  <circle cx="104" cy="27" r="26" fill="${edge}" opacity=".34"/>
  <circle cx="104" cy="27" r="19" fill="${night ? '#f2fbff' : '#fff7bc'}"/>
  ${night ? `<circle cx="106" cy="26" r="17" fill="#212252"/>
    <path d="M80 10V16M77 13H83M135 23V31M131 27H139M195 6V12M192 9H198" stroke="#fff" stroke-width="1.4"/>` :
    `<path d="M0 21Q37 48 76 14M210 21Q173 48 134 14" stroke="${ink}" stroke-width="1.7"/>
     <path d="M0 21L13 28L9 53L3 48L-4 49ZM19 30L32 32L28 54L22 48L14 50ZM210 21L197 28L201 53L207 48L214 49ZM191 30L178 32L182 54L188 48L196 50Z"
       fill="#b93152" stroke="#ffd684" stroke-width="1.3"/>`}
  <path d="M0 53L24 39L41 52L67 32L97 49L132 39L152 48L170 36L210 55V69H0Z" fill="${ridge}"/>
  <g fill="${ink}">
    <g transform="translate(14 30) scale(.76)">${skyline}</g>
    <g transform="translate(194 30) scale(.76)">${skyline}</g>
  </g>
  <ellipse cx="105" cy="95" rx="122" ry="42" fill="${ridge}" stroke="${edge}" stroke-width="2"/>
  <ellipse cx="105" cy="94" rx="102" ry="34" fill="${ink}" stroke="${edge}" stroke-width="1.2"/>
  <path d="M42 22L70 50" stroke="#adfffa" stroke-width="1.8" stroke-dasharray="4 3"/>
  <path d="M169 22L68 100" stroke="#ffbc41" stroke-width="2.2"/>
  ${swallow(42, 22, false)}${swallow(169, 22, true)}`;
}

const wall = `<path d="M70 50V71L128 106V85Z" fill="#34ffff" fill-opacity=".43" stroke="#62fff0" stroke-width="2"/>
  <path d="M70 50L128 85" stroke="#f0ffff" stroke-width="2"/>
  <path d="M70 48V71M128 83V106" stroke="#84ffff" stroke-width="4"/>
  <path d="M70 40L75 48L70 56L65 48ZM128 75L133 83L128 91L123 83Z" fill="#19b4cd" stroke="#e2ffff" stroke-width="2"/>`;

function net(id: 'siege' | 'weave', x: number, y: number): string {
  return `<g transform="translate(${x} ${y}) rotate(-7)">
    <path d="M0-25L30 0L0 25L-30 0Z" stroke="#f9932b" stroke-width="5" stroke-linejoin="round"/>
    <path d="M0-25L30 0L0 25L-30 0Z" fill="url(#${id}-net)" stroke="#fff5ac" stroke-width="2"/>
    <path d="M-11-7L-6-10L-4-18L-2-10L4-7L-2-5L-4 4L-6-5Z" fill="#fffad9"/>
  </g>`;
}

function beacon(x: number, y: number): string {
  return `<g transform="translate(${x} ${y})">
    <circle cy="-11" r="24" fill="url(#beacon-glow)"/>
    <path d="M-6-17H6L5-7H-5Z" fill="#ff8a27" stroke="#ffda6b"/>
    <path d="M-9-17L0-23L9-17ZM-7-7H7L4-3L8 0H-8L-4-3Z" fill="#682240" stroke="#ffbc52" stroke-width="1.4"/>
    <path d="M0-16L3-12L0-8L-3-12Z" fill="#fffed5"/>
  </g>`;
}

function abyss(final: boolean) {
  const id = final ? 'eclipse' : 'slash';
  const rim = final ? '#ffd48e' : '#daafff';
  return `<defs>
    <linearGradient id="${id}-sky" x2="0" y2="1">
      <stop stop-color="${final ? '#411535' : '#130f37'}"/>
      <stop offset=".62" stop-color="${final ? '#ac364c' : '#5e3597'}"/>
      <stop offset="1" stop-color="${final ? '#ffae5b' : '#e18bff'}"/>
    </linearGradient>
    <radialGradient id="${id}-glow">
      <stop offset=".4" stop-color="#fffbaa"/><stop offset="1" stop-color="#ff8346" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="210" height="118" fill="#0c0927"/>
  <rect width="210" height="68" fill="url(#${id}-sky)"/>
  <path d="M0 37L24 59L45 44L65 56L92 34L142 62L168 49L190 59L210 36V69H0Z" fill="#241545"/>
  <path d="M15 7V14M12 10H18M145 14V20M142 17H148M57 19V26M54 22H60" stroke="#fff4fa" stroke-width="1.35"/>
  <ellipse cx="105" cy="101" rx="120" ry="45" fill="#261c48" stroke="${rim}" stroke-width="2"/>
  <ellipse cx="105" cy="101" rx="101" ry="38" fill="#151233" stroke="${rim}" stroke-width="1.25"/>
  <path d="M3 86L9 91L14 80M173 66L180 72L187 70M97 61L105 65L113 61" stroke="${rim}" stroke-width="1.7"/>`;
}

const crown = `<g transform="translate(105 39)">
  <circle r="59" fill="url(#eclipse-glow)"/>
  <circle r="34" fill="#21122f" stroke="#ffcd56" stroke-width="3"/>
  <circle r="29" stroke="#fff1bb" stroke-width="1.5" stroke-dasharray="10 6"/>
  ${[-1, 1].map((side) => `<g transform="scale(${side} 1)">
    <path d="M11-4Q42-32 101-24L78-14L99-11L81-3L107 6L80 8L77 19L52 16L64 27L33 22L42 36L11 15Z" fill="#16132f" stroke="#ffbd6b" stroke-width="1.9"/>
    <path d="M27-4L76-18L41 0L80-3L39 12L20 6Z" fill="#61417b"/>
    <path d="M37 5L59-10L88-9L65 2Z" fill="#ffb05d"/><path d="M53 0L63-7L77-6L64-2Z" fill="#c22848"/>
    <path d="M0-8L28-24L24-5L32-6L23 7L26 12L8 15L0 20Z" fill="#19122f" stroke="#ffdf8b"/>
    <path d="M0-15L13-10L21-15L14 6L0 18Z" fill="#ef9b43" stroke="#fff1b4"/>
    <path d="M0-14L20-13L4-2Z" fill="#fff3bb"/>
    <path d="M3 4L22-7L15 4L7 7Z" fill="#2d142d"/>
    <path d="M5 4L15-2L11 3Z" fill="#ff413d" stroke="#ffaf71"/>
  </g>`).join('')}
  <path d="M0-24L6-12L0-3L-6-12Z" fill="#96163c" stroke="#fff0b7" stroke-width="1.7"/>
  <path d="M-3 8L0 5L3 8L0 16Z" fill="#fffabc"/>
</g>`;

function arena(night: boolean): string {
  const id = night ? 'chase' : 'hunt';
  const sky = night ? ['#151c54', '#564b94', '#b58ec1'] : ['#bc5878', '#ff9372', '#ffdc93'];
  const rim = night ? '#9ad9ff' : '#ffda95';
  const tiles = night ? '#3a427c' : '#77506b';
  return `<defs>
    <linearGradient id="${id}-sky" x2="0" y2="1">
      <stop stop-color="${sky[0]}"/><stop offset=".48" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/>
    </linearGradient>
    <pattern id="${id}-tile" width="36" height="16" patternUnits="userSpaceOnUse">
      <rect width="36" height="16" fill="${tiles}"/>
      <path d="M0 0L36 16M0 16L36 0" stroke="#211f45" opacity=".33"/>
    </pattern>
  </defs>
  <path d="M0 0H210V61H0Z" fill="url(#${id}-sky)"/>
  <circle cx="89" cy="27" r="33" fill="#fff2ba" opacity=".15"/>
  <circle cx="89" cy="27" r="23" fill="#fff2ba" opacity=".23"/>
  <circle cx="89" cy="27" r="18" fill="${night ? '#fff9dc' : '#fff1ad'}"/>
  <path d="M0 35L25 20L53 37L66 31L95 45L131 25L153 39L192 20L210 33V54H0Z" fill="${night ? '#594b91' : '#d17179'}"/>
  <path d="M0 42L19 37L44 45L64 38L105 50L128 37L155 45L185 33L210 42V59H0Z" fill="${night ? '#302f67' : '#984e65'}"/>
  <g fill="${night ? '#1c214c' : '#582f52'}">
    <g transform="translate(12 33) scale(.5)">${skyline}</g>
    <g transform="translate(34 10) scale(.98)">${skyline}</g>
    <g transform="translate(54 36) scale(.45)">${skyline}</g>
    <g transform="translate(126 34) scale(.55)">${skyline}</g>
    <g transform="translate(189 19) scale(.8)">${skyline}</g>
  </g>
  <path d="M0 54H210V118H0Z" fill="${night ? '#3a417d' : '#d67971'}"/>
  <path d="M8 57H59M71 56H109M181 57H210M0 62H34M185 61H196M8 66H27M186 66H210" stroke="${rim}" stroke-width="1.5"/>
  <ellipse cx="105" cy="94" rx="102" ry="34" fill="#241d43"/>
  <ellipse cx="105" cy="87" rx="102" ry="31" fill="url(#${id}-tile)" stroke="${rim}" stroke-width="2"/>
  <ellipse cx="105" cy="87" rx="93" ry="26" stroke="#282142" stroke-width="6"/>
  <ellipse cx="105" cy="87" rx="93" ry="26" stroke="${rim}" stroke-width="1.5"/>
  <path d="M101 108L105 104L109 108L105 112Z" fill="${rim}"/>`;
}

export const borrowArtwork = {
  21: {
    theme: '回弹反击', accent: '#ffca87',
    scene: `${arena(false)}
    <path d="M53 18H75M96 27H121M87 31H110M106 10H141" stroke="#ffdf9e" stroke-linecap="round" stroke-width="1.5"/>
    <path d="M160 31L167 68" stroke="#fff0ad" stroke-width="1.5" stroke-dasharray="3 3"/>
    <path d="M137 27L148 21L139 8Q159 11 163 19L174 16L182 20L172 23Q165 32 151 36L154 26Z"
      fill="#fff6de" stroke="#764363" stroke-width="1.8"/>
    <ellipse cx="166" cy="68" rx="19" ry="5" fill="#282041" stroke="#ffecaf" stroke-width="2"/>
    <ellipse cx="111" cy="83" rx="28" ry="10" fill="#ffe788" opacity=".14" stroke="#fff0bc" stroke-width="2"/>
    <g transform="translate(111 83) scale(1.2)">${fox}</g>
    <path d="M49 98L166 68" stroke="#42fcda" stroke-width="4"/>
    <path d="M49 98L166 68" stroke="#fbffdc" stroke-width="2" stroke-dasharray="5 6"/>
    ${shadow}`,
  },
  22: {
    theme: '双兽夹击', accent: '#9edfff',
    scene: `${arena(true)}
    <path d="M9 9V15M6 12H12M57 21V27M54 24H60M119 11V17M116 14H122M192 5V11M189 8H195" stroke="#fff3d6" stroke-width="1.6"/>
    <path d="M147 33L84 80Q108 86 190 80L161 33Z" fill="#6afafa" opacity=".23"/>
    <circle cx="154" cy="27" r="22" fill="#56e3ff" opacity=".17"/>
    <circle cx="154" cy="27" r="14" fill="#7ef9ff" opacity=".3"/>
    <path d="M154 0V19M154 36V45" stroke="#c5edff" stroke-width="2"/>
    <path d="M145 21H163V34H145Z" fill="#6deaff" stroke="#ecffff" stroke-width="2"/>
    <path d="M141 20L154 13L167 20L164 22H144ZM144 34H164L160 38H148Z" fill="#262146" stroke="#a3faff" stroke-width="1.2"/>
    <path d="M154 22V33" stroke="#efffff" stroke-width="4"/>
    <path d="M49 98L97 72M49 98L161 93" stroke="#fa7788" stroke-width="2" stroke-dasharray="5 3"/>
    <circle cx="49" cy="98" r="17" stroke="#ff9a8c" stroke-width="2.2"/>
    <g transform="translate(97 72)">${fox}</g>
    <g transform="translate(161 93) scale(-1 1)">${wolf}</g>
    ${shadow}`,
  },
  23: {
    theme: '争夺灯火', accent: '#ffdb89',
    scene: `<defs>
      <linearGradient id="contest-sky" x2="0" y2="1">
        <stop stop-color="#2d6394"/><stop offset=".45" stop-color="#65babb"/><stop offset=".8" stop-color="#ffddb6"/>
      </linearGradient>
      <radialGradient id="contest-fire"><stop stop-color="#ffeb77"/><stop offset="1" stop-color="#ff8f39" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="210" height="118" fill="url(#contest-sky)"/>
    <circle cx="103" cy="28" r="25" fill="#ffeeb8" opacity=".37"/>
    <circle cx="103" cy="28" r="18" fill="#fff3bd"/>
    <path d="M0 65L30 39L48 51L63 32L86 56L141 37L159 56L184 34L210 58V81H0Z" fill="#4b7194"/>
    <path d="M0 45Q8 36 21 44Q27 52 53 52Q87 52 88 62H0ZM210 50Q193 38 176 51Q158 46 139 60H210Z" fill="#dff9e9"/>
    <path d="M0 52Q10 47 42 59H91L119 65Q125 57 149 57Q158 52 178 59Q197 53 210 55V77H0Z" fill="#ffe8c2"/>
    <ellipse cx="104" cy="98" rx="133" ry="39" fill="#334d6f" stroke="#fff4ab" stroke-width="2"/>
    <ellipse cx="104" cy="93" rx="99" ry="24" fill="#4e6d8c" stroke="#8dbabf" stroke-width="2"/>
    <ellipse cx="104" cy="93" rx="83" ry="18" stroke="#fff6ae" stroke-dasharray="3 5"/>
    <path d="M46 95Q60 76 83 67L160 27M154 100Q150 65 122 60L47 30" stroke="#faeac8" stroke-width="1.8" stroke-dasharray="4 4"/>
    ${swallow(44, 25, false)}${swallow(165, 24, true)}
    <ellipse cx="105" cy="89" rx="34" ry="7" fill="#221d43" opacity=".72"/>
    <path d="M80 88L98 75H111L130 88Z" fill="#2b3053" stroke="#fbcb82" stroke-width="2"/>
    <path d="M87 69H123L114 78H97Z" fill="#4a3354" stroke="#ffcc7b" stroke-width="2"/>
    <circle cx="105" cy="58" r="36" fill="url(#contest-fire)"/>
    <path d="M104 69Q88 68 93 49L98 55Q105 44 102 34Q114 42 112 54L117 49Q124 65 104 69Z" fill="#ff6928" stroke="#fff7bc" stroke-width="2"/>
    <path d="M104 68Q98 66 100 59L104 61L107 51Q115 66 104 68Z" fill="#fff490"/>
    <path d="M49 98L104 65" stroke="#fff6a7" stroke-width="2.2"/>
    <g transform="translate(164 95) scale(-1 1)">${wolf}</g>
    ${shadow}`,
  },
  24: {
    theme: '虚影诱敌', accent: '#bca4ff',
    scene: `<defs>
      <radialGradient id="ward-glow"><stop stop-color="#ffcb74"/><stop offset=".4" stop-color="#ff6933" stop-opacity=".7"/><stop offset="1" stop-color="#ff5829" stop-opacity="0"/></radialGradient>
      <linearGradient id="ward-sky" x2="0" y2="1">
        <stop stop-color="#191a54"/><stop offset=".5" stop-color="#684975"/><stop offset="1" stop-color="#9c4873"/>
      </linearGradient>
    </defs>
    <rect width="210" height="118" fill="url(#ward-sky)"/>
    <circle cx="67" cy="24" r="26" fill="#a889ee" opacity=".22"/>
    <path d="M74 8A17 17 0 1 0 81 35A16 16 0 0 1 74 8Z" fill="#f1dbeb"/>
    <path d="M0 47L27 24L48 41L67 36L82 45L116 22L152 47L190 17L210 41V65H0Z" fill="#40315e"/>
    <g fill="#291f4d">
      <g transform="translate(15 23) scale(.74)">${skyline}</g>
      <g transform="translate(192 24) scale(.73)">${skyline}</g>
    </g>
    <ellipse cx="105" cy="95" rx="123" ry="51" fill="#29234b" stroke="#af8dac" stroke-width="2"/>
    <ellipse cx="105" cy="87" rx="94" ry="30" fill="#3b2f60" stroke="#806389" stroke-width="6"/>
    <path d="M24 73L85 94L54 51ZM110 44L84 83L143 80ZM182 86L120 109H192Z" fill="#e07767" opacity=".25"/>
    ${ward(28, 66)}${ward(109, 41)}${ward(185, 96)}
    <path d="M49 98Q136 126 160 56" stroke="#88f7ec" stroke-width="2" stroke-dasharray="3 5"/>
    <path d="M112 81L160 56" stroke="#ff728b" stroke-width="2.6"/>
    <ellipse cx="160" cy="56" rx="19" ry="9" fill="#ff7668" fill-opacity=".19" stroke="#ff756b" stroke-width="1.7"/>
    <g transform="translate(160 55)">
      <path d="M-12 0Q-8-7-11-12L-12-22L-4-18H4L11-22V-11L14 0Q9-3 4 1H-5Z" fill="#44bfbf" fill-opacity=".66" stroke="#8afff4" stroke-width="2"/>
      <path d="M-2-12V-8M5-12V-8" stroke="#e4ffff" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M-17-13H-26M-13-7H-29M-17-1H-22" stroke="#8afff4" stroke-width="1.8"/>
    </g>
    <g transform="translate(113 88)">${whiteFox}</g>
    ${shadow}`,
  },
  25: {
    theme: '空中接力', accent: '#ffcb73',
    scene: `${relaySky(false)}
    <path d="M125 56Q157 52 169 35M127 63Q149 64 161 54" stroke="#ffe293" stroke-width="2" stroke-linecap="round"/>
    <path d="M82 15V23M78 19H86M134 20V28M130 24H138M134 67V75M130 71H138" stroke="#fffed7" stroke-width="2"/>
    <g transform="translate(161 99) scale(-1 1)">${wolf}</g>
    ${passFire('relay', 118, 54)}
    ${shadow}`,
  },
  26: {
    theme: '骗过白狐', accent: '#ffa5bd',
    scene: `${relaySky(true)}
    <path d="M72 10V16M69 13H75M128 9V17M124 13H132M183 53V59M180 56H186" stroke="#f4e8ff" stroke-width="1.5"/>
    <g transform="translate(171 99) scale(-.84 .84)">${wolf}</g>
    <path d="M101 85L123 54" stroke="#ff617d" stroke-width="3" stroke-dasharray="4 3"/>
    <ellipse cx="123" cy="54" rx="20" ry="15" fill="#5b2146" stroke="#ff8491" stroke-width="2.4"/>
    <path d="M120 47L114 59M127 46L120 61M133 48L127 60" stroke="#ff8391" stroke-width="3" stroke-linecap="round"/>
    <g transform="translate(104 106) scale(.94)">${whiteFox}</g>
    ${passFire('intercept', 96, 32)}
    ${shadow}`,
  },
  27: {
    theme: '织网捕狼', accent: '#ffb99f',
    scene: `${weaveSky(false)}
    ${wall}
    <path d="M198 74H178M189 80H179M181 86H159M191 91H168" stroke="#c596fe" stroke-width="2.7" stroke-linecap="round"/>
    <g transform="translate(149 101) scale(-1.34 1.34)">${wolf}</g>
    <g transform="translate(105 71) scale(1.12)">${net('weave', 0, 0)}</g>
    ${shadow}`,
  },
  28: {
    theme: '双兽袭灯', accent: '#a1caff',
    scene: `${weaveSky(true)}
    ${beacon(15, 70)}${beacon(84, 113)}${beacon(192, 62)}
    <path d="M176 97L88 100" stroke="#ff758a" stroke-dasharray="6 3" stroke-width="2"/>
    ${wall}
    <path d="M122 44Q47 1 27 58" stroke="#ff9ca2" stroke-width="1.8" stroke-dasharray="4 3"/>
    <g transform="translate(86 57) rotate(-15) scale(.82)">${whiteFox}</g>
    <g transform="translate(169 100) scale(-1 1)">${wolf}</g>
    ${net('siege', 111, 72)}
    ${shadow}`,
  },
  29: {
    theme: '延迟影斩', accent: '#dfb3ff',
    scene: `${abyss(false)}
    <path d="M42 17L34 31L25 18L26 12ZM178 41L184 29L198 31L192 51Z" fill="#211844" stroke="#ce92fd"/>
    <g transform="translate(103 27)">
      <circle r="34" fill="url(#slash-glow)"/>
      <circle r="23" fill="#191137" stroke="#ffcc74" stroke-width="2.5" stroke-dasharray="29 7"/>
      <path d="M-31-13L-26 8L-9 20L-8 15L0 27L8 15L9 20L26 8L31-13L15-5L0-16L-15-5Z" fill="#35174e" stroke="#ffcf7b" stroke-width="1.6"/>
      <path d="M-23 1Q0-17 23 1Q0 23-23 1Z" fill="#8b3672" stroke="#ffe69c" stroke-width="1.7"/>
      <circle cy="1" r="9" fill="#ffc558"/>
      <path d="M0-9L5 1L0 12L-5 1Z" fill="#240e2f"/><circle cx="3" cy="-3" r="2.6" fill="#fffad2"/>
    </g>
    ${swallow(44, 46, false)}${swallow(166, 15, true)}
    <g transform="translate(165 101) scale(-1 1)">${wolf}</g>
    <g transform="translate(89 96) scale(.86)">${whiteFox}</g>
    <path d="M62 43L189 112" stroke="#fb4382" stroke-width="7" opacity=".65"/>
    <path d="M62 43L189 112" stroke="#fff1c3" stroke-width="2.2" stroke-dasharray="7 3"/>
    <path transform="translate(47 24) scale(.72)" d="M98 49L110 65L134 66L118 73L125 96L107 79L90 84L102 70Z" fill="#fff0bb"/>
    ${shadow}`,
  },
  30: {
    theme: '终幕决战', accent: '#ffbd70',
    scene: `${abyss(true)}
    ${crown}
    <path d="M49 98L166 77" stroke="#4ce8e7" stroke-width="10" opacity=".38"/>
    <path d="M49 98L166 77" stroke="#a0feff" stroke-width="2"/>
    <path d="M161 99L42 77" stroke="#120e2b" stroke-width="9"/>
    <path d="M161 99L42 77" stroke="#e783ab" stroke-width="1.8" stroke-dasharray="5 4"/>
    <path d="M105 68L119 87L105 106L91 87Z" fill="#bd3353" stroke="#ffef89" stroke-width="2"/>
    <path d="M105 73L108 84L115 87L108 90L105 101L102 90L95 87L102 84Z" fill="#fff4c0"/>
    ${swallow(24, 59, false)}${swallow(186, 59, true)}
    <g transform="translate(210 0) scale(-1 1)" opacity=".8">${shadow.replaceAll('#fff1be', '#ff7393').replaceAll('#fff3c3', '#ff4267')}</g>
    ${shadow}`,
  },
};
