// Coordinates include the mobile crop, roughly x = 510–930. Keep the
// foreground lamps outside it and a second, smaller pair just inside it.
function repeat(name: string, placements: number[][]) {
  return placements
    .map(
      ([x, y, scale = 1]) =>
        `<use href="#mk-night-${name}" transform="translate(${x} ${y}) scale(${scale})"/>`
    )
    .join('');
}

const skyline = `
  <pattern id="mk-night-windows" width="28" height="19" patternUnits="userSpaceOnUse">
    <path fill="#ffbb6d" d="M1 2h6v12H1z M9 2h6v12H9z M17 2h6v12h-6z"/>
    <path fill="#ffedb6" d="M9 4h6v8H9z M18 6h4v7h-4z"/>
    <path stroke="#723738" stroke-width="1.2" d="M0 6h24 M0 12h24 M4 1v4m8-4v4m8-4v4"/>
  </pattern>
  <g id="mk-night-roof" stroke-linejoin="round">
    <path fill="#101931" d="M-89 -17Q-77 -9 -49 -18L-21 -33H21L49 -18Q77 -9 89 -17L63 4H-63Z"/>
    <path fill="#346477" d="M-84 -15Q-73 -6 -50 -15L-17 -31H12L-34 -12L-61 -7Z"/>
    <path fill="none" stroke="#639599" stroke-width="2" d="M-87 -17Q-73 -10 -48 -18L-21 -33H21L48 -18Q73 -10 87 -17"/>
    <path fill="#321f2e" stroke="#0a1528" stroke-width="3" d="M-92 -20Q-82 -6 -38 -7H38Q82 -6 92 -20Q85 -4 59 4H-59Q-85 -4 -92 -20Z"/>
    <path fill="none" stroke="#c07950" stroke-width="1.3" d="M-89 -17Q-80 -1 -31 -2H31Q80 -1 89 -17 M-69 1H69"/>
    <path fill="none" stroke="#ffc172" stroke-width="1.8" d="M-42 4h43 M-80 -6l7 3 M70 -3l10 -3"/>
    <path fill="none" stroke="#122036" stroke-width="3" d="M-92 -20q10 0 6 4m178 -4q-10 0-6 4M-29 -38l6 5h46l6 -5"/>
  </g>
  <g id="mk-night-house">
    <path fill="#192038" d="M-58 0H58V47H-58Z"/>
    <path fill="url(#mk-night-windows)" d="M-52 10H-12V32H-52Z M-5 10H48V32H-5Z"/>
    <path fill="#0b192b" d="M-59 0H59V6H-59Z M-59 31H59V41H-59Z M-26 6h14v27h-14z M22 6h7v27h-7z"/>
    <path fill="none" stroke="#97493d" stroke-width="3" d="M-54 4v30m44 -30v30M51 4v30M-64 35H64"/>
    <use href="#mk-night-roof"/>
  </g>
  <g id="mk-night-pagoda">
    <path d="M0 -189L4 -154L17 -146V-142H-17V-146L-4 -154Z" fill="#12203a"/>
    <path d="M0 -178V-158M-4 -161H4" stroke="#de9264" stroke-width="1.7"/>
    <circle cy="-168" r="3" fill="#ffc987"/>
    <use href="#mk-night-house" transform="translate(0 -125) scale(.56 .68)"/>
    <use href="#mk-night-house" transform="translate(0 -96) scale(.72 .81)"/>
    <use href="#mk-night-house" transform="translate(0 -64) scale(.9 .91)"/>
    <use href="#mk-night-house" transform="translate(0 -27) scale(1.09 1.02)"/>
    <path d="M-69 8H69V29H-69Z" fill="#10182d"/>
    <path d="M-72 6H72 M-68 17H68" stroke="#be7852" stroke-width="2"/>
  </g>
  <g id="mk-night-cloud" fill="currentColor">
    <path d="M-170 2H-70Q-50 2 -44 -4Q-37 -10 -57 -10H-94Q-101 -10 -101 -14Q-101 -17 -94 -17H-6C12 -17 11 -26 28 -26H115Q124 -26 124 -23Q124 -20 115 -20H72C48 -20 50 -9 34 -9H16Q8 -9 8 -5Q8 -1 16 -1H173L55 2H-1L-29 8H-153Z"/>
    <path d="M-124 -5H-63M61 -9h74M21 8h45" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  </g>`;

const light = `
  <radialGradient id="mk-night-glow">
    <stop stop-color="#ffe095" stop-opacity=".85"/>
    <stop offset=".25" stop-color="#ff9546" stop-opacity=".47"/>
    <stop offset=".55" stop-color="#f85826" stop-opacity=".16"/>
    <stop offset="1" stop-color="#e25325" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="mk-night-silk" cy=".6">
    <stop stop-color="#fff2a9"/>
    <stop offset=".5" stop-color="#ff9d39"/>
    <stop offset=".85" stop-color="#eb4622"/>
    <stop offset="1" stop-color="#9c2325"/>
  </radialGradient>
  <g id="mk-night-lamp">
    <path d="M0 -1500V52" fill="none" stroke="#371c28" stroke-width="4"/>
    <path d="M-1 -1500V-51" stroke="#b87f50" stroke-width="1"/>
    <path d="M0 -82L8 -69L0 -56L-8 -69Z M0 51L7 60L0 70L-7 60Z" fill="#af3220" stroke="#d3934b" stroke-width="2"/>
    <path fill="#ce4027" d="M-4 72H4Q3 102 10 115L2 112V119L-4 111L-8 117Q-3 90 -4 72"/>
    <path d="M0 77L2 112 M-3 77L-5 107" stroke="#fd8840" stroke-width="1.5"/>
    <path fill="#ffc456" d="M-6 70H6V77H-6Z M-4 -73H4V-65H-4Z"/>
    <path fill="url(#mk-night-silk)" stroke="#d45425" stroke-width="2" d="M-21 -43Q-50 -25 -34 29L-20 43H20L34 29Q50 -25 21 -43Z"/>
    <g fill="none" stroke="#9f2c1d" stroke-width="1.5" opacity=".7">
      <path d="M-14 -42Q-33 -8 -14 42M14 -42Q33 -8 14 42 M-6 -42Q-14 -3 -6 42 M6 -42Q14 -3 6 42"/>
      <path d="M-33 -29Q0 -36 33 -29 M-34 26Q0 34 34 26 M-37 -19Q0 -25 37 -19 M-37 17Q0 23 37 17"/>
    </g>
    <path fill="#522330" stroke="#ffb958" stroke-width="1.8" d="M-25 -41L-20 -49H20L25 -41Z M-23 41H23L18 49H-18Z"/>
    <path fill="#ffce69" d="M-15 -51L0 -58L15 -51 M-10 51H10L0 55Z"/>
    <path fill="#fff0a0" d="M0 -14L8 0L0 14L-8 0Z"/>
    <circle r="114" fill="url(#mk-night-glow)" opacity=".56"/>
  </g>
  <g id="mk-night-star" fill="#ffe1a6"><path d="M0 -6L1 -1L5 0L1 1L0 6L-1 1L-5 0L-1 -1Z"/></g>`;

function river() {
  const lights = [
    [34, 90],
    [93, 163],
    [151, 93],
    [211, 122],
    [323, 71],
    [431, 143],
    [504, 82],
    [598, 108],
    [700, 139],
    [785, 94],
    [934, 171],
    [1111, 88],
    [1186, 174],
    [1298, 112],
    [1354, 174],
    [1414, 136],
  ];
  return `<path d="M0 660H1440V900H0Z" fill="url(#mk-night-river)"/>
    <path d="M0 658H1440" stroke="#102034" stroke-width="12"/>
    <g fill="url(#mk-night-reflection)">
      ${lights.map(([x, h]) => `<rect x="${x - 28}" y="665" width="56" height="${h}"/>`).join('')}
    </g>
    <g fill="none" stroke-linecap="round" stroke-width="2.6">
      ${lights
        .map(
          ([x, h], i) => `<path transform="translate(${x} 669) scale(1 ${h / 140})"
        stroke="${i % 3 ? '#ffc370' : '#ff7b47'}" opacity="${i % 2 ? '.55' : '.36'}"
        d="M-18 0h27 M-7 5h19 M-15 12h23 M-6 17h4 M-12 26h31 M-5 34h16 M-20 39h15 M0 47h7 M-16 51h5 M-1 56h18 M-15 74h19 M-10 92h10 M4 113h6"/>`
        )
        .join('')}
      <path stroke="#70a39d" opacity=".22" d="M0 702H98M40 746H187M192 747H209M115 818H266M0 832H99 M325 793H478 M426 752H571 M584 824H746 M627 853H812 M735 780H973 M986 780H998 M1266 776H1440 M1222 806H1356 M1158 728H1416 M997 878H1178 M1211 854H1440"/>
    </g>`;
}

export function nightMarket(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="100%" height="100%" display="block" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="mk-night-sky" x2="0" y2="1">
        <stop stop-color="#060e22"/><stop offset=".29" stop-color="#1b3952"/>
        <stop offset=".54" stop-color="#577580"/><stop offset=".74" stop-color="#ef9871"/>
      </linearGradient>
      <radialGradient id="mk-night-halo">
        <stop stop-color="#ffedb7" stop-opacity=".72"/>
        <stop offset=".34" stop-color="#95d4d3" stop-opacity=".3"/>
        <stop offset="1" stop-color="#74cfee" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="mk-night-river" x2="0" y2="1"><stop stop-color="#26395a"/><stop offset=".54" stop-color="#112942"/><stop offset="1" stop-color="#081426"/></linearGradient>
      <linearGradient id="mk-night-reflection" x2="0" y2="1"><stop stop-color="#ffa74d" stop-opacity=".24"/><stop offset="1" stop-color="#f46742" stop-opacity="0"/></linearGradient>
      <linearGradient id="mk-night-fog" x2="0" y2="1"><stop stop-color="#926574" stop-opacity="0"/><stop offset=".5" stop-color="#d4856f" stop-opacity=".4"/><stop offset="1" stop-color="#eea06f" stop-opacity=".1"/></linearGradient>
      <radialGradient id="mk-night-edge" r=".72"><stop offset=".54" stop-color="#040d25" stop-opacity="0"/><stop offset="1" stop-color="#03081e" stop-opacity=".72"/></radialGradient>
      ${skyline}${light}
    </defs>
    <style>
      @keyframes mk-night-breathe {0%,100%{opacity:.23}50%{opacity:.75}}
      @media (prefers-reduced-motion:no-preference){
        .mk-night-haze{animation:mk-night-breathe 5.5s ease-in-out infinite}
        .mk-night-haze:nth-child(even){animation-delay:-2.4s}
      }
    </style>
    <rect width="1440" height="900" fill="url(#mk-night-sky)"/>
    <circle cx="212" cy="193" r="282" fill="url(#mk-night-halo)"/>
    <circle cx="212" cy="193" r="63" fill="#fff5ce"/>
    <circle cx="212" cy="193" r="74" stroke="#ffefb7" stroke-opacity=".38" fill="none"/>
    <path fill="#ffe1a7" d="M167 190q28 -67 81 -39q-42 -35 -81 39M176 227q25 0 30 -10q10 -11 18 -6h42q-37 69 -90 16Z" opacity=".45"/>
    ${repeat('star', [
      [46, 271],
      [126, 100, 0.7],
      [304, 144],
      [422, 71, 0.7],
      [486, 226],
      [606, 89],
      [832, 158, 0.6],
      [955, 72],
      [1074, 222],
      [1170, 86, 0.8],
      [1298, 143],
      [1383, 259],
    ])}
    <path stroke="#d0dfd5" stroke-linecap="round" stroke-width="2.5" opacity=".72" d="M75 78h0 M300 90h0 M341 43h0 M375 122h0 M536 253h0 M577 162h0 M621 75h0 M751 105h0 M831 49h0 M902 235h0 M946 93h0 M998 160h0 M1048 131h0 M1092 54h0 M1184 173h0 M1158 305h0 M1260 237h0 M1332 84h0 M1400 150h0"/>
    <g color="#b1d6d2" opacity=".3">
      ${repeat('cloud', [
        [55, 203, 0.69],
        [336, 229, 0.85],
        [782, 307, 1.8],
        [1250, 206, 1.3],
        [1411, 177, 0.7],
      ])}
    </g>
    <path fill="#35516a" d="M0 297L92 331L111 325L180 358L335 215L388 289L434 263L556 361L722 291L966 369L1108 213L1140 230L1169 210L1279 334L1344 289L1440 342V625H0Z"/>
    <path fill="#557686" d="M180 358L335 215L307 279L297 275L274 320L252 315L234 342Z M966 369L1108 213L1079 282L1057 283L1020 339Z M1140 230L1169 210L1176 246Z"/>
    <path fill="#253c58" d="M0 377L67 326L178 420L272 364L287 367L378 309L552 446L891 426L1015 353L1074 392L1163 333L1194 342L1382 265L1440 306V624H0Z"/>
    <g color="#c0c8c8" opacity=".28">${repeat('cloud', [
      [172, 385, 2.1],
      [551, 332],
      [1017, 419, 1.65],
      [1370, 325],
    ])}</g>
    <g opacity=".62">
      ${repeat('pagoda', [
        [205, 479, 0.75],
        [431, 486, 1.1],
        [577, 373, 0.82],
        [828, 381, 0.59],
        [1047, 421, 0.86],
        [1223, 484, 0.83],
        [1403, 476, 0.72],
      ])}
      ${repeat('house', [
        [2, 427, 1.4],
        [319, 459, 1.2],
        [496, 453, 1.4],
        [697, 417, 2],
        [1098, 458, 1.7],
        [1310, 461, 1.2],
      ])}
    </g>
    <rect y="337" width="1440" height="285" fill="url(#mk-night-fog)"/>
    <path d="M0 496L226 518L413 474L798 483L921 523L1011 508L1124 467L1306 504L1440 441V660H0Z" fill="#25344d"/>
    ${repeat('pagoda', [
      [98, 553, 1.43],
      [296, 560, 0.86],
      [519, 527, 1.05],
      [963, 563, 1.03],
      [1164, 552, 0.8],
      [1346, 557, 1.56],
    ])}
    ${repeat('house', [
      [13, 550, 1.39],
      [198, 568, 1.71],
      [394, 535, 1.63],
      [582, 551, 1.63],
      [833, 556, 2.1],
      [1103, 551, 1.54],
      [1240, 573, 1.5],
      [1429, 553, 1.4],
    ])}
    <path d="M0 592Q182 600 335 561H1143Q1334 608 1440 570V663H0Z" fill="#111f34"/>
    ${repeat('house', [
      [55, 596, 0.98],
      [128, 604, 0.72],
      [212, 618, 1.07],
      [323, 592, 0.89],
      [435, 612, 1.11],
      [529, 600, 0.68],
      [619, 619, 1.08],
      [735, 592, 0.95],
      [874, 609, 1.42],
      [1018, 611, 0.85],
      [1112, 602, 0.91],
      [1229, 610, 1.12],
      [1335, 592, 0.89],
      [1438, 604, 1.02],
    ])}
    ${river()}
    <rect width="1440" height="900" fill="url(#mk-night-edge)"/>
    <g opacity=".42">${repeat('lamp', [
      [387, 156, 0.41],
      [538, 115, 0.37],
      [901, 113, 0.38],
      [1035, 170, 0.49],
    ])}</g>
    <path fill="none" stroke="#121426" stroke-width="6" d="M-10 59Q116 82 297 -18M1455 41Q1313 78 1098 -20"/>
    ${repeat('lamp', [
      [131, 82, 0.51],
      [1260, 99, 0.64],
      [47, 154, 0.89],
      [1381, 167, 1.08],
    ])}
    <g class="mk-night-mobile">${repeat('lamp', [
      [594, 36, 0.43],
      [636, 24, 0.24],
      [792, 23, 0.25],
      [845, 32, 0.42],
    ])}</g>
    <g fill="url(#mk-night-glow)" opacity=".77">
      <circle class="mk-night-haze" cx="47" cy="154" r="94"/>
      <circle class="mk-night-haze" cx="1381" cy="167" r="126"/>
    </g>
    <g opacity=".8">${repeat('star', [
      [36, 308, 0.72],
      [74, 589, 0.8],
      [152, 713, 0.72],
      [355, 763, 0.65],
      [527, 841, 0.87],
      [839, 799],
      [883, 855, 0.72],
      [1177, 683, 0.94],
      [1359, 747],
      [1389, 479, 0.75],
      [1411, 329, 0.6],
    ])}</g>
  </svg>`;
}

export function felt(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="100%" height="100%" display="block" viewBox="0 0 1000 450" preserveAspectRatio="none">
    <defs>
      <radialGradient id="mk-felt-base" r=".69">
        <stop stop-color="#17494a"/><stop offset=".63" stop-color="#113a3e"/><stop offset="1" stop-color="#071f29"/>
      </radialGradient>
      <pattern id="mk-felt-grain" width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 0L6 6M3 0L6 3M0 3L3 6" stroke="#c5deaa" stroke-opacity=".045"/>
        <path d="M0 6L6 0" stroke="#020e22" stroke-opacity=".16"/>
      </pattern>
      <g id="mk-felt-star" fill="#fae0a5"><path d="M0 -12L2 -2L9 0L2 2L0 12L-2 2L-9 0L-2 -2Z"/></g>
      <g id="mk-felt-corner" stroke="#e6b565" stroke-width="1.7" fill="none" stroke-linecap="round">
        <path d="M13 176V48H47V14H195 M20 147V74H34V61H20V21H34V35H20 M35 20V34H21 M62 14V29H76V14"/>
        <path d="M12 51L4 43L12 35L20 43L12 51M43 14L35 6L27 14L35 22L43 14"/>
        <path d="M91 21H177L192 14L212 14L221 21L212 28L203 21L212 14M12 166L20 177L12 188L4 177L12 166"/>
        <path d="M26 119V89Q26 80 36 80H82C102 80 100 60 90 60C81 60 81 71 87 71H47C38 71 39 58 48 58H64C75 58 72 47 80 47H107C118 47 118 58 109 58C101 58 102 52 106 52 M26 133V90H89C108 90 107 72 124 72H148"/>
        <path d="M47 99H93C116 99 111 80 129 80H170Q180 80 180 70Q180 60 170 60H153C141 60 138 44 151 44H228 M101 37H173 M162 54H215 M83 108H123Q133 108 133 100Q133 94 126 94Q117 94 119 100 M34 136V111H63" opacity=".65"/>
        <path d="M45 51L54 42L63 51L54 60ZM54 45V33H86" opacity=".84"/>
        <use href="#mk-felt-star" transform="translate(69 126) scale(.8)" stroke="none"/>
        <use href="#mk-felt-star" transform="translate(188 98) scale(.56)" stroke="none"/>
      </g>
      <g id="mk-felt-petal" fill="none" stroke="#bad7a9">
        <path d="M500 36L511 53L500 71L489 53Z M500 84Q535 121 500 170Q465 121 500 84ZM500 99L505 123L500 149L495 123Z"/>
        <use href="#mk-felt-star" transform="translate(500 54) scale(.7)"/>
      </g>
    </defs>
    <rect width="1000" height="450" fill="url(#mk-felt-base)"/>
    <rect width="1000" height="450" fill="url(#mk-felt-grain)"/>
    <g opacity=".27">
      <use href="#mk-felt-corner"/>
      <use href="#mk-felt-corner" transform="translate(1000 0) scale(-1 1)"/>
      <use href="#mk-felt-corner" transform="translate(0 450) scale(1 -1)"/>
      <use href="#mk-felt-corner" transform="translate(1000 450) scale(-1 -1)"/>
    </g>
    <g fill="none" stroke="#cbe2b9" stroke-width="1.5" opacity=".072">
      <circle cx="500" cy="225" r="172"/><circle cx="500" cy="225" r="151"/>
      <circle cx="500" cy="225" r="143" stroke-dasharray="1 7" stroke-width="3"/>
      <circle cx="500" cy="225" r="49"/>
      ${Array.from({ length: 16 }, (_, i) => `<use href="#mk-felt-petal" transform="rotate(${i * 22.5} 500 225)"/>`).join('')}
      <use href="#mk-felt-star" transform="translate(500 225) scale(3)"/>
    </g>
  </svg>`;
}
