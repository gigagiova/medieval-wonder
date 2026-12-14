"""Portable severity map of a scene export. Optionally compare with a second export."""
from pathlib import Path
import json, sys, base64, io
from PIL import Image

root = Path(sys.argv[1])
compared = len(sys.argv) > 2
def read(path):
    return json.loads(path.read_text())

rows = read(root / ('bearing-views.json' if (root/'bearing-views.json').exists() else 'bearings.json'))
current = read(Path(sys.argv[2])/'bearings.json') if compared else []
sources = {}
if (root/'bearing-sources.txt').exists():
    for line in (root/'bearing-sources.txt').read_text().splitlines():
        if line and line.split()[0].isdigit():
            sources[int(line.split()[0])] = line.split('] ')[-1].split('landmark ')[-1].split(' [')[0]
notes = read(root/'bearing-notes.json') if (root/'bearing-notes.json').exists() else {}
for i,row in enumerate(rows):
    row['review']=notes.get(str(row['face']),'')
    row['id']=i
    row['source']=sources.get(row['face'],'')
    if compared:
        # Face numbers are unstable across builds. Match nearby tips instead.
        row['cleared']=not any(r['material']==row['material'] and
            sum((x-y)**2 for x,y in zip(r['tip'],row['tip']))<.25 for r in current)
    card=root/'bearing-cards'/f'{i}.ppm'
    if card.exists() and 'shot' in row:
        data=io.BytesIO()
        Image.open(card).save(data,format='JPEG',quality=88)
        row['image']='data:image/jpeg;base64,'+base64.b64encode(data.getvalue()).decode()
html = """<!DOCTYPE html><html lang=en><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1"><title>Beneventum · Structural inspection</title>
<style>
*{box-sizing:border-box}body{font:15px/1.45 system-ui;margin:0;color:#302f2a;background:#f3f1e9}
main{max-width:1180px;margin:auto;padding:3vw}h1{font:normal clamp(30px,5vw,50px) Georgia;margin:5px 0}
small{font-weight:600;letter-spacing:.12em}p{max-width:880px}section{display:grid;grid-template-columns:3fr 2fr;gap:18px}
article,aside{padding:16px;background:white;border-radius:8px;min-width:0}select,button{padding:8px;font:inherit;color:inherit;border:1px solid #cec9b9;border-radius:4px;background:#fff;cursor:pointer}
canvas{width:100%;background:#eeeae1;margin:12px 0;cursor:crosshair}#list{max-height:39vh;overflow:auto}#list button{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid #eee}#list button:hover,button[aria-current=true]{background:#eae7dd}
img{width:100%;max-width:480px}code{overflow-wrap:anywhere}h2{margin:6px 0;font:normal 25px Georgia}#details{overflow-wrap:anywhere}
@media(max-width:750px){section{grid-template-columns:1fr}#list{max-height:170px}main{padding:14px}}
</style><main><small>BENEVENTUM &nbsp; / &nbsp; GEOMETRY REVIEW</small><h1>Structural inspection</h1>
<p id=summary></p><section><article>
<select id=severity aria-label="Priority"><option value="">All priorities</option><option>high</option><option>medium</option><option>low</option></select>
<select id=material aria-label="Material"><option value="">All materials</option></select>
<select id=status aria-label="Comparison"><option value="">All flags</option><option value="yes">No longer flagged</option><option value="no">Still flagged</option></select>
<canvas width=1100 height=460 id=map></canvas><div id=count></div><div id=list></div>
</article><aside><div id=details></div>
<p>Projection measures how far the underside extends past nearby support in the most exposed direction. If no support was sampled, the value is the patch span. The estimate can include buried faces, roofs and arches.</p>
<p>Diagnostic views show disconnected surfaces in amber and exposed back faces in pink. A camera can be inside a building or below a raised floor. Confirm the view in the game before editing.</p>
</aside></section></main><script>
const rows=DATA, byId=id=>document.getElementById(id);
const severity=byId('severity'),material=byId('material'),statusFilter=byId('status'),list=byId('list'),map=byId('map'),ctx=map.getContext('2d');
const compared=rows.some(r=>'cleared' in r);
statusFilter.hidden=!compared;
for(let name of [...new Set(rows.map(r=>r.material))].sort())material.add(new Option(name,name));
byId('summary').textContent=rows.length+' candidate surfaces. '+(compared?'Map and previews show the original build. '+rows.filter(r=>r.cleared).length+' no longer have a matching warning within half a metre in the comparison build. ':'')+'Priority guides review. Each flag needs inspection.';
let active,filtered;
const colour={high:'#bf4025',medium:'#b77913',low:'#557478'};
const X=r=>(r.tip[0]+1400)*.498,Z=r=>(r.tip[2]+1000)*.335;
function show(r){
 active=r;ctx.clearRect(0,0,map.width,map.height);ctx.font='19px system-ui';ctx.fillStyle='#666';
 ctx.fillText('Ponte Fratto',28,49);ctx.fillText('Forum',633,260);ctx.fillText('Curtis Ducis',904,264);
 for(const q of filtered.slice().reverse()){ctx.fillStyle=colour[q.severity];ctx.beginPath();ctx.arc(X(q),Z(q),q.severity==='high'?6:4,0,7);ctx.fill()}
 const details=byId('details');details.replaceChildren();
 if(!r)return;
 ctx.strokeStyle='#111';ctx.lineWidth=3;ctx.beginPath();ctx.arc(X(r),Z(r),11,0,7);ctx.stroke();
 const line=(tag,s)=>{let el=document.createElement(tag);el.textContent=s;details.append(el);return el};
 line('small','#'+(r.id+1)+' · '+r.severity.toUpperCase()+(compared?(r.cleared?' · NO LONGER FLAGGED':' · STILL FLAGGED'):'')).style.color=colour[r.severity];
 line('h2',r.material+' · '+r.projection+' m');
 if(r.image){let im=new Image();im.alt='Original geometry preview';im.src=r.image;details.append(im)}
 if(r.review)line('p',r.review).style.fontWeight=600;
 line('p','Projected area '+r.area+' m² · '+r.contacts+' edge contact samples');
 line('p','Tip (x, y, z)  '+r.tip.join(', ')+' · Face '+r.face);
 if(r.source)line('p',r.source);
 if(r.shot)line('code','?shot='+r.shot.join(','));
 for(const b of list.children)b.setAttribute('aria-current',Number(b.value)===r.id)
}
function refresh(){
 filtered=rows.filter(r=>(!severity.value||severity.value===r.severity)&&(!material.value||r.material===material.value)&&(!statusFilter.value||r.cleared===(statusFilter.value==='yes')));
 byId('count').textContent=filtered.length+' results';list.replaceChildren();
 for(const r of filtered){const b=document.createElement('button');b.value=r.id;b.textContent='#'+(r.id+1)+'   '+r.severity+'   ·   '+r.material+'   ·   '+r.projection+' m';b.style.borderLeft='5px solid '+colour[r.severity];b.onclick=()=>show(r);list.append(b)}
 show(filtered[0]);list.scrollTop=0
}
for(const el of [material,severity,statusFilter])el.onchange=refresh;
map.onclick=e=>{if(!filtered.length)return;let dist=r=>Math.hypot(X(r)-e.offsetX*map.width/map.clientWidth,Z(r)-e.offsetY*map.height/map.clientHeight);show(filtered.reduce((a,b)=>dist(a)<dist(b)?a:b)); list.querySelector('[aria-current=true]').scrollIntoView({block:'nearest'})};
refresh()</script></html>"""
(root/'bearings.html').write_text(html.replace('DATA',json.dumps(rows).replace('</','<\\/')))
