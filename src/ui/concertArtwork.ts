/** Vignettes for the second act. The traveler silhouette is shared with the opening acts. */
interface Artwork {
  theme: string;
  accent: string;
  draw: (traveler: string) => string;
}

const white = '#fffbec';
const blue = '#88eaff';
const violet = '#e5adff';
const floor = `<path d="M0 105H210V118H0Z" fill="#10172f"/>
  <path d="M0 105H210" stroke="currentColor" stroke-width="2"/>`;

function cast(traveler: string, x: number, y: number, color: string, left = false): string {
  return `<g transform="translate(${x} ${y}) scale(${left ? -1 : 1} 1)" fill="${color}">${traveler}</g>`;
}

function urchin(x: number, y: number): string {
  return `<g transform="translate(${x} ${y})">
    <path d="M-11 1 -16 -8 -7 -6 -7 -16 -1 -10 5 -18 6 -8 16 -11 10 -3 17 2 -15 2Z"
          fill="#351e40" stroke="#ff9a84" stroke-width="1.5"/>
    <path d="M-4 -3H-1 M2 -3H5" stroke="#ffbd97" stroke-width="2"/>
  </g>`;
}

export const concertArtwork: Record<number, Artwork> = {
  16: {
    theme: '踏浪折返',
    accent: '#64e5dc',
    draw: traveler => `
      <circle cx="139" cy="31" r="29" fill="currentColor" opacity=".13"/>
      <circle cx="139" cy="31" r="20" fill="#fff4ce"/>
      <path d="M20 22q8 -1 12 5q4 -9 11 -9M49 11q6 0 9 4q2 -5 8 -5" stroke="currentColor" stroke-width="1.5"/>
      <path fill="#133450" fill-rule="evenodd" d="M112 84V46L138 29 145 14 182 5 210 35V86Z M138 84V61C138 24 190 22 190 59V84Z"/>
      <path d="M0 78Q31 60 51 72T98 69T154 72T210 66V108H0Z" fill="#19657b"/>
      <path d="M0 80C33 60 61 84 91 71S144 91 170 76Q193 67 210 72" stroke="#9affed" stroke-width="2.5"/>
      <path d="M0 87Q30 78 75 88T154 89L210 81V108H0Z" fill="#17364f"/>
      ${urchin(55, 75)}${urchin(158, 77)}
      <path d="M77 52H124L116 60H85Z" fill="#1e8493" stroke="#a9fff3" stroke-width="2"/>
      <path d="M84 44Q123 6 156 40M145 39L157 41 155 31" stroke="#fffbd9" stroke-width="2" stroke-dasharray="4 3"/>
      ${floor}
      ${cast(traveler, 101, 51, white)}
      ${cast(traveler, 101, 104, blue, true)}
      <path d="M70 94H41L47 89M41 94L47 99" stroke="${blue}" stroke-width="2"/>
    `,
  },
  17: {
    theme: '镜片换色',
    accent: '#ffb586',
    draw: traveler => `
      <circle cx="173" cy="36" r="33" fill="currentColor" opacity=".18"/>
      <circle cx="173" cy="36" r="23" fill="currentColor"/>
      <path d="M0 51L32 39 83 72 111 44 163 74 210 46V104H0Z" fill="#80425b"/>
      <path d="M0 64Q33 49 81 69T155 70Q179 55 210 58V106H0Z" fill="#4e3052"/>
      <path d="M0 82Q55 70 98 79T210 70V105H0Z" fill="#24213f"/>
      <path d="M0 62H39V69H0ZM60 47H85V54H60ZM112 62H143V69H112ZM166 47H210V54H166Z" fill="#24213f"/>
      <path d="M0 62H39M60 47H85M112 62H143M166 47H210" stroke="currentColor" stroke-width="3"/>
      ${[52, 96, 157].map((x, i) => `
        <g transform="translate(${x} 11)" stroke="${i === 1 ? '#ffa5d2' : blue}">
          <path d="M0 0V55" stroke-width="13" opacity=".24"/>
          <path d="M0 0V55" stroke-width="3"/>
          <path d="M0 -8 6 0 0 8 -6 0Z" fill="#282345" stroke-width="2"/>
        </g>`).join('')}
      <path d="M128 32Q106 0 75 19" stroke="#ffefb8" stroke-width="2" stroke-dasharray="4 3"/>
      <path d="M78 11L73 20 83 21" stroke="#ffefb8" stroke-width="2.5"/>
      <path d="M72 25 80 31 74 40 66 36Z" fill="#acbfea" stroke="#edf2ff" stroke-width="2"/>
      <path d="M130 37 137 48 128 55 121 45Z" fill="#ffd263" stroke="#fffac9" stroke-width="2.5" class="mini-ray"/>
      ${cast(traveler, 110, 46, white, true)}
      ${floor}
      <path d="M32 104H72" stroke="${blue}" stroke-width="5"/>
      <path d="M94 104H134" stroke="#ffa5d2" stroke-width="5"/>
      <path d="M24 97Q52 52 80 97Q114 51 144 97" stroke="${blue}" stroke-width="1.5" stroke-dasharray="3 3"/>
      ${cast(traveler, 52, 86, blue)}
    `,
  },
  18: {
    theme: '双影牵弦',
    accent: '#a3edac',
    draw: traveler => `
      <circle cx="106" cy="39" r="37" fill="currentColor" opacity=".1"/>
      <path d="M0 0H80Q80 14 59 12Q50 35 30 26Q25 49 0 44ZM210 0V36Q194 39 181 30Q159 41 153 17Q131 16 130 0Z" fill="#1b534e"/>
      <path d="M28 9Q29 65 12 102M183 8Q174 61 204 104M60 3V24M154 0V29" stroke="#3d846d" stroke-width="4"/>
      <path d="M0 48Q16 37 20 55Q32 46 46 58Q60 69 90 58Q124 46 145 68Q157 56 169 63Q193 48 210 57V106H0Z" fill="#143440"/>
      <path d="M38 47Q107 88 173 47M38 47Q107 52 173 47" stroke="#7bffb0" stroke-width="1.7" opacity=".5"/>
      <path d="M38 47Q107 75 173 47" stroke="#fbffc8" stroke-width="3" class="mini-ray"/>
      <path d="M38 47V81 M173 47V81" stroke="currentColor" stroke-dasharray="3 3" stroke-width="2"/>
      <path d="M38 37 46 47 38 57 30 47Z" fill="${blue}" stroke="white"/>
      <path d="M173 37 181 47 173 57 165 47Z" fill="${violet}" stroke="white"/>
      <path d="M64 45Q100 0 139 39" stroke="#fffbd9" stroke-width="2" stroke-dasharray="4 4"/>
      ${cast(traveler, 103, 59, white)}
      ${floor}
      ${cast(traveler, 38, 104, blue)}
      ${cast(traveler, 173, 104, violet, true)}
    `,
  },
  19: {
    theme: '倒放行舟',
    accent: '#9fcbff',
    draw: traveler => `
      <path d="M6 0Q35 62 64 18T151 18Q178 35 210 4V0Z" fill="#58f8cb" opacity=".38"/>
      <path d="M14 14Q39 47 64 18T151 18Q178 35 210 4" stroke="#8affd9" stroke-width="1.8"/>
      <path d="M0 68L51 20 80 62 119 32 154 53 186 29 210 57V107H0Z" fill="#364f80"/>
      <path d="M33 38L51 20 66 42 51 34 45 40 45 33Z M109 40L119 32 134 41 119 38Z" fill="#9ebee1"/>
      <path d="M0 70Q61 63 111 71T210 69V105H0Z" fill="#152342"/>
      <path d="M16 76H82M102 80H162M129 65H201" stroke="#77ddff" stroke-width="2" opacity=".58"/>
      <path d="M0 71L10 45 16 60 32 31 34 68ZM155 69L169 45 174 55 183 29 195 54 210 36V73Z" fill="#6bbaff" stroke="#d0f8ff" stroke-width="2"/>
      <path d="M77 49L97 55H136L124 66H96Z" fill="#277c9b" stroke="#b5f8ff" stroke-width="2.5"/>
      <path d="M130 41H150M138 48H160" stroke="#9bc4ff" stroke-width="2"/>
      ${cast(traveler, 103, 52, white, true)}
      ${floor}
      <path d="M87 85 74 93 87 101Z M73 85 60 93 73 101Z" fill="${blue}"/>
      ${cast(traveler, 108, 104, blue, true)}
    `,
  },
  20: {
    theme: '双影终曲',
    accent: '#ffda8e',
    draw: traveler => `
      <g transform="translate(105 48)" stroke="currentColor">
        <circle r="45" fill="#322e63"/>
        <circle r="41" stroke-width="3" stroke-dasharray=".8 3.5"/>
        <circle r="34" stroke-width="5" stroke-dasharray="1.8 16"/>
        <circle r="29" opacity=".45"/>
        <path d="M-12 -16L0 0 17 -22" stroke-width="2.5"/>
        <circle r="3" fill="currentColor"/>
        <ellipse rx="94" ry="20" transform="rotate(-17)" opacity=".53"/>
      </g>
      <path d="M35 87Q65 14 105 70Q150 16 175 87" stroke="#bd9aee" stroke-width="2" stroke-dasharray="3 4"/>
      <g fill="#ffe69d" stroke="#ffe69d" stroke-width="2.5" class="mini-ray">
        <path d="M35 46V24L53 20V42M153 35V14Q170 21 165 26" fill="none"/>
        <ellipse cx="31" cy="46" rx="4.5" ry="3"/>
        <ellipse cx="49" cy="42" rx="4.5" ry="3"/>
        <ellipse cx="149" cy="35" rx="4.5" ry="3"/>
      </g>
      <path d="M80 76H130L121 82H89Z" fill="#ac6b59" stroke="currentColor" stroke-width="2"/>
      ${cast(traveler, 105, 75, white)}
      ${floor}
      ${cast(traveler, 35, 104, blue)}
      ${cast(traveler, 175, 104, violet, true)}
    `,
  },
};
