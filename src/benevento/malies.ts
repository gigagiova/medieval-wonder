// Original study of the Apollo / man-faced bull type. A worn, off-centre
// flan, a single design picked out twice in shadow and in light. Rendered
// only when the player handles the bronze. No WebGL texture or scene draw.
const bull = `
<path d="M39 84Q31 75 36 67Q40 57 34 52Q44 58 41 69Q39 79 45 78M42 80Q39 91 32 103L40 119L50 118L44 113L43 104L55 94M98 92L105 103L123 110L127 107L117 102L111 96L109 85"/>
<path d="M41 78Q41 61 53 61C67 61 71 67 85 62Q94 55 112 61L123 79Q117 93 103 96L98 113L103 119H91L92 91Q77 96 66 90L53 108L57 118H46L47 105Q55 90 49 83L43 96Q38 90 41 78Z"/>
<path d="M51 66Q64 65 62 76Q61 84 55 85M62 77Q71 91 87 86M96 67Q88 77 93 89M98 69L102 84L110 90M76 69L74 79M83 68L81 81M68 70L67 76" fill="none"/>
<path d="M110 61Q100 58 99 48L110 54Q121 47 128 57L138 50Q138 59 130 63L134 73L130 81L128 92L119 88L113 83L109 75L102 67Z"/>
<path d="M111 64L119 62L125 72L121 74M129 61L126 63M120 78L129 77M112 72L117 73L120 84M123 82L125 87M114 67L118 68M129 66L131 65" fill="none"/>
<path d="M63 46L66 41Q66 32 77 30Q89 29 91 43L83 41L81 51L74 47L72 42L70 47Z"/>
<path d="M61 38Q71 17 90 29L93 34Q75 22 61 38Z"/>
<path d="M43 123Q83 125 113 122" fill="none"/>
<text x="82" y="137" text-anchor="middle" letter-spacing="2" stroke-width=".7" font-family="serif" font-size="13">MAΛLIES</text>`;
const apollo = `
<path d="M50 118Q71 109 62 86L53 74Q39 49 64 35Q95 18 109 49L115 66L112 72L123 85L114 87L116 92L112 95L114 99L110 102Q115 112 105 111L94 109Q86 114 92 123L100 130Q68 129 50 118Z"/>
<path d="M93 68Q102 62 111 68M98 72L109 71L104 76ZM112 83L116 84M107 94L114 93M102 104Q90 103 82 94M66 91L76 115M59 116L86 124M83 80Q74 64 70 75Q67 87 79 87M75 77L78 82" fill="none"/>
<path d="M64 96Q50 107 42 97Q56 89 42 82Q29 76 40 63Q32 54 45 49Q39 39 57 36Q59 20 78 28Q92 20 103 34Q119 35 113 54Q106 43 91 52L80 66L68 66Q60 75 66 82L60 86Z"/>
<path fill="none" d="M43 70Q60 55 59 44M46 80Q62 71 68 53M49 90Q56 86 57 79M66 36Q81 26 93 36M73 44Q94 37 104 45M45 61Q48 42 55 49M68 65L81 48"/>
<path d="M45 106Q50 65 96 31M54 83Q33 76 37 61Q49 66 54 83ZM61 69Q46 57 53 42Q65 50 61 69ZM72 55Q62 37 76 29Q79 38 72 55ZM59 78Q74 60 89 64Q79 76 59 78ZM75 51Q90 37 103 46Q94 53 75 51Z"/>
<path d="M50 91Q24 106 32 119M51 92L40 123" fill="none"/>`;

export function bronze(obverse = false) {
  return `<svg role="img" aria-label="${obverse ? 'Laureate Apollo' : 'Man-faced bull and helmet'}" viewBox="0 0 164 164" width="152" height="152">
 <defs>
 <radialGradient id="patina" cx=".35" cy=".3" r=".74"><stop stop-color="#ba955d"/><stop offset=".53" stop-color="#81805b"/><stop offset=".84" stop-color="#426457"/><stop offset="1" stop-color="#352d1e"/></radialGradient>
 <g id="coinDie">${obverse ? apollo : bull}</g>
 </defs>
 <path stroke="#43321f" stroke-width="2" fill="url(#patina)" d="M17 49Q25 27 43 20L49 16Q76 3 102 12L117 19Q144 29 150 62L153 78L149 82L151 88Q146 130 114 143L96 151Q70 159 42 143Q15 129 9 96Q5 69 17 49Z"/>
 <circle cx="80" cy="81" r="65" fill="none" stroke="#ceac6d" stroke-width="2.6" stroke-dasharray=".6 4.6" stroke-linecap="round" opacity=".73"/>
 <g stroke-linejoin="round" stroke-linecap="round">
 <use href="#coinDie" x="1.2" y="2" fill="#322a1d" stroke="#362c20" stroke-width="2.4"/>
 <use href="#coinDie" fill="#b89b5f" stroke="#53442c" stroke-width="1.55"/>
 <path d="M21 62Q27 33 59 21M105 142L120 135M16 91L23 112" fill="none" stroke="#ebce88" stroke-width="1.4" opacity=".6"/>
 </g></svg>`;
}
