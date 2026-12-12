import { CanvasTexture, Texture } from 'three';

// A small height mask for four faces, redrawn as motifs after the columns
// on the Benevento pair (Müller, plate II). These are artistic abbreviations,
// never used as a transcription. The two obelisks share the same dedication.
export function obeliskSigns() {
  if(typeof document==='undefined') return new Texture();
  const a=document.createElement('canvas');
  a.width=256; a.height=512;
  const c=a.getContext('2d')!;
  c.fillStyle='#000';c.fillRect(0,0,256,512);
  c.strokeStyle='#f00';c.lineWidth=2.25;c.lineJoin='round';c.lineCap='round';
  // Each group fits 42 by 25. Reeds, throne, sky, waveline, duck,
  // sun, falcon, bread, eye, ankh and seated goddess.
  const signs:Record<string,string>={
    r:'M8 21V4Q21 17 8 16 M16 21V4Q29 17 16 16 M28 21V4L36 10L28 14',
    i:'M5 20H23V14H13V4H5Z M26 12H39Q32 2 26 12 M28 16V21 M35 16V21',
    s:'M3 10V6H39V10 M5 19L10 15L15 19L20 15L25 19L30 15L35 19',
    d:'M3 9Q13 -2 15 11L36 9Q31 19 19 17Q10 16 11 8H5 M18 18L15 21H24',
    o:'M20 4A8 8 0 1 0 20.1 4 M20 12H21 M5 16V21 M35 16V21',
    f:'M7 7Q13 0 19 6L36 19L24 15Q10 17 12 7H7 M15 10L25 13 M16 16L14 20 M21 16L19 20 M6 21H35',
    h:'M4 11Q20 -2 37 11Z M5 17H38 M13 19V22 M21 19V22 M29 19V22',
    e:'M3 10Q9 0 25 7L38 9 M6 13Q15 6 31 13Q15 20 6 13 M16 10V16 M13 16V21 M22 16Q30 24 35 19',
    l:'M9 21L9 11C0 1 18 1 9 11 M4 13H14 M23 21V4L19 6 M28 7H38 M28 12H38 M28 17H38',
    g:'M14 4L12 9L17 10L15 14L8 12L5 8 M15 14L21 12L25 17L26 8L20 4Z M18 12L19 19H32L35 22H8'
  };
  const sides=['frdsiloehlgrodihl','igodsefrrslehgodl','frohdiesflodrlhsg','igeoslrfdhlgoshdl'];
  sides.forEach((line,i)=>{
    c.save();c.translate(64*i+11,9);
    c.stroke(new Path2D('M-3 0V493 M45 0V493 M22 176C-6 176 0 185 0 245Q0 260 21 260Q42 260 42 245V192Q42 176 22 176 M-1 262H43'));
    for(let k=0;k<line.length;k++){
      c.save();c.translate(0,29*k);
      if(k>=6&&k<9){c.translate(6,1);c.scale(.72,.91);}
      c.stroke(new Path2D(signs[line[k]]));c.restore();
    }
    c.restore();
  });
  // The unused green channel carries the side find. A profile with
  // a cobra brow, horned solar crown and broad collar. The dedication
  // and later scratches are the subject of the Isis journal clue.
  c.globalCompositeOperation='lighter';c.strokeStyle='#0f0';c.lineWidth=4;
  c.stroke(new Path2D([
    'M30 373V161Q36 49 126 48Q218 50 225 162V376',
    'M110 154C92 127 80 126 94 94C89 123 111 124 123 149',
    'M157 154C173 130 191 122 172 94C178 125 155 125 144 150',
    'M132 85A28 28 0 1 0 133 85Z',
    'M63 317L105 288L108 268Q89 268 87 262L86 250L82 246L88 241L76 238L93 216L94 204',
    'M91 208Q114 202 149 207L128 290L185 318Q200 330 196 375H57Q54 328 63 317Z',
    'M90 199C87 122 173 135 184 194L196 310L153 285L144 315L120 301L137 220L147 199Z',
    'M96 216Q114 210 130 217M98 222Q110 213 122 222L128 221Q108 233 98 222M109 220V225',
    'M88 248L98 247M90 256L95 256M64 319Q101 370 183 319M60 329Q101 385 192 328',
    'M79 307Q110 344 164 309 M144 217Q167 196 153 230Q146 239 144 228',
    'M98 200Q73 187 83 174Q91 159 79 151Q98 149 101 165Q104 182 95 186L106 198',
    'M167 187L180 297 M158 235L169 300 M147 246L157 291 M121 173L143 175',
    'M55 399H198 M82 445L99 436M134 433L123 451M114 437L175 452M156 461L196 432'
  ].join(' ')));
  c.fillStyle='#0f0';c.font='bold 21px serif';c.fillText('D E A   I S I S',54,425);
  return new CanvasTexture(a);
}
