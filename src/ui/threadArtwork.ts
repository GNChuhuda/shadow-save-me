// Koi meet across a chord of the route the leading fish has just swum.
function koi(shadow: boolean) {
  const trim = shadow ? '#eedcff' : '#fff9ce';
  const accent = shadow ? '#7645cb' : '#f17b36';
  const scale = shadow ? '#ae8dff' : '#ffc253';
  const fin = shadow ? 'thread-lilac' : 'thread-gold';
  return `<g transform="${shadow ? 'translate(78 151) rotate(183)' : 'translate(258 58) rotate(3)'} scale(.94)">
    <g fill="url(#${fin})" stroke="${trim}" stroke-width="1.6">
      <path d="M-31 6C-49-7-61-32-106-27C-82-15-89 12-49 10C-80 13-68 44-92 54C-46 54-54 29-31 15Z"/>
      <path d="M12-12C-5-30-34-24-47-38C-46-14-17-6-9-3M13 12C12 42-28 23-54 51C-53 29-20 22-16 9"/>
    </g>
    <path d="M-43 10C-69 4-79 0-92-17M-45 12Q-67 16-73 41M4 14Q-5 27-32 33M-15-13Q-30-18-34-22" stroke="${trim}" stroke-width="2" opacity=".75"/>
    <path d="M-48 11C-25 2-31-18 4-21C27-22 51-12 53 0C51 14 21 23 6 21C-16 20-17 8-48 15Z"
      fill="url(#${fin})" stroke="${trim}" stroke-width="2"/>
    <path d="M-23 8Q-5-21 19-9Q7 5 16 12L-1 14Q-13 5-23 8M25-15Q39-16 42-3Q37-5 33 2Q22-2 25-15" fill="${accent}"/>
    <path d="M-11 5Q-5-8 12-7Q-2-3 2 2T-11 5M39 11Q26 22 17 16L26 8Z" fill="${scale}"/>
    <path d="M-17-4Q-7-17 9-17M-18 14Q1 8-1 10T15 13" stroke="${trim}" stroke-width="2"/>
    <path d="M45-6Q57-11 63-7M45 5Q61 13 66 6" stroke="${trim}" stroke-width="1.5"/>
    <circle cx="39" cy="-10" r="4.3" fill="#1c2346" stroke="${trim}" stroke-width="1.6"/>
    <circle cx="40" cy="-11" r="1.4" fill="white"/>
  </g>`;
}

export const threadArtwork = `<svg class="mini-thread" viewBox="0 0 336 210" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <defs>
    <linearGradient id="thread-gold" x2="0" y2="1">
      <stop stop-color="#ffd478"/><stop offset=".54" stop-color="#fffde4"/><stop offset="1" stop-color="#f6ac4c"/>
    </linearGradient>
    <linearGradient id="thread-lilac" x2="0" y2="1">
      <stop stop-color="#795bdd"/><stop offset=".58" stop-color="#ead8ff"/><stop offset="1" stop-color="#b28afa"/>
    </linearGradient>
    <linearGradient id="thread-line">
      <stop stop-color="#c999ff"/><stop offset=".5" stop-color="#fff1c6"/><stop offset="1" stop-color="#ffba55"/>
    </linearGradient>
    <radialGradient id="thread-glow"><stop stop-color="#fff5a0"/><stop offset=".26" stop-color="#ffcd5a" stop-opacity=".56"/><stop offset="1" stop-color="#ffac49" stop-opacity="0"/></radialGradient>
    <g id="thread-fly">
      <circle r="22" fill="url(#thread-glow)"/>
      <path d="M0 -10L3 -3L10 0L3 3L0 10L-3 3L-10 0L-3-3Z" fill="#fff7af" stroke="#ffd570"/>
    </g>
  </defs>
  <g stroke="#78e2df" opacity=".35" stroke-width="1.4">
    <ellipse cx="182" cy="106" rx="150" ry="60" transform="rotate(-22 182 106)"/>
    <path d="M31 67q24-44 97-49M54 65q20-30 55-34M206 195q72-6 102-60M231 172q31-9 51-31"/>
    <circle cx="296" cy="123" r="5"/><circle cx="310" cy="110" r="2"/>
    <circle cx="66" cy="47" r="4"/><circle cx="86" cy="40" r="2"/>
  </g>
  <path class="koi-wake" d="M78 151C-36 125 105-3 258 58" stroke="#bcdaff" stroke-width="2.5" stroke-dasharray="3 10" opacity=".72"/>
  ${koi(true)}${koi(false)}
  <path d="M90 145L246 64" stroke="url(#thread-line)" stroke-width="15" opacity=".42"/>
  <path d="M90 145L246 64" stroke="url(#thread-line)" stroke-width="6"/>
  <path d="M90 145L246 64" stroke="#fffde3" stroke-width="2"/>
  <g class="koi-glints">
    <use href="#thread-fly" transform="translate(168 105) scale(1.45)"/>
    <use href="#thread-fly" transform="translate(106 49) scale(.76)"/>
    <use href="#thread-fly" transform="translate(275 137) scale(.91)"/>
  </g>
  <g fill="#ffe6a4">
    <circle cx="115" cy="90" r="3"/><circle cx="170" cy="65" r="2"/>
    <circle cx="220" cy="151" r="2"/><circle cx="230" cy="121" r="3"/>
    <circle cx="43" cy="93" r="2"/><circle cx="291" cy="42" r="3"/>
  </g>
</svg>`;
