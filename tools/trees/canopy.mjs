// Original winter sprays for the oak and white poplar UV islands in trees.json.
// Coordinates are in thousandths of the island sheet. The ends of the three
// principal oak branches meet the wood at (10,143), (3,705) and (983,417).
// Run node tools/trees/canopy.mjs from the project root.
import sharp from 'sharp';

const out = 'public/models/trees/';
const ochres = ['#725334','#6b5235','#805032','#876639','#79533b','#524e34','#7b603b'];
function spray(full, poplar=false) {
  let seed=9361;
  function rand(){ seed=(1664525*seed+1013904223)>>>0; return seed/4294967296; }
  const wood=[], leaves=[];
  const stroke=(d,w,colour)=>'<path d="'+d+'" stroke="'+colour+'" fill="none" stroke-linecap="round" stroke-width="'+w+'"/>';
  // Draw to +X. Rounded, unequally spaced sinuses on the two flanks of
  // the oak blade, a folded underside, hollow veins and worn amber edges.
  function blade(x,y,angle,r) {
    const ink=ochres[Math.floor(rand()*ochres.length)];
    const twist=(rand()-.5)*13;
    const size=r/82;
    const shape='M0 0 Q7 -17 18 -15 Q31 -11 26 -23 C20 -31 33 -38 40 -28 Q47 -21 50 -34 C55 -49 71 -39 68 -28 Q64 -18 77 -22 C87 -25 93 -20 88 -11 Q84 -5 95 -4 C107 0 102 14 89 13 Q80 11 82 19 C89 32 70 36 65 26 Q58 18 57 31 C56 47 38 40 39 30 Q40 17 28 23 Q18 31 13 17 Z';
    const f=poplar?'M0 0 Q-8 -25 13 -36 Q36 -52 69 -20 L100 -2 Q77 -1 62 20 Q48 42 21 36 Q-8 32 0 0Z':shape;
    return '<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+size+' '+size*(.65+rand()*.47)+') skewX('+twist+')">'+
      '<path d="'+f+'" fill="'+ink+'" stroke="#ba925f" stroke-width="1.1"/>'+
      '<path d="M1 0 Q18 -17 35 -8 L55 -23 L53 -11 Q72 -17 84 -4 L92 3 Q40 9 1 0" fill="#51352c" opacity=".37"/>'+
      '<path d="M14 2 Q44 9 85 5 L60 16 L52 10 L46 27 L36 12 L22 16Z" fill="#d7b169" opacity=".48"/>'+
      stroke('M-16 0 Q37 -4 89 5 M17 0 Q27 -6 30 -22 M39 0 L58 -28 M57 2 L80 -15 M29 1 L45 25 M52 2 Q62 13 75 23',1.7,'#c9a064')+'</g>';
  }
  function branch(points,width,buds=[]) {
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1], [u,v]=points[i];
      const w=width*(1-.79*(i-1)/(points.length-1));
      const bend=(rand()-.5)*.15;
      const [px,py]=points[Math.max(0,i-2)], [nx,ny]=points[Math.min(points.length-1,i+1)];
      const d='M'+x+' '+y+' C'+(x+(u-px)*.19+(v-y)*bend)+' '+(y+(v-py)*.19)+' '+(u-(nx-x)*.18)+' '+(v-(ny-y)*.18+(x-u)*bend)+' '+u+' '+v;
      wood.push(stroke(d,w*1.18,'#423934'),stroke(d,w*.70,'#54443b'),stroke(d,w*.24,'#645143'));
    }
    for(const [j,ang,count,size] of buds){
      const [x,y]=points[j];
      const retain=rand();
      const keep=full || retain<.23;
      for(let k=0;k<count;k++){
        const a=ang+(k-(count-1)*.5)*69+rand()*26-13;
        const l=size*(.78+rand()*.37);
        const t=a*Math.PI/180;
        const leaf=blade(x+Math.cos(t)*l*.11,y+Math.sin(t)*l*.11,a,l);
        if(keep && (full || k!==1))leaves.push(leaf);
      }
    }
  }
  if(poplar){
    // Bare switches rising from the base of each white poplar spray.
    branch([[407,997],[452,773],[437,625],[498,451],[456,328],[528,181],[536,40]],13);
    branch([[437,625],[298,563],[209,465],[136,416]],7);
    branch([[209,465],[228,362],[201,327]],4);
    branch([[498,451],[609,399],[675,270],[686,205]],6);
    branch([[452,773],[556,674],[691,632],[809,556],[871,537]],8);
    branch([[691,632],[733,529],[691,462]],5);
    branch([[456,328],[384,219],[390,147]],5);
  } else {
    branch([[10,143],[132,133],[212,148],[316,127],[389,133],[504,109],[597,123]],12,[[5,-19,3,47],[4,84,2,39]]);
    branch([[132,133],[94,176],[101,236],[142,292]],6,[[2,170,2,43],[3,79,3,47]]);
    branch([[212,148],[200,92],[155,59]],6,[[2,196,2,42]]);
    branch([[212,148],[249,210],[245,264],[210,311]],7,[[2,5,2,57],[3,128,3,46]]);
    branch([[316,127],[355,214],[407,242]],5,[[2,215,2,40]]);
    branch([[983,417],[860,426],[755,404],[690,420],[606,403],[551,427],[452,424]],12,[[5,147,3,41],[2,144,2,48]]);
    branch([[860,426],[814,362],[825,308],[866,277]],8,[[2,214,3,54],[3,6,3,50]]);
    branch([[860,426],[841,497],[786,556],[707,563]],6,[[3,188,2,46],[1,25,3,50]]);
    branch([[690,420],[653,362],[577,349],[526,381]],6,[[2,192,3,53],[1,-83,2,46]]);
    branch([[606,403],[646,470],[614,527]],5,[[2,10,3,44]]);
    branch([[3,705],[113,712],[240,691],[342,718],[441,711],[522,740],[631,735]],13,[[5,-58,3,46],[3,64,2,51]]);
    branch([[113,712],[149,624],[206,609],[248,507]],8,[[1,221,3,53],[3,21,3,55]]);
    branch([[206,609],[266,579],[309,562]],5,[[2,-37,2,47]]);
    branch([[240,691],[218,782],[148,843],[147,900]],8,[[2,168,3,62],[3,50,3,49]]);
    branch([[218,782],[303,849],[313,910]],6,[[1,31,2,53],[2,168,2,49]]);
    branch([[441,711],[410,640],[341,599],[348,539]],7,[[2,70,3,54],[3,-47,2,49]]);
    branch([[441,711],[461,785],[509,827],[572,828]],7,[[2,75,3,59]]);
    branch([[837,984],[843,899],[824,837],[863,764]],9,[[2,205,3,52],[3,32,2,40]]);
    branch([[843,899],[765,875],[737,929]],5,[[1,-106,2,44]]);
    branch([[843,899],[912,886],[936,850]],6,[[1,96,2,42]]);
    branch([[647,102],[714,122],[760,138]],5,[[1,-67,3,48]]);
    branch([[994,145],[924,149],[877,123]],5,[[1,134,2,40]]);
    branch([[996,28],[939,36],[852,28]],4);
    branch([[548,991],[588,957],[632,952]],5,[[1,-50,2,29]]);
  }
  return wood.join('')+leaves.join('');
}
async function render(file,w,h,art){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+1000*w/h+' 1000" width="'+w*2+'" height="'+h*2+'">'+art+'</svg>';
  await sharp(Buffer.from(svg)).resize(w,h).webp({quality:94,alphaQuality:100}).toFile(out+file);
}
await render('winter-sprays.webp',1024,1024,spray(false));
await render('winter-crowns.webp',1024,512,spray(true)+'<g transform="translate(1000 0)">'+spray(false,true)+'</g>');
