type Role = 'keeper' | 'dealer' | 'judge' | 'echo';

let instance = 0;

function silk(id: string, light: string, mid: string, dark: string) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2=".85" y2="1">
    <stop stop-color="${light}"/><stop offset=".46" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/>
  </linearGradient>`;
}

// The spirit has the keeper's silhouette and eyes, but the folds dissolve into wisps.
function lanternBearer(id: string, spirit: boolean) {
  const edge = spirit ? '#c4aeff' : '#ecb763';
  const light = spirit ? '#fff5ff' : '#fff3bd';
  const glow = spirit ? '#b7c4ff' : '#69f7e1';
  const cloak = spirit ? ['#a590ff', '#473a92', '#211c53'] : ['#48c7ba', '#116173', '#10273f'];
  const rim = spirit ? '#7d6ddd' : '#187a83';
  const deep = spirit ? '#221951' : '#0e273e';
  return `<defs>
    ${silk(id + 'robe', cloak[0], cloak[1], cloak[2])}
    ${silk(id + 'veil', light, spirit ? '#786bc7' : '#ffe7b9', spirit ? '#3c3076' : '#b9774e')}
    <radialGradient id="${id}eyes">
      <stop stop-color="${glow}" stop-opacity=".7"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  ${
    spirit
      ? `<path fill="#7268db" d="M18 125C-2 100 30 91 16 54Q36 68 31 100ZM113 140Q151 128 149 78C133 100 111 101 113 140Z"/>
  <path fill="${glow}" d="M23 34q5 22-7 24c6-10-3-12 7-24ZM146 40q-4 12-1 24-12-6 1-24Z"/>`
      : ''
  }
  <path fill="url(#${id}robe)" stroke="${edge}" stroke-width="2.1" d="M8 128Q19 110 42 100Q26 99 15 86C38 75 32 34 59 21Q49 18 46 12Q81 1 108 19C132 31 127 75 143 90Q136 100 120 102Q140 111 150 132C128 154 50 164 8 128Z"/>
  <path fill="${deep}" d="M22 87Q40 84 56 54Q63 33 93 29C67 14 56 34 53 55Q49 84 22 87ZM108 24Q130 55 112 81L126 97L137 90Q125 72 123 49Q118 28 108 24Z"/>
  <path fill="${glow}" d="M22 86Q33 75 37 57Q44 25 65 23Q45 34 42 60Q36 82 22 86ZM54 13Q84 4 105 20Q78 10 65 17Z"/>
  <path fill="#0b1328" stroke="${edge}" stroke-width="2" d="M45 88Q45 59 69 45Q88 36 94 26Q100 38 113 43Q132 52 125 80Q119 106 97 113Q64 109 45 88Z"/>
  <path fill="${rim}" d="M48 83Q53 55 75 46L89 38Q80 51 68 56Q54 64 48 83Z"/>
  <path fill="${edge}" d="M80 53Q74 32 97 31A13 13 0 1 0 108 49Q100 67 80 53Z" transform="translate(-2 -12)"/>
  <path fill="${light}" d="m98 28 2 5 5 2-5 2-2 6-2-6-5-2 5-2Z"/>
  <ellipse fill="url(#${id}eyes)" cx="79" cy="69" rx="21" ry="18"/>
  <ellipse fill="url(#${id}eyes)" cx="111" cy="68" rx="14" ry="17"/>
  <g fill="${light}">
    <ellipse cx="80" cy="68" rx="4.1" ry="7.8" transform="rotate(-9 80 68)"/>
    <ellipse cx="111" cy="67" rx="3.3" ry="7.2" transform="rotate(7 111 67)"/>
  </g>
  <path fill="url(#${id}veil)" stroke="${edge}" stroke-width="1.4" d="M53 69L75 85Q91 86 99 76L110 82L124 75Q118 101 97 110Q64 103 53 69Z"/>
  <path fill="${deep}" d="M58 75L76 89L87 90L78 93ZM101 81L115 86L108 92Z" opacity=".8"/>
  <path fill="${rim}" d="m99 83 4 7-5 11-4-11ZM80 95l9 1 5 8Z"/>
  <path fill="url(#${id}robe)" stroke="${edge}" stroke-width="1.8" d="M22 85Q54 86 74 97Q114 111 134 93L125 109Q96 121 70 119Q42 115 22 85Z"/>
  <path fill="${deep}" d="M48 103Q88 118 119 106L78 117L50 109ZM17 129L39 111L51 118L29 136ZM118 113L139 136L103 147L97 124Z"/>
  <path fill="${rim}" d="M37 106Q82 111 119 140L101 148Q73 121 37 106Z"/>
  <path d="M33 103Q88 116 117 144M129 103Q108 117 67 118L43 142M113 121L128 139" fill="none" stroke="${edge}" stroke-width="2"/>
  <path d="M12 125L36 112L25 129ZM49 133L59 119L63 140ZM129 112L145 132L137 133Z" fill="${glow}" opacity=".55"/>
  <path d="M85 110L99 121L88 140L73 121Z" fill="${deep}" stroke="${edge}" stroke-width="2.6"/>
  <path d="M86 114L93 122L88 132L80 122Z" fill="${glow}"/>
  <path d="M67 40Q55 46 48 57M51 91L45 75L39 80" stroke="${light}" stroke-width="1.4" fill="none"/>
  <path d="M44 58L53 69L42 80L35 69Z" fill="${deep}" stroke="${edge}" stroke-width="2"/>
  <path d="M44 63L48 69L42 75L39 69Z" fill="${glow}"/>
  <path d="M42 79L38 100L29 114L31 93Z" fill="${edge}"/>
  <path d="M43 83L43 100L37 110Z" fill="${light}"/>
  ${spirit ? '<path fill="#9387f7" d="M11 113Q40 140 92 150Q34 156 11 113ZM145 112Q155 136 120 152Q131 142 145 112Z"/>' : ''}`;
}

// A gilt folding fan, with ribs converging on the hinge.
function dealer(id: string) {
  const ribs = Array.from({ length: 10 }, (_, i) => {
    const shade = i % 2 ? '#fcb94a' : '#ffdf84';
    return `<g transform="rotate(${i * 12 - 52} 95 140)">
      <path d="M95 140L88 77L102 77Z" fill="${shade}"/>
      <path d="M95 140L88 77" fill="none" stroke="#b4492e" stroke-width="1.2"/>
      <path d="M89 82L95 89L101 82" stroke="#bc3e28" stroke-width="3" fill="none"/>
      <path fill="#9e3129" d="M95 114L91 105H99Z"/>
    </g>`;
  }).join('');
  return `<defs>
    ${silk(id + 'coat', '#ffcf57', '#dc5228', '#671e30')}
    ${silk(id + 'cap', '#ef782b', '#983232', '#401b33')}
    ${silk(id + 'skin', '#fff7cf', '#ffc973', '#de783a')}
  </defs>
  <path d="M7 127Q17 109 46 95L34 77Q23 50 60 34L111 25Q107 84 137 101L123 104Q143 116 151 132Q80 170 7 127Z" fill="url(#${id}coat)" stroke="#ffcb69" stroke-width="2"/>
  <path d="M46 95L26 107L39 130L60 126ZM96 44Q122 48 114 66T131 99L97 102L62 74Z" fill="#371d34"/>
  <path d="M42 101Q22 107 8 128L17 132Q27 118 42 115L56 134L70 123Z" fill="#ffe395"/>
  <path d="M43 105L24 116L33 121L41 114L56 127Z" fill="#9d3425"/>
  <path d="M35 59Q30 85 55 96L70 105Q113 94 115 55L92 40Z" fill="url(#${id}skin)" stroke="#6e1c28" stroke-width="2"/>
  <path d="M35 65L51 72L55 68L69 67L103 63L93 74L66 79L59 85L48 81Z" fill="#462136"/>
  <path d="M38 68L50 72L50 76Q42 76 38 68ZM68 72L89 67Q79 80 68 72Z" fill="#fff3a8"/>
  <path d="M38 63L52 67L47 61ZM63 67L94 56L81 65ZM45 79L53 84L39 82ZM66 81L79 76L84 79Z" fill="#c24127"/>
  <path d="M93 69Q112 70 114 55Q107 48 98 54L84 60Q101 68 96 88L117 91Q106 83 111 72Z" fill="#3a1e35"/>
  <path d="M104 55Q90 23 116 10L119 20Q128 11 144 10Q140 34 111 44Z" fill="#e95126" stroke="#ffc066" stroke-width="1.6"/>
  <path d="M106 48Q120 19 138 16Q123 24 106 48Z" fill="#ffdf85"/>
  <path d="M27 47Q38 10 78 12L106 31L119 49Z" fill="url(#${id}cap)" stroke="#ffd477" stroke-width="2"/>
  <path d="M42 38Q55 17 72 14L61 29L85 36L98 29L87 18L105 32L102 42Z" fill="#652534"/>
  <path d="M10 51Q35 34 70 32Q115 30 146 47Q116 58 71 60Q28 63 10 51Z" fill="#35182d" stroke="#ffbe54" stroke-width="2.6"/>
  <path d="M14 49Q77 17 145 47Q87 39 62 53Q29 54 14 49Z" fill="url(#${id}coat)"/>
  <path d="M18 49Q82 25 139 46M57 32L65 15Q74 20 79 30" fill="none" stroke="#fff0a6" stroke-width="1.8"/>
  <path d="M46 43L55 31L68 41L57 55Z" fill="#ffce62"/>
  <path d="M50 43L56 36L63 42L57 49Z" fill="#316973"/>
  <path d="M117 56L122 81M130 53L136 81" stroke="#ffc567" stroke-width="1.6" fill="none"/>
  <g fill="#ffdf82"><circle cx="122" cy="73" r="4"/><circle cx="136" cy="75" r="3"/></g>
  <path d="M119 79L125 78L131 98L118 92ZM135 79L139 78L145 93L135 90Z" fill="#e85932"/>
  <path d="M24 132Q15 115 24 107L32 103L40 109L40 129Z" fill="#542237" stroke="#ffc069" stroke-width="1.5"/>
  <path d="M27 104Q15 92 20 74Q32 78 32 85L38 82Q39 96 31 103Z" fill="#ffc96f"/>
  <path d="M24 77L28 94L31 89M26 118L35 114" stroke="#a4382b" stroke-width="2" fill="none"/>
  <path d="M35 107Q84 48 156 113L94 146Z" fill="#612238"/>
  ${ribs}
  <path d="M92 95l7-9 8 8-7 10Z" fill="#a32e2d"/>
  <path d="M96 95l3-5 4 4-3 5Z" fill="#ffed9c"/>
  <path d="M40 106L95 140L154 114" stroke="#71303a" stroke-width="4" fill="none"/>
  <path d="M30 128Q44 116 67 123L83 138L65 146Q34 144 30 128Z" fill="url(#${id}cap)" stroke="#ffd97d" stroke-width="2"/>
  <path d="M66 132Q74 120 87 124L101 132L99 144L74 148Z" fill="#552237" stroke="#ffd077" stroke-width="1.8"/>
  <circle cx="95" cy="140" r="5.5" fill="#dc4830" stroke="#ffed9c" stroke-width="2.5"/>`;
}

function judge(id: string) {
  return `<defs>
    ${silk(id + 'hat', '#653051', '#381e3a', '#15182c')}
    ${silk(id + 'ivory', '#fffcef', '#fff1cc', '#c4968b')}
    ${silk(id + 'sash', '#fa6752', '#ba2941', '#471d3b')}
  </defs>
  <path fill="url(#${id}hat)" stroke="#f6b262" stroke-width="2" d="M7 130Q20 102 39 100L32 63L30 50L48 30L107 27L125 52Q123 91 134 102L128 106Q146 117 154 133Q89 168 7 130Z"/>
  <path d="M40 75L28 99L22 96L32 56ZM105 90L123 53Q120 82 143 101L122 95L129 107Z" fill="#a62443"/>
  <path d="M48 76Q51 103 25 103L44 111L58 94L70 117L99 102L120 80L86 58Z" fill="#17152a"/>
  <path fill="url(#${id}sash)" stroke="#efb067" stroke-width="2" d="M9 125Q38 116 43 95L55 80L76 116L106 80L115 99L153 128L136 138L117 134Q67 165 28 137Z"/>
  <path fill="#621730" d="M46 86L39 103L64 134L67 110ZM117 92L102 118L81 143L133 115L110 110Z"/>
  <path fill="#242039" stroke="#ffd68e" stroke-width="2" d="M42 84L36 98L63 141L114 95L110 80L70 118Z"/>
  <path d="M69 126L43 92M58 137L43 116L25 128M85 141L107 119L128 127L110 133L103 126L115 125" fill="none" stroke="#f9b359" stroke-width="2.5"/>
  <path d="M36 52L105 42L112 71L90 99L65 109L42 93L32 74Z" fill="url(#${id}ivory)" stroke="#582336" stroke-width="2"/>
  <path d="M36 57L51 76L41 72L49 86L45 90L36 79ZM108 51L99 64L96 82L75 103L83 100L104 88L111 64ZM59 71L66 84L57 82Z" fill="#cea192"/>
  <path d="M34 61L53 70L51 73L40 71ZM65 71L96 58L86 69L68 75Z" fill="#2e1c33"/>
  <path d="M44 67L47 68L46 71L44 70ZM76 68L80 66L79 70L76 71Z" fill="#ffb03c"/>
  <path d="M34 53L52 64L44 54ZM68 64L91 49L83 52ZM40 77L49 81L48 88ZM77 78L94 72L79 89ZM60 90L71 90L65 94Z" fill="#c12538"/>
  <path d="M54 52L62 46L68 53L60 67Z" fill="#b42a40"/>
  <path d="M58 54L62 49L65 53L60 60Z" fill="#ffd887"/>
  <path fill="url(#${id}hat)" stroke="#fbc56f" stroke-width="2" d="M35 45L22 18L40 24L43 6L69 12L94 5L101 22L118 12L109 41L127 46L107 56L66 46L26 58L15 48Z"/>
  <path d="M23 43L6 22L9 45L31 54ZM114 42L149 22L142 43L116 54Z" fill="#b62a41" stroke="#ffbd61" stroke-width="2"/>
  <path d="M12 34L30 47L11 41ZM123 43L145 29L132 44ZM27 26L47 34L40 40ZM42 12L50 25L58 32L63 18L53 16L53 23ZM74 19L89 13L86 23L80 19L78 29L93 25L80 38ZM97 31L113 21L100 38Z" fill="#fff0a1"/>
  <path d="M21 49Q56 28 117 45L99 52L71 45L38 52Z" fill="#ba223d"/>
  <path d="M52 34L64 11L80 33L63 47Z" fill="#ffe098"/>
  <path d="M58 32L65 20L74 33L64 40Z" fill="#a61538"/>
  <path d="M62 32L65 25L66 33L64 36Z" fill="#ffeec0"/>
  <path d="M99 46Q116 51 109 75L96 89L97 68L88 71Z" fill="#281b31"/>
  <path d="M113 54L121 64L113 76L104 65Z" fill="#f4ba63"/>
  <path d="M113 58L117 65L112 71L108 65Z" fill="#c6213c"/>
  <path d="M112 76L117 80L117 102L109 94Z" fill="#ffce68"/>
  <path d="M111 88L107 114L99 119L104 98Z" fill="#d43a46"/>
  <path d="M78 116L94 126L78 144L62 129Z" fill="#371d34" stroke="#f9d184" stroke-width="2.6"/>
  <path d="M78 120L88 127L78 139L68 129Z" fill="#e3473c"/>
  <path d="M71 129L78 125L84 128L78 135L77 129Z" fill="#ffe4a5"/>
  <path d="M29 53L28 83M129 48L134 75" stroke="#ffc378" stroke-width="1.5" fill="none"/>
  <g fill="#ffbc6b"><circle cx="28" cy="70" r="3"/><circle cx="133" cy="66" r="3"/></g>
  <path d="M27 76L31 79L20 104ZM131 73L137 72L144 94Z" fill="#da2939"/>`;
}

export function portrait(who: Role): string {
  // Cards in motion can share a page with the same portrait at the table.
  const id = 'market-' + who + '-' + ++instance + '-';
  const art =
    who === 'dealer' ? dealer(id) : who === 'judge' ? judge(id) : lanternBearer(id, who === 'echo');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false">${art}</svg>`;
}
