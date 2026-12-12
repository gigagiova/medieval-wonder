"""Check visible eye area on all rendered head families throughout a blink. Run against Vite."""

import argparse
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--url", default="http://localhost:5173")
args = parser.parse_args()

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=shutil.which("chromium"),
        args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    )
    page = browser.new_page(viewport={"width": 960, "height": 640})
    page.goto(
        args.url.rstrip("/")
        + "/npc-test.html?view=lineup&t=1&cast=soldier:0::0,peasant:0::0,peasant:1::1,soldier:0::2,woman:1::0,woman:0::1,monk:0::2&study=0"
    )
    page.wait_for_function("window.__done", timeout=90000)
    counts = page.evaluate(
        """
    () => {
        const {THREE:T,people,renderer,camera,step}=__api;
        __setAnim('idle');
        for(let i=0;i<54;i++) step(1/60);
        const result=[];
        const size=512, target=new T.WebGLRenderTarget(size,size);
        renderer.setRenderTarget(target);
        renderer.setClearColor(0);
        const rgba=new Uint8Array(size*size*4);
        for (const p of people) {
        const mesh=p.face, weights=mesh.morphTargetInfluences;
        const origin=p.rig.bones.Head.getWorldPosition(new T.Vector3());
        origin.y+=.027*p.scale;
        camera.aspect=1;
        camera.fov=24;
        camera.updateProjectionMatrix();

        // Keep the original vertex shader, skeleton, morphs and depth test.
        // Mark each eye shell in its own channel, with everything else black.
        const mat=mesh.material, build=mat.onBeforeCompile;
        mat.onBeforeCompile=(shader,r)=>{
            build.call(mat,shader,r);
            shader.fragmentShader=`
                varying vec3 vInk,vPoint;
                void main(){
                    bool eye=abs(vInk.z-1.)<.1;
                    gl_FragColor=vec4(eye && vPoint.x<0.?1.:0.,eye && vPoint.x>0.?1.:0.,0.,1.);
                }`;
        };
        mat.customProgramCacheKey=()=>'blink-visibility';
        mat.needsUpdate=true;
        for(const yaw of [-.68,0,.68]) {
            camera.position.copy(origin).add(new T.Vector3(.66*Math.sin(yaw),.018,
                .66*Math.cos(yaw)).multiplyScalar(p.scale));
            camera.lookAt(origin);
            const areas=[[],[]];
            for(const fraction of [0,.25,.5,.75,1]){
                weights[1]=weights[2]=fraction;
                renderer.render(mesh,camera);
                renderer.readRenderTargetPixels(target,0,0,size,size,rgba);
                for(let channel=0;channel<2;channel++){
                    let area=0;
                    for(let j=channel;j<rgba.length;j+=4) if(rgba[j]>127) area++;
                    areas[channel].push(area);
                }
            }
            result.push({family:p.study.family,yaw,areas});
        }
        }
        return result;
    }
    """
    )
    browser.close()

print(*counts, sep="\n")
for pose in counts:
    for eye in pose["areas"]:
        assert eye[0] > 100 and eye[-1] == 0, pose
        assert all(a >= b for a, b in zip(eye, eye[1:])), pose
