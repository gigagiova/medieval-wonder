"""Run against npm run dev. Requires Playwright for Python and Chromium."""

import argparse
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--url", default="http://localhost:5173")
parser.add_argument("--out", type=Path, help="Optional folder for five fixed camera captures")
parser.add_argument("--before", action="store_true", help="Capture the previous kit for comparison")
args = parser.parse_args()

audit = """
() => {
    const {people, step, THREE} = __api;
    let maxRestError = 0, worstSlide = 0, lowest = Infinity, samples = 0, frames = 0;
    const marker = new THREE.Vector3(), previous = new Map();
    for (const p of people) {
        p.body.traverse(m => {
            if (!m.isSkinnedMesh) return;
            const {skinIndex:j, skinWeight:w} = m.geometry.attributes;
            const pattern=m.geometry.attributes.tailor;
            if(!pattern || pattern.count!==w.count) throw Error('Missing pattern coordinates');
            for (let v=0; v<w.count; ++v) {
                const radius=Math.hypot(pattern.getX(v),pattern.getY(v));
                if(!(Math.abs(radius-1)<1e-5) || !Number.isFinite(pattern.getZ(v))) throw Error('Bad seam');
                let sum = 0;
                for(let i=0; i<4; i++) {
                    const weight=w.getComponent(v,i);
                    if(weight<0 || !m.skeleton.bones[j.getComponent(v,i)]) throw Error('Invalid influence');
                    sum+=weight;
                }
                if(!(Math.abs(sum-1)<1e-5)) throw Error('Invalid weight total '+sum);
            }
        });
    }
    for(const action of ['walk','idle','talk','bless','kneel','idle','walk']) {
        __setAnim(action);
        previous.clear();
        for(let f=0; f<150; f++) {
            step(1/60);
            frames++;
            for (const p of people) {
                for (const b of p.rig.joints) {
                    if (!b.matrixWorld.elements.every(Number.isFinite)) throw Error(p.name+' '+b.name+' '+action);
                }
                if(action==='idle' && f===149) {
                    // The standing feet straddle the origin by 42 mm fore and aft.
                    // Both directions should have settled after kneeling or walking.
                    for (const [side,sign] of [['Left',1],['Right',-1]]) {
                        const hem=p.rig.bones[side+'Hem'].position.z;
                        maxRestError=Math.max(maxRestError,Math.abs(hem-sign*.042*.78));
                    }
                }
                if(action!=='walk' || f<60) continue;
                for(const [i,side] of ['Right','Left'].entries()) {
                    const foot = p.rig.bones[side+'Foot'];
                    const phase = (p.motion.phase+i*.5)%1;
                    marker.set(0,-.08,0).applyMatrix4(foot.matrixWorld);
                    lowest = Math.min(lowest,marker.y);
                    marker.z+=f*p.speed/60;
                    if(phase>.06 && phase<.36 && previous.has(foot)) {
                        const distance = marker.distanceTo(previous.get(foot));
                        worstSlide=Math.max(worstSlide,distance);
                        samples++;
                    }
                    previous.set(foot,marker.clone());
                }
            }
        }
    }
    if(!(maxRestError<.001)) throw Error('Hem failed to settle: '+maxRestError);
    if(!samples || lowest<-.005 || worstSlide>.002) throw Error(JSON.stringify({samples,lowest,worstSlide}));
    const detail = distance => {
        for (const person of people) person.dist=distance;
        step(1/60);
        __api.render();
        return __api.renderer.info.render.triangles;
    };
    const nearTriangles=detail(1), farTriangles=detail(12), restored=detail(1);
    if(farTriangles>=nearTriangles || restored!==nearTriangles) throw Error('Detail switch failed');
    return {residents:people.length,frames,samples,lowest,worstSlide,maxRestError,nearTriangles,farTriangles};
}
"""


def capture(page, name, target, position, action="idle", frames=0, width=1660, height=642):
    page.set_viewport_size(dict(width=width, height=height))
    page.evaluate(
        """([a,b,anim,n])=>{
       const {camera:c, renderer:r, step, render}=__api;
       __setAnim(anim);
       for(let j=0;j<n;j++)step(1/60);
       r.setSize(innerWidth,innerHeight);
       c.aspect=innerWidth/innerHeight;
       c.updateProjectionMatrix();
       c.position.set(...b);
       c.lookAt(...a);
       render();
    }""",
        [target, position, action, frames],
    )
    page.screenshot(path=args.out / (name + ".png"))


with sync_playwright() as pw:
    b = pw.chromium.launch(
        executable_path=shutil.which("chromium"), args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    )
    page = b.new_page(viewport=dict(width=1536, height=620))
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(args.url.rstrip("/") + "/npc-test.html?view=lineup&t=1" + ("&npc=b" if args.before else ""))
    page.wait_for_function("window.__done", timeout=120000)
    print(page.evaluate("({draws:__stats.calls,triangles:__stats.tris})"))
    if args.out:
        args.out.mkdir(parents=True, exist_ok=True)
        for name, z, anim, n in [
            ("idle", 5.48, "idle", 0),
            ("walk", 5.48, "walk", 64),
            ("rear", -5.48, "walk", 16),
            ("talk", 5.48, "talk", 55),
        ]:
            capture(page, name, (0, 0.91, 0), (0, 1.2, z), anim, n)
        capture(page, "face3", (0, 1.46, 0), (0.16, 1.6, 1.07), width=600, height=640)
    if not args.before:
        print(page.evaluate(audit))
    if errors:
        raise RuntimeError(errors)
    b.close()
