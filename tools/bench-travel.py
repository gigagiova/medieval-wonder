"""Profile production fast travel on a mobile viewport. Run against Vite preview.
Counts WebGL buffer requests (not driver RSS). Skip draw calls for software GL
unless --draw is given. Keep buffer uploads, worker transfers and texture copies.
"""
import argparse
import json
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('url', nargs='?', default='http://localhost:4173/')
parser.add_argument('--laps', type=int, default=2)
parser.add_argument('--draw', action='store_true')
parser.add_argument('--check', action='store_true', help='Require precomputed lighting, a valid landing and no GL errors')
args = parser.parse_args()
probe = """
const gl = WebGL2RenderingContext.prototype;
const bound = new Map(), sizes = new WeakMap();
window.meter = {live:0, peak:0, lost:false};
document.addEventListener('webglcontextlost',()=>meter.lost=true,true);
const {bindBuffer,bufferData,deleteBuffer}=gl;
gl.bindBuffer=function(t,b){bound.set(t,b);return bindBuffer.apply(this,arguments)};
gl.bufferData=function(t,data){
  const b=bound.get(t), bytes=typeof data==='number'?data:data.byteLength;
  meter.live+=bytes-(sizes.get(b)||0);
  sizes.set(b,bytes);
  meter.peak=Math.max(meter.peak,meter.live);
  return bufferData.apply(this,arguments);
};
gl.deleteBuffer=function(b){
  meter.live-=sizes.get(b)||0;
  sizes.delete(b);
  return deleteBuffer.apply(this,arguments);
};
"""
jump = """async name=>{
  const t=__teleports().find(p=>p.name===name);
  if(!t) throw Error(name);
  meter.peak=meter.live;
  const before=__lf.bakes;
  const start=performance.now();
  // Shot mode pauses the normal loop. Drive the same two early frames that
  // a loading veil can let through before the session suspends rendering.
  let done=false;
  const travel=__travel(t);
  const trip=travel.then(()=>done=true);
  for(let i=0;i<2;i++){
    await new Promise(requestAnimationFrame);
    if(!done && !document.querySelector('#passage').hidden) __step();
  }
  let deadline;
  try {
    await Promise.race([trip, new Promise((_,reject)=>{
      deadline=setTimeout(()=>reject(Error('Travel stalled at '+name)),90000);
    })]);
  } finally {clearTimeout(deadline);}
  const ms=Math.round(performance.now()-start);
  for(let i=0;i<16;i++){
    await new Promise(requestAnimationFrame);
    __step();
  }
  const mib=n=>+(n/1048576).toFixed(2);
  return {name,ms,peakMiB:mib(meter.peak),liveMiB:mib(meter.live),
    poolMiB:mib(__perf.poolBytes),bakes:__lf.bakes-before,
    tiles:__lf.tiles.ready,tris:__renderer.info.render.triangles,calls:__renderer.info.render.calls,
    error:__renderer.getContext().getError(),lost:meter.lost,
    veil:!document.querySelector('#passage').hidden,
    distance: Math.hypot(__player.pos.x-t.x,__player.pos.z-t.z)};
}"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width':390,'height':844},has_touch=True,
                            is_mobile=True,device_scale_factor=3)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script(probe + ('' if args.draw else """
    for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])
      gl[k]=function(){};
    """))
    page.goto(args.url.rstrip('/')+'/?debug&shot=428.41379,-,-200.27078,-1.7954,-.12',wait_until='domcontentloaded')
    page.wait_for_function('window.__done===true',timeout=240000)
    print(page.evaluate('__stats()'),flush=True)
    local_lighting = []
    for name in ['Pons Leprosus','Curtis Ducis','Nux Sacra','Forum','Porta Aurea','Domus mea'] * args.laps:
        result=page.evaluate(jump, name)
        print(json.dumps(result),flush=True)
        if args.check:
            assert not errors, errors
            assert not result['lost'] and not result['error'] and result['distance'] < 2
            assert result['tris'] and result['calls'] and not result['veil']
            if not result['tiles'] or result['bakes']:
                local_lighting.append(name)
    browser.close()
    assert not local_lighting, f'Unexpected local lighting at {local_lighting}'
