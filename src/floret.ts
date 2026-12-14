// A painted vine and an eight-petal rosette. Shared paths keep the facing
// shoots and the smaller terminal ornament in the same hand.
const vine = `
  <path d="M32 0 C52 -8 56 -38 82 -24 C106 -9 71 12 69 -7 Q69 -15 80 -12 M34 0 C63 5 82 38 109 18 C126 3 101 -11 94 3 Q91 13 103 12 M107 19 Q150 0 174 0" stroke="#793619" stroke-width="3" fill="none"/>
  <path fill="#42694e" d="M40 -5 Q47 -34 70 -35 Q64 -20 40 -5 M49 7 Q67 6 76 27 Q56 27 49 7 M107 -2 Q129 -29 157 -18 Q142 -4 107 -2 M126 11 Q147 4 158 18 Q140 21 126 11"/>
  <path fill="#b04224" d="M92 -11 Q99 -36 120 -28 Q110 -11 92 -11 M160 0 Q170 -10 184 0 Q170 10 160 0"/>
  <circle cx="78" cy="-9" r="5" fill="#d5a541"/><circle cx="102" cy="8" r="5" fill="#d5a541"/>
  <path d="M45 -10L61 -26 M116 -6L144 -15 M56 13L70 23" stroke="#deb454"/>
  <path d="M44 -26 L63 -38 M81 31 L102 29 M128 -25 L154 -24 M159 13 L178 7" stroke="#9b3619" stroke-width="4" stroke-linecap="round" stroke-dasharray=".1 7"/>
`;
const flower = `<g fill="#d1a345">
  <circle r="32" fill="#882f17"/><circle r="28"/>
  ${Array.from({length:8},(_,i)=>`<path transform="rotate(${45*i})" d="M0 -4 Q-16 -17 0 -27 Q16 -17 0 -4Z" fill="${i%2?'#a53c1c':'#31594d'}"/>`).join('')}
  <circle r="8"/><circle r="4" fill="#812408"/></g>`;

export const headpiece = `<svg class="floret" aria-hidden="true" viewBox="-190 -43 380 86" stroke="#51230f" stroke-width="1.5">${vine}<g transform="scale(-1 1)">${vine}</g>${flower}</svg>`;
export const finis = `<svg class="finis" aria-hidden="true" viewBox="-36 -36 72 72" stroke="#51230f" stroke-width="1.5">${flower}</svg>`;
export const rule = `<svg class="divider" aria-hidden="true" viewBox="-100 -12 200 24" fill="#91361c"><path d="M-100 0L-17 -2L-10 0L-17 2Z M100 0L17 -2L10 0L17 2Z M0 -9L9 0L0 9L-9 0Z"/><circle r="3" fill="#e1ad47"/></svg>`;
