"""Serve dist/ on localhost, then run python tools/bench-streets.py [URL].
Requires Playwright and Chromium. --counts skips GPU drawing. Its frame times
cannot be used for FPS estimates. --check requires a production lighting pack.
"""
import argparse
import json
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('url', nargs='?', default='http://localhost:4173/')
parser.add_argument('--counts', action='store_true')
parser.add_argument('--check', action='store_true')
parser.add_argument('--memory', action='store_true',
                    help='Collect retained memory after each route. Forced GC affects timings.')
parser.add_argument('--home-only', action='store_true')
parser.add_argument('--single-worker', action='store_true',
                    help='Emulate two logical processors for one street worker')
parser.add_argument('--visits', type=int, default=0, help='Enter, inspect and leave this many times before walking')
args = parser.parse_args()

# Drive the actual frame loop. A shot fixes internal resolution and pauses
# between routes. Never count teleport/loading time as a walking frame.
measure = """async name=>{
  const home=name==='Domus mea';
  const start=__teleports().find(p=>p.name===name);
  if(!start) throw Error(name);
  const v=new __THREE.Vector3(start.x,start.y,start.z);
  __teleport(start);
  __lf.tiles?.prepare(v.x,v.z);
  __stream.update(v);
  const timer=setInterval(()=>__stream.update(v),80);
  try { await __stream.ready(v.x,v.z,26); } finally { clearInterval(timer); }
  __fixTime(10);
  __step(); __step();
  const initialBakes=__lf.bakes;
  const rows=[];
  const r=__renderer.info.render;
  let prev=performance.now();
  for(let i=0;i<121;i++){
    await new Promise(requestAnimationFrame);
    const t=i/10-6;
    if(home){
      const x=428.41379+.222713*t,z=-200.27078-.974884*t;
      __teleport({x,z,y:__groundY(x,z)+1.65,yaw:-1.7954-1.5*Math.sin(Math.PI*t/12),name});
      __player.pitch=-.12;
    } else __player.yaw=start.yaw+Math.PI*2*i/120;
    const begin=performance.now();
    __step();
    const now=performance.now();
    rows.push({yaw:__player.yaw,frame:now-prev,submit:now-begin,tris:r.triangles,calls:r.calls,
      uploads:__stream.uploadedThisFrame,ready:__stream.stats.ready});
    prev=now;
  }
  // Reproduce the expensive refresh on a fast device too. Changes to the
  // visible street detail must never invalidate the offline lighting.
  __lf.lastReady=-1; __lf.wait=0;
  __step();
  const refresh=r.triangles, refreshCalls=r.calls;
  const times=rows.map(s=>s.frame).sort((a,b)=>a-b);
  const peak=key=>Math.max(...rows.map(s=>s[key]||0));
  const busiest=rows.reduce((a,b)=>b.tris>a.tris ? b : a);
  return {name,frames:rows.length,peakYaw:busiest.yaw,
          overBudget:rows.filter(s=>s.tris>350000 || s.calls>130).length,
          walkBakes:__lf.bakes-initialBakes,p50:times[60],p95:times[114],p99:times[119],
          over33:times.filter(t=>t>1000/30).length,peakCalls:peak('calls'),
          peakTriangles:peak('tris'),peakUploads:peak('uploads'),refresh,refreshCalls,
          tiles:__lf.tiles?.ready,bakes:__lf.bakes,glError:__renderer.getContext().getError(),stats:__stats()};
}"""

def memory(page, session):
    # Backing stores include typed arrays. The categories overlap and should
    # never be added together or interpreted as process RSS or GPU residency.
    session.send('HeapProfiler.collectGarbage')
    usage = session.send('Runtime.getHeapUsage')
    result = page.evaluate("""() => {
      const collider = __collider.geometry;
      let privateIndices = 0;
      for (const cell of __cells) for (const p of cell.clusters?.parts ?? []) {
        if (p.index.array !== p.full.array) privateIndices += p.index.array.byteLength;
      }
      return {landmarkIndexBytes:privateIndices, poolBytes:__perf.poolBytes,
        colliderBytes:collider.index.array.byteLength + collider.attributes.position.array.byteLength,
        compiled:__compiled};
    }""")
    return dict(result, workers=len(page.workers), heapBytes=usage['usedSize'],
                backingBytes=usage.get('backingStorageSize'))


def visit(page):
    # The loaf is visible on the table just inside the door at 390 × 844.
    page.locator('#homebtn').tap()
    page.locator('#domus[open] .house-stick').wait_for(state='attached')
    page.wait_for_function("document.querySelector('#domus').dataset.draws > 0")
    page.touchscreen.tap(279, 480)
    page.locator('#domus article').wait_for()
    title = page.locator('#domus h3').inner_text()
    assert 'pagnotta' in title.lower(), title
    page.locator('#domus .leave').tap()
    page.locator('#domus article').wait_for(state='hidden')
    page.locator('#domus .leave').tap()
    page.locator('#domus .leave').wait_for(state='detached')
    page.evaluate('__step()')
    page.locator('#homebtn').wait_for()
    return page.evaluate('({ ...__renderer.info.memory, programs:__renderer.info.programs.length })')


with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=shutil.which('chromium'),
                            args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage']) as browser:
        page=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        if args.single_worker:
            page.add_init_script('Object.defineProperty(navigator,"hardwareConcurrency",{value:2})')
        if args.counts:
            page.add_init_script("""for(const key of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])
                WebGL2RenderingContext.prototype[key]=function(){};""")
        page.goto(args.url+'?debug&lang=it&shot=428.41379,-,-200.27078,-1.7954,-.12',wait_until='domcontentloaded')
        page.wait_for_function('window.__done===true',timeout=240000)
        if args.memory:
            session = page.context.new_cdp_session(page)
            print(json.dumps({'initialMemory': memory(page, session)}), flush=True)
        for i in range(args.visits):
            print(json.dumps({'visit': i+1, 'afterExit': visit(page)}), flush=True)
        sites=['Domus mea']
        if not args.home_only:
            sites.extend(['Forum','Curtis Ducis','Pons Leprosus','Nux Sacra','Porta Aurea'])
        for site in sites:
            result=page.evaluate(measure,site)
            if args.memory:
                result['memory'] = memory(page, session)
            if args.counts:
                if site == 'Domus mea' and result.get('tiles'):
                    # Same frame and draw list, plus the legacy height pass.
                    # Drop the second pass to leave the cached texture intact.
                    result['withLocalRefresh']=page.evaluate('''()=>{
                      const r=__renderer.info.render;
                      __lf.bake(__player.pos.x,__player.pos.z);
                      __lf.pending=null;
                      return {triangles:r.triangles,calls:r.calls};
                    }''')
                for key in ['p50','p95','p99','over33']:
                    result.pop(key)
            print(json.dumps(result),flush=True)
            if args.check:
                assert result['glError']==0 and result['walkBakes']==0, result
                assert result.get('tiles') and result['peakUploads']<=1, result
                if site=='Domus mea':
                    assert max(result['peakTriangles'],result['refresh'])<350000, result
                    assert result['peakCalls']<=130, result
        assert not errors, errors
