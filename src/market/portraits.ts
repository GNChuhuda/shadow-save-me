type Role = 'keeper' | 'dealer' | 'judge' | 'echo' | 'pearl' | 'weaver' | 'crow' | 'regent';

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

// 鲛珠客 wears a scallop comb and carries the tide in a pearl.
function pearl(id: string) {
  const rim = '#9affeb';
  const gold = '#ffda8c';
  const ink = '#102841';
  const fins = ['', 'translate(160 0) scale(-1 1)']
    .map(
      (transform) => `<g transform="${transform}">
      <path fill="url(#${id}fin)" stroke="${rim}" stroke-width="2" d="M50 57Q21 51 5 29Q17 56 5 64Q22 68 19 84Q31 82 38 96L50 72Z"/>
      <path stroke="${rim}" stroke-width="1.8" d="M44 73Q24 62 12 43M46 75L9 64M44 77L20 83"/>
      <path fill="${gold}" d="M18 57l5 3-3 5-4-5ZM28 74l4-2 2 4-4 2Z"/>
    </g>`
    )
    .join('');
  return `<defs>
    ${silk(id + 'hair', '#ffffff', '#a5fff1', '#118fa6')}
    ${silk(id + 'fin', '#b6fff2', '#168ea1', '#3e3579')}
    ${silk(id + 'skin', '#e1fffa', '#81ebdf', '#3996a3')}
    ${silk(id + 'shell', '#fffac9', '#ffaf8c', '#aa577d')}
    <radialGradient id="${id}orb" cx=".36" cy=".29" r=".78">
      <stop stop-color="#fff"/><stop offset=".38" stop-color="#fff7d1"/>
      <stop offset=".76" stop-color="#eca5dc"/><stop offset="1" stop-color="#8884da"/>
    </radialGradient>
  </defs>
  <path fill="${ink}" stroke="${rim}" stroke-width="2" d="M12 129Q39 110 28 78Q14 22 74 13Q134 6 131 68Q124 102 150 129Q87 169 12 129Z"/>
  ${fins}
  <path fill="url(#${id}hair)" stroke="${rim}" stroke-width="2" d="M38 59Q22 25 65 15Q98 1 125 38Q136 57 120 81Q113 100 149 101Q145 127 113 123L83 99L48 100Q25 124 8 94Q32 104 38 59Z"/>
  <path fill="url(#${id}fin)" d="M52 65Q40 115 16 99Q36 124 60 87ZM111 62Q112 116 144 104Q117 131 97 92Z"/>
  <path fill="url(#${id}skin)" stroke="${ink}" stroke-width="2.6" d="M37 59L68 31L111 59Q109 94 68 107Q40 98 37 59Z"/>
  <path fill="${ink}" d="M37 60L58 69L54 73Q43 75 37 60ZM71 69L100 58Q89 78 75 73ZM57 88Q64 91 74 87Q66 95 57 88Z"/>
  <path fill="${gold}" d="M44 65L50 67L49 72L45 70ZM79 68L86 65L84 72L80 73Z"/>
  <path fill="#19798b" d="M43 76L52 79L50 84ZM80 80L98 73L85 84ZM63 73L66 82L60 81Z"/>
  <path fill="url(#${id}hair)" stroke="#267d94" stroke-width="1.8" d="M34 71Q25 25 67 18Q124 4 122 69Q81 61 69 38Q61 56 47 60L51 51Z"/>
  <path fill="#fff" d="M36 52Q40 25 67 23Q46 31 36 52ZM77 22Q105 14 117 54Q97 43 89 34L107 43Q95 26 77 22Z"/>
  <path fill="url(#${id}shell)" stroke="${gold}" stroke-width="2" d="M67 40L44 22Q39 10 53 14Q59 0 68 10Q78 1 83 14Q98 12 91 24Z"/>
  <path stroke="#fff4c1" stroke-width="2" d="M53 15L67 37L68 11M67 37L83 15"/>
  <path fill="${ink}" stroke="${gold}" stroke-width="2" d="M66 29L76 40L65 61L57 40Z"/>
  <circle fill="url(#${id}orb)" cx="66" cy="41" r="5.5"/>
  <path stroke="${gold}" stroke-width="2" d="M107 57Q132 68 117 89M35 65L29 87"/>
  <path fill="url(#${id}shell)" stroke="${gold}" stroke-width="1.7" d="M108 77L99 68Q96 61 104 61Q107 51 112 60Q125 58 117 69Z"/>
  <path fill="url(#${id}fin)" stroke="${rim}" stroke-width="2" d="M8 129Q15 114 41 111L38 93Q69 113 108 91L118 108Q144 116 151 129Q91 173 8 129Z"/>
  <path fill="${ink}" stroke="${gold}" stroke-width="2" d="M40 99L76 126L109 96L100 123L76 146L51 125Z"/>
  <path fill="${rim}" d="M16 129Q41 120 56 139L36 131L39 138ZM100 141Q115 120 140 128L119 131L126 135Z"/>
  <g fill="url(#${id}orb)" stroke="#fff9d8" stroke-width="1.6">
    <circle cx="28" cy="87" r="4"/><circle cx="117" cy="90" r="6"/>
    <circle cx="109" cy="82" r="3"/><circle cx="75" cy="122" r="16"/>
  </g>
  <path fill="#fff" d="M63 99L66 110L76 113L66 116L63 126L60 116L51 113L60 110Z"/>
  <path fill="${gold}" d="M49 119Q71 154 102 117Q81 167 49 119Z"/>`;
}

// The weaver draws a golden thread from her spindle into the embroidered veil.
function weaver(id: string) {
  const gold = '#ffcb72';
  const silkLight = '#fff2aa';
  const dark = '#211433';
  const fringe = Array.from({ length: 7 }, (_, i) => {
    const x = 38 + i * 10;
    const y = 69 + (3 - Math.abs(i - 3)) * 3;
    return `<path fill="${gold}" d="M${x} ${y}l3 5-3 7-3-7Z"/>`;
  }).join('');
  return `<defs>
    ${silk(id + 'satin', '#dd8fff', '#682ca0', '#2b154d')}
    ${silk(id + 'veil', '#a76bdf', '#502571', '#201539')}
    ${silk(id + 'thread', '#fff2ab', '#f9a455', '#bb487e')}
    ${silk(id + 'hair', '#583567', '#231934', '#100f25')}
  </defs>
  <path fill="url(#${id}satin)" stroke="${gold}" stroke-width="2" d="M8 129Q35 107 23 72Q15 39 50 22L76 8Q121 16 132 44Q148 78 120 98Q141 110 152 130Q84 169 8 129Z"/>
  <path fill="url(#${id}hair)" d="M28 56Q35 27 76 24Q133 32 113 95L129 111L87 134L27 109Q42 100 28 56Z"/>
  <path fill="#af65df" d="M28 53Q33 23 76 12Q48 28 42 44ZM103 19Q147 35 133 74Q135 48 103 19Z"/>
  <path fill="${dark}" stroke="${gold}" stroke-width="2" d="M37 52Q69 27 102 44L110 73Q98 100 67 111Q31 93 37 52Z"/>
  <path fill="${silkLight}" d="M40 56Q50 61 59 61Q54 71 40 56ZM73 62L97 54Q84 71 73 62Z"/>
  <path fill="#e27edd" d="M48 60L53 61L51 65ZM80 60L86 58L83 64ZM40 49L58 54L52 50ZM72 56L95 46L79 49Z"/>
  <path fill="url(#${id}veil)" stroke="${gold}" stroke-width="2" d="M32 64Q67 88 108 63L104 93L116 111L73 137L34 103Z"/>
  <path fill="#281940" d="M35 71L60 87L74 130L38 100ZM99 72L79 118L87 81Z"/>
  ${fringe}
  <path stroke="#d092f3" stroke-width="1.7" d="M43 85L71 112L95 84M44 97L72 121L99 91"/>
  <path fill="url(#${id}satin)" stroke="${gold}" stroke-width="2" d="M36 81Q40 108 75 125Q109 104 116 77Q121 95 142 100L117 112L150 127L122 140Q80 162 9 130L31 112L15 98Z"/>
  <path fill="${dark}" d="M28 104L77 132L123 101L91 136L75 146L53 134ZM16 129L33 116L51 133Z"/>
  <path stroke="${gold}" stroke-width="2" d="M33 94L75 131L123 91M19 130L35 122L45 133M99 135L117 120L135 126"/>
  <path fill="url(#${id}thread)" d="M63 125L74 117L86 126L75 145Z"/>
  <path fill="#822980" d="M69 127L74 122L80 127L75 136Z"/>
  <path fill="url(#${id}veil)" stroke="${gold}" stroke-width="2.2" d="M14 18Q43 39 68 24Q99 43 143 10Q127 49 100 48Q82 47 66 54Q46 41 32 44Z"/>
  <path stroke="${gold}" stroke-width="2" d="M26 31Q41 41 67 32Q87 43 127 27M35 44L29 84M107 46L111 82M119 42L124 68"/>
  <path fill="url(#${id}thread)" d="M67 5L83 31L66 55L50 31ZM29 78L35 85L29 101L23 85ZM111 71L117 81L111 95L105 81ZM125 60L130 69L126 82L121 69Z"/>
  <path fill="${dark}" d="M67 12L76 31L66 47L57 31Z"/>
  <path fill="#faa6ff" d="M67 18L69 28L74 31L68 34L66 41L64 34L59 31L65 28Z"/>
  <path stroke="${silkLight}" stroke-width="2" d="M12 123Q22 88 51 108Q93 141 136 108"/>
  <g transform="rotate(23 129 99)">
    <path fill="${dark}" stroke="${gold}" stroke-width="2" d="M129 57L138 84L138 111L129 142L120 111L120 84Z"/>
    <path fill="url(#${id}thread)" stroke="${silkLight}" stroke-width="1.6" d="M115 80L143 80L138 87L140 108L145 114L113 114L118 108L120 87Z"/>
    <path stroke="#9f3b78" stroke-width="2" d="M121 87L137 91L119 98L139 104L118 108M121 94L137 98M129 86L138 88"/>
    <path fill="${silkLight}" d="M129 54L131 65L138 67L131 69L129 80L127 69L120 67L127 65Z"/>
  </g>`;
}

function crow(id: string) {
  const brass = '#edbd72';
  const ice = '#93e5ff';
  const night = '#091426';
  const ring = Array.from(
    { length: 12 },
    (_, i) => `<path transform="rotate(${i * 30} 82 74)" fill="${brass}" d="M82 2L86 10L82 18L78 10Z"/>`
  ).join('');
  return `<defs>
    ${silk(id + 'hood', '#506da6', '#192542', '#0c1122')}
    ${silk(id + 'wing', '#9ce3fc', '#3468a2', '#142241')}
    ${silk(id + 'beak', '#fff1a7', '#c98140', '#623833')}
    <radialGradient id="${id}gaze">
      <stop stop-color="#ffb837" stop-opacity=".95"/><stop offset="1" stop-color="#ff8000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="82" cy="74" r="64" stroke="${brass}" stroke-width="2.6"/>
  <circle cx="82" cy="74" r="59" stroke="${brass}" stroke-width="1.2" stroke-dasharray="21 10"/>
  ${ring}
  <path fill="url(#${id}hood)" stroke="${brass}" stroke-width="2" d="M12 129L31 101L38 54Q47 17 88 15Q120 14 130 51L144 95L132 92L149 130Q78 169 12 129Z"/>
  <path fill="url(#${id}wing)" d="M36 61Q51 18 89 19L61 31L88 24L61 42ZM104 25Q126 33 128 66L115 46L122 70Z"/>
  <path fill="${night}" stroke="#608bc2" stroke-width="2" d="M31 62L70 44L110 49Q131 74 102 104L70 125L44 92Z"/>
  <path fill="url(#${id}wing)" stroke="${ice}" stroke-width="1.6" d="M32 76L17 48L37 60L42 52L57 73L41 82Z"/>
  <path fill="#ffdd67" d="M30 66L43 70L44 75L38 76Z"/>
  <path fill="${night}" d="M55 62Q84 35 138 24L123 45L137 43L109 69L109 83L72 103Z"/>
  <path fill="url(#${id}wing)" stroke="${ice}" stroke-width="1.8" d="M55 68L75 45L82 50L140 22L119 46L136 43L110 57L117 58L66 72Z"/>
  <path fill="${night}" d="M65 66L111 44L104 52L122 48ZM90 50L130 31L106 46Z"/>
  <ellipse cx="79" cy="73" rx="21" ry="15" fill="url(#${id}gaze)"/>
  <path fill="#ffe057" stroke="#fff7ac" stroke-width="1.8" d="M66 74L99 64Q83 87 66 74Z"/>
  <path fill="${night}" d="M79 70L84 68L81 77L78 76Z"/>
  <path fill="url(#${id}beak)" stroke="${brass}" stroke-width="2.3" d="M55 62L73 84L53 99L13 108Q15 92 34 79Z"/>
  <path fill="#754032" d="M19 102L66 80L71 84L52 97L26 100L45 94Z"/>
  <path fill="#fff2ac" d="M18 97L53 66L56 71ZM50 53L57 44L64 52L55 64Z"/>
  <path fill="#462630" d="M44 81L55 75L55 80Z"/>
  <path fill="url(#${id}wing)" d="M75 85L110 70L99 83L106 81L84 100L87 91L65 105Z"/>
  <path stroke="${brass}" stroke-width="2" d="M108 67Q127 69 118 91L113 96L106 87"/>
  <circle fill="${brass}" cx="108" cy="67" r="4"/>
  <path fill="${night}" stroke="${ice}" stroke-width="2" d="M7 129L26 112L20 106L61 100L76 118L112 96L151 73L139 103L155 99L139 119L151 129Q79 172 7 129Z"/>
  <path fill="url(#${id}wing)" d="M13 128L47 115L33 108L60 103L68 126L52 118L61 142L38 124L30 135ZM89 120L145 82L127 107L113 112L122 101ZM92 127L148 104L120 130L124 121L89 143L108 123Z"/>
  <path fill="${ice}" d="M30 126L44 120L49 128L42 124ZM114 110L137 90L127 103ZM124 119L141 109L129 119Z"/>
  <path stroke="${brass}" stroke-width="2.4" d="M51 104L74 131L124 97M36 135L59 129L73 144M93 140L125 130L132 135"/>
  <path fill="url(#${id}beak)" stroke="${brass}" stroke-width="2" d="M63 127L76 114L90 126L76 147Z"/>
  <path fill="${night}" d="M68 127L76 119L85 126L76 140Z"/>
  <path fill="${ice}" d="M72 127L76 123L80 126L76 134Z"/>`;
}

// The night market's regent wears sunrise and moonset on a single porcelain mask.
function regent(id: string) {
  const sun = '#ffe193';
  const moon = '#c7ccff';
  const shadow = '#160f29';
  const ruby = '#e93839';
  const rays = Array.from(
    { length: 8 },
    (_, i) => `<path transform="rotate(${i * 18 - 153} 80 79)" fill="${sun}" d="M75 21L80 3L85 21Z"/>`
  ).join('');
  return `<defs>
    ${silk(id + 'aurora', '#ffe383', '#ea632e', '#6c174e')}
    ${silk(id + 'mantle', '#93418c', '#341944', '#150c21')}
    ${silk(id + 'crown', '#fff7a4', '#f99439', '#a0202f')}
    ${silk(id + 'mask', '#fffee7', '#ffe8b6', '#f58b60')}
  </defs>
  ${rays}
  <path fill="url(#${id}aurora)" stroke="${sun}" stroke-width="2" d="M80 17A62 62 0 0 0 80 141Z"/>
  <path fill="#291e54" stroke="${moon}" stroke-width="2" d="M80 17A62 62 0 0 1 80 141Z"/>
  <path fill="${moon}" d="M103 12A69 69 0 0 1 114 140Q166 65 103 12Z"/>
  <path fill="#fff6cf" d="M135 13L138 25L149 28L138 31L135 42L132 31L122 28L132 25ZM152 42L154 47L159 49L154 51L152 57L150 51L145 49L150 47Z"/>
  <path fill="${shadow}" stroke="#a376c4" stroke-width="2" d="M14 126Q34 112 30 81Q26 26 77 24Q124 22 126 66Q125 108 151 120L129 131L31 135Z"/>
  <path fill="#653668" d="M39 49Q42 85 20 110Q37 103 39 91L37 112L51 89ZM111 46Q127 63 121 96L135 116Q109 111 111 46Z"/>
  <path fill="url(#${id}mantle)" stroke="${sun}" stroke-width="2.2" d="M5 126L26 108L14 88L47 102L76 95L108 101L146 87L134 110L155 126Q80 175 5 126Z"/>
  <path fill="${shadow}" stroke="#cf654b" stroke-width="2" d="M21 96L46 110L34 85L78 122L122 83L113 112L140 95L120 124L85 149L61 145Z"/>
  <path fill="url(#${id}crown)" d="M13 125L26 115L44 125L37 135L30 127L20 130ZM102 141L136 115L149 126L128 125L133 130Z"/>
  <path stroke="${sun}" stroke-width="2" d="M30 107L72 140L111 104M58 142L44 127L54 126L59 132M105 128L126 109"/>
  <path fill="${ruby}" stroke="${sun}" stroke-width="2" d="M64 129L77 116L91 128L78 147Z"/>
  <path fill="${sun}" d="M77 120L80 127L86 129L80 131L78 141L75 132L69 129L75 126Z"/>
  <path fill="url(#${id}mask)" stroke="${sun}" stroke-width="2.3" d="M39 47L76 35L113 50L109 80L96 100L73 114L51 98L41 79Z"/>
  <path fill="#211432" stroke="${moon}" stroke-width="1.6" d="M77 37L113 50L109 80L96 100L73 114Q89 95 74 79Q64 66 77 37Z"/>
  <path fill="#54335f" d="M109 56L108 74L91 98L91 85L102 74L95 78Z"/>
  <path fill="${shadow}" d="M41 61L66 72Q56 78 49 72Z"/>
  <path fill="${sun}" d="M80 73L108 59L99 73Q89 79 80 73ZM54 68L60 70L58 74L55 72Z"/>
  <path fill="${ruby}" d="M89 69L95 66L93 74L90 73ZM43 76L59 82L56 89ZM68 96Q75 99 82 95L74 102Z"/>
  <circle cx="57" cy="57" r="5" fill="${ruby}"/>
  <path fill="${moon}" d="M90 49A9 9 0 1 0 99 59Q86 62 90 49ZM85 81L92 80L88 90Z"/>
  <path fill="url(#${id}crown)" stroke="${sun}" stroke-width="2" d="M40 53L14 24L47 34L37 6L65 25L76 2L88 24L116 5L107 35L143 21L111 54L78 44Z"/>
  <path fill="#8a1431" d="M27 32L49 40L48 48ZM46 16L64 30L56 42ZM96 41L91 29L108 16ZM105 46L108 40L131 29L111 50Z"/>
  <path fill="${shadow}" stroke="${sun}" stroke-width="2" d="M55 34L76 10L98 34L75 57Z"/>
  <path fill="${ruby}" d="M63 34L76 16L90 34L75 50Z"/>
  <path fill="#fff8ad" d="M76 19L79 31L87 34L79 37L75 47L73 37L66 34L73 31Z"/>
  <path stroke="${sun}" stroke-width="2" d="M33 45L31 77M117 47L122 77M112 55L114 88"/>
  <g fill="${sun}"><circle cx="31" cy="71" r="4"/><circle cx="122" cy="71" r="4"/><circle cx="114" cy="82" r="3"/></g>
  <path fill="${ruby}" d="M31 76L36 83L28 100L26 83ZM122 76L128 84L127 99L118 84Z"/>`;
}

export function portrait(who: Role): string {
  // Cards in motion can share a page with the same portrait at the table.
  const id = 'market-' + who + '-' + ++instance + '-';
  const art =
    who === 'dealer'
      ? dealer(id)
      : who === 'judge'
        ? judge(id)
        : who === 'pearl'
          ? pearl(id)
          : who === 'weaver'
            ? weaver(id)
            : who === 'crow'
              ? crow(id)
              : who === 'regent'
                ? regent(id)
                : lanternBearer(id, who === 'echo');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false">${art}</svg>`;
}
