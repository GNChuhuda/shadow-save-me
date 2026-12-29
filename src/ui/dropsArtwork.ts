// A mirrored pair is about to join the three resting tiers in the jar.
function dumpling(x: number, y: number, size: number, tilt: number, paint: string, expression = 'smile') {
  const eyes = expression === 'laugh'
    ? '<path d="M-10 0q3-6 6 0M4 0q3-6 6 0" fill="none" stroke="#31254b" stroke-width="2.4"/>'
    : '<ellipse cx="-7" cy="-1" rx="1.9" ry="3.1"/><ellipse cx="7" cy="-1" rx="1.9" ry="3.1"/>';
  return `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${size / 22})">
    <circle r="22" fill="url(#drops-${paint})" stroke="${paint === 'lilac' ? '#dfc1ff' : '#ffe2a1'}" stroke-width="1.6"/>
    <path d="M-15-8Q-13-13-8-15" stroke="white" opacity=".8" stroke-width="4"/>
    <g fill="#31254b">${eyes}
      ${expression === 'oh'
        ? '<ellipse cy="4" rx="2" ry="2.6"/>'
        : '<path d="M-3 3Q0 9 3 3" fill="none" stroke="#31254b" stroke-width="1.8"/>'}
    </g>
    <g opacity=".73" fill="#ff868f"><ellipse cx="-12" cy="4" rx="3.6" ry="2"/><ellipse cx="12" cy="4" rx="3.6" ry="2"/></g>
  </g>`;
}

export const dropsArtwork = `<svg class="mini-drops" viewBox="0 0 336 190" fill="none" aria-hidden="true" stroke-linecap="round">
  <defs>
    ${[
      ['cream', '#fffdf2', '#ffc16b'], ['orange', '#ffe18d', '#ee7756'],
      ['mint', '#daffe6', '#3bc5b6'], ['lilac', '#f7edff', '#a775fc'],
    ].map(([name, light, shade]) => `<radialGradient id="drops-${name}" cx=".36" cy=".25" r=".78">
      <stop stop-color="${light}"/><stop offset=".55" stop-color="${light}"/><stop offset="1" stop-color="${shade}"/>
    </radialGradient>`).join('')}
    <linearGradient id="drops-glass" x2="0" y2="1">
      <stop stop-color="#ada1ff" stop-opacity=".04"/><stop offset="1" stop-color="#7fb5ff" stop-opacity=".3"/>
    </linearGradient>
    <path id="drops-star" d="M0-10 2-2 9 0 2 2 0 10-2 2-9 0-2-2Z" fill="currentColor"/>
  </defs>
  <ellipse cx="168" cy="114" rx="161" ry="44" transform="rotate(-13 168 114)" stroke="#cec3ff" opacity=".32"/>
  <path d="M52 68v73Q52 178 93 178H243Q284 178 284 141V68" fill="url(#drops-glass)" stroke="#c7dbff" stroke-width="3"/>
  <path d="M49 67h237" stroke="#b7c2ff" stroke-dasharray="3 7" stroke-opacity=".52" stroke-width="2"/>
  <path d="M168 4V159" stroke="#ebe1ff" stroke-width="1.5" stroke-dasharray="5 6" opacity=".5"/>
  <path d="M86 8V72M97 19V85M108 5V66" stroke="#ffcc80" stroke-width="3" opacity=".54"/>
  <path d="M250 8V72M239 19V85M228 5V66" stroke="#c799ff" stroke-width="3" opacity=".55"/>
  <g class="drop-gold">${dumpling(97, 43, 24, -16, 'cream')}</g>
  <g class="drop-purple">${dumpling(239, 43, 24, 16, 'lilac', 'oh')}</g>
  ${dumpling(86, 142, 29, -12, 'mint')}
  ${dumpling(141, 127, 41, 8, 'orange', 'laugh')}
  ${dumpling(197, 149, 23, -7, 'cream', 'oh')}
  ${dumpling(246, 140, 32, 12, 'lilac')}
  ${dumpling(206, 100, 24, 10, 'mint')}
  <path d="M61 82v23m216 36q-2 27-27 28" stroke="#fff" stroke-width="4" opacity=".58"/>
  <g color="#ffe2a1"><use href="#drops-star" x="39" y="39"/><use href="#drops-star" x="299" y="134"/>
    <use href="#drops-star" x="170" y="65"/></g>
  <g color="#dbcbff"><use href="#drops-star" x="25" y="126"/><use href="#drops-star" x="291" y="27"/></g>
</svg>`;
