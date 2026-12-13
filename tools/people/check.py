"""Run against npm run dev. Requires Playwright for Python and Chromium."""

import argparse
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--url", default="http://localhost:5173")
parser.add_argument("--out", type=Path, help="Optional folder for five fixed camera captures")
parser.add_argument("--before", action="store_true", help="Capture the previous kit for comparison")
parser.add_argument("--guard", action="store_true", help="Use the sculpted guard in the last lineup position")
args = parser.parse_args()
if args.guard and args.before:
    parser.error("--guard is available only in the resident rig")

audit = """
() => {
    const {people, step, THREE} = __api;
    let maxIdleStep=0, maxOffset=0, maxStrain=0, pinned=0, hits=0, shoeContacts=0, toeSamples=0, minToeClearance=Infinity, worstSlide = 0, lowest = Infinity, samples = 0, frames = 0;
    const marker = new THREE.Vector3(), previous = new Map();
    for (const p of people) {
        p.body.traverse(m => {
            if (!m.isSkinnedMesh || m===p.face) return;
            const {skinIndex:j, skinWeight:w} = m.geometry.attributes;
            const {tailor:pattern, foldUV, position} = m.geometry.attributes;
            if(!foldUV || foldUV.count!==w.count || !position.array.every(Number.isFinite)) {
                throw Error('Broken baked geometry on '+p.name);
            }
            let baked=0;
            if(!pattern || pattern.count!==w.count) throw Error('Missing pattern coordinates');
            for (let v=0; v<w.count; ++v) {
                const row=foldUV.getZ(v);
                if(!(row>=0 && row<1 && Math.abs(Math.hypot(foldUV.getX(v),foldUV.getY(v))-1)<1e-5)) {
                    throw Error('Invalid fold atlas coordinate');
                }
                if(row>0) baked++;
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
            if(baked < 0.4*w.count) throw Error('Missing garment bake on '+p.name);
        });
    }
    // Compare the deformed jaw to the neckline, in Spine2 coordinates.
    // Test the actual vertex palette, including the mouth morph. A valid
    // weight sum alone cannot detect skin moving through the mantle.
    const neckCases = new Map();
    let jawGap = Infinity, collarSlip = 0, sleeveGap = 0;
    const widths = {woman: [], man: []};
    const local = new THREE.Matrix4(), point = new THREE.Vector3();
    const clothSpace = new THREE.Matrix4(), offset = new THREE.Vector3();
    for(const p of people) {
        const shirt=p.body.children.find(m=>m.geometry?.attributes.tailor);
        if(!p.face.isSkinnedMesh || p.face.skeleton!==shirt.skeleton) throw Error('Detached portrait');
        const jaw=[], base=[], cloth=[];
        const {position:v,nape,_brush}=p.face.geometry.attributes;
        for(let i=0;i<v.count;i++) {
            if(p.study) {
                // The Blender figure is in rig space. Older portraits use a local origin.
                if(_brush.getZ(i)===0 && v.getZ(i)>.078 && v.getY(i)<1.58 && v.getY(i)>1.48 && Math.abs(v.getX(i))<.037) jaw.push(i);
                if(_brush.getY(i)===1) base.push(i);
            } else {
                if(v.getZ(i)>.066 && v.getY(i)<.003 && Math.abs(v.getX(i))<.037) jaw.push(i);
                if(nape.getX(i)===1) base.push(i);
            }
        }
        const a=shirt.geometry.attributes.position;
        for(let i=0;i<a.count;i++) {
            if(a.getY(i)>1.425 && Math.abs(a.getX(i))<.14 && a.getZ(i)>.018)
                cloth.push({i, point:new THREE.Vector3()});
        }
        if(!jaw.length || !base.length || !cloth.length) throw Error('Missing neckline samples');
        // The sleeve and body retain separate UVs. Paired stitches must
        // still land together after skinning, including raised arms.
        const panel=shirt.geometry.attributes.tailor;
        const seam=new Map(), stitches=[];
        let left=Infinity, right=-Infinity;
        for(let i=0;i<a.count;i++) {
            const part=panel.getW(i);
            if(part!==1 && part!==2) continue;
            const x=a.getX(i), y=a.getY(i);
            if(y>=1.28 && y<=1.4) {
                left=Math.min(left,x);
                right=Math.max(right,x);
            }
            if(y<1.19 || y>1.32) continue;
            const key=[x,y,a.getZ(i)].map(n=>Math.round(n*1e5)).join('/');
            if(part===1) seam.set(key,i);
            else if(seam.has(key)) stitches.push([i,seam.get(key)]);
        }
        if(stitches.length<24) throw Error('Unstitched sleeves on '+p.name);
        widths[p.outfit.sex].push((right-left)*p.scale);
        neckCases.set(p,{jaw,base,cloth,shirt,stitches});
    }
    function checkNeck(p) {
        const {jaw,base,cloth,shirt,stitches}=neckCases.get(p);
        for(const [arm,body] of stitches) {
            shirt.getVertexPosition(arm,point);
            shirt.getVertexPosition(body,marker);
            sleeveGap=Math.max(sleeveGap,point.distanceTo(marker));
        }
        // The live cloth solver adds the drape offset after skinning.
        clothSpace.copy(p.rig.bones.Spine2.matrixWorld).invert().multiply(shirt.matrixWorld);
        for(const sample of cloth) {
            const {i,point:q}=sample;
            shirt.getVertexPosition(i,q).add(offset.fromBufferAttribute(shirt.geometry.attributes.drape,i));
            q.applyMatrix4(clothSpace).add(p.rig.rest.Spine2);
        }
        local.copy(p.rig.bones.Spine2.matrixWorld).invert().multiply(p.face.matrixWorld);
        for(const i of base) {
            p.face.getVertexPosition(i,point).applyMatrix4(local).add(p.rig.rest.Spine2);
            const bind=marker.fromBufferAttribute(p.face.geometry.attributes.position,i).applyMatrix4(p.face.bindMatrix);
            collarSlip=Math.max(collarSlip,point.distanceTo(bind));
        }
        for(const i of jaw) {
            p.face.getVertexPosition(i,point).applyMatrix4(local).add(p.rig.rest.Spine2);
            for(const {point:q} of cloth) {
                if(Math.abs(point.x-q.x)<.009 && Math.abs(point.z-q.z)<.009)
                    jawGap=Math.min(jawGap, point.y-q.y);
            }
        }
    }
    // Sample the performance in body space. Camera, world translation
    // and actor height must not contribute to limb excursion.
    const motion={};
    const track=(key,value)=>{
        if(!Number.isFinite(value))throw Error(key+' is not finite');
        const m=motion[key]??={low:value,high:value};
        m.low=Math.min(m.low,value);
        m.high=Math.max(m.high,value);
    };
    let gripError=0, axisError=0, chestDepth=Infinity;
    const handle = new THREE.Vector3();
    const localChest=new THREE.Matrix4();
    for(const action of ['walk','idle','talk','bless','kneel','idle','walk']) {
        __setAnim(action);
        previous.clear();
        for(let f=0; f<150; f++) {
            step(1/60);
            frames++;
            for (const p of people) {
                if(f%5===0) checkNeck(p);
                for (const b of p.rig.joints) {
                    if (!b.matrixWorld.elements.every(Number.isFinite)) throw Error(p.name+' '+b.name+' '+action);
                }
                if(f>26 && (action==='walk'||action==='talk'||action==='idle')){
                    const {LeftForeArm,LeftHand,RightHand,Spine2}=p.rig.bones;
                    const key=p.name+'/'+action+'/';
                    if (p.rig.female && p.study?.acting && action !== 'walk') {
                        const {x,y,z}=p.study.acting;
                        track(key+'innerBrow',x);
                        track(key+'cheek',y);
                        track(key+'lipTilt',z);
                        if (Math.max(Math.abs(x),Math.abs(y),Math.abs(z))>1)
                            throw Error('Unbounded expression on '+p.name);
                    }
                    track(key+'elbow',LeftForeArm.rotation.x);
                    track(key+'chest',Spine2.rotation.y);
                    track(key+'curl',p.hands[1].morphTargetInfluences[0]);
                    if(p.swing) {
                        track(key+'swing',p.held.rotation.x);
                        track(key+'loaded',p.rig.bones.RightArm.rotation.x);
                        marker.copy(p.grip).applyMatrix4(RightHand.matrixWorld);
                        gripError=Math.max(gripError,marker.distanceTo(p.held.getWorldPosition(handle)));
                        // Cross-palm slope measured on the baked closed hand.
                        marker.set(0,-.24,1).transformDirection(RightHand.matrixWorld);
                        axisError=Math.max(axisError,marker.angleTo(p.held.getWorldDirection(handle)));
                    }
                    if(action==='talk') {
                        // Regression guard for a hand disappearing under the
                        // cowl. Sample the deformed fingers in chest space.
                        localChest.copy(Spine2.matrixWorld).invert();
                        for(const hand of p.hands) {
                            for(let j=0;j<hand.geometry.attributes.position.count;j+=6) {
                                hand.getVertexPosition(j,marker);
                                marker.applyMatrix4(hand.matrixWorld).applyMatrix4(localChest);
                                if(Math.abs(marker.x)<.14 && marker.y>.02 && marker.y<.31) {
                                    chestDepth=Math.min(chestDepth,marker.z);
                                }
                            }
                        }
                        if (p.study) {
                            const morph=p.face.geometry.morphAttributes.position[0];
                            const depth=Math.max(...neckCases.get(p).jaw.map(i=>-morph.getY(i)));
                            track(key+'opening',depth*p.face.morphTargetInfluences[0]);
                        }
                        track(key+'jaw',p.motion.mouth);
                        for(const [i,wrist] of [LeftHand,RightHand].entries()){
                            marker.setFromMatrixPosition(wrist.matrixWorld);
                            p.group.worldToLocal(marker);
                            track(key+'hand'+i,marker.y);
                        }
                    }
                }
                const {sheets, pose} = p.drape;
                const feet=pose.shoes.map(shoe=>pose.world[shoe.joint].clone().invert());
                if(!sheets.length) throw Error('Inactive cloth on '+p.name);
                for(const sheet of sheets) {
                    const {x, target, last, reach, links} = sheet;
                    for(let i=0; i<x.length; i++) {
                        const offset=x[i].distanceTo(target[i]);
                        if (!Number.isFinite(offset) || x[i].y<.0209) throw Error('Bad particle on '+p.name);
                        if(!reach[i]) {
                            if(offset>1e-6) throw Error('Loose pin on '+p.name);
                            pinned++;
                        }
                        if(action==='idle' && f>138) maxIdleStep=Math.max(maxIdleStep,x[i].distanceTo(last[i]));
                        maxOffset=Math.max(maxOffset,offset);
                        if(action==='walk' && reach[i]) {
                            if(!sheet.panel.shoulder && x[i].y<.36) {
                                for(const [j,shoe] of pose.shoes.entries()) {
                                    const height=shoe.height(x[i]);
                                    if(height>0 && Math.abs(height-x[i].y)<1e-5) shoeContacts++;
                                    // Check against the actual front of the boot in foot
                                    // coordinates. The solver surface includes padding.
                                    marker.copy(x[i]).applyMatrix4(feet[j]);
                                    if(marker.z>.09 && marker.z<.204 && Math.abs(marker.x)<.054) {
                                        const upper=marker.z<.11?.091:marker.z<.153?.081:.069;
                                        minToeClearance=Math.min(minToeClearance,marker.y+.082-upper);
                                        toeSamples++;
                                    }
                                }
                            }
                            const capsules=sheet.panel.shoulder ? pose.arms : pose.legs;
                            for(const cap of capsules) {
                                marker.subVectors(x[i],cap.a);
                                marker.addScaledVector(cap.axis,-Math.max(0,Math.min(1,marker.dot(cap.axis)*cap.inv)));
                                const gap=marker.length()-cap.radius;
                                if(gap<-.003) throw Error('Body penetration on '+p.name+' '+gap);
                                if(gap<.00001) hits++;
                            }
                        }
                    }
                    // Test the actual fabric edges, excluding shear and two-hop bend constraints.
                    if(f%6===0) {
                        let strain=0, count=0;
                        for(let k=0;k<links.length;k+=5) {
                            if(links[k+3]>.04) continue;
                            strain+=Math.abs(x[links[k]].distanceTo(x[links[k+1]])/sheet.effective[k/5]-1);
                            count++;
                        }
                        maxStrain=Math.max(maxStrain,strain/count);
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
    const span=(p,channel)=>{
        const {low,high}=motion[p.name+'/'+channel];
        return high-low;
    };
    const minimum=channel=>Math.min(...people.filter(p=>p.name+'/'+channel in motion).map(p=>span(p,channel)));
    const movement={
        elbow:minimum('walk/elbow'), chest:minimum('walk/chest'),
        hand:Math.min(...people.map(p=>Math.max(span(p,'talk/hand0'),span(p,'talk/hand1')))),
        curl:minimum('walk/curl'), loaded:minimum('walk/loaded'),
        swing:minimum('walk/swing'), jaw:minimum('talk/jaw'), gripError, axisError, chestDepth, sleeveGap,
    };
    if(!Object.values(movement).every(Number.isFinite)||movement.elbow<.22 ||movement.chest<.12||
       movement.hand<.11||movement.curl<.025||movement.loaded<.064||movement.swing<.04||
       movement.jaw<.54||gripError>.0001||axisError>.001||sleeveGap>.0001||chestDepth<.18)throw Error(JSON.stringify(movement));
    const mean=a=>a.reduce((acc,w)=>acc+w,0)/a.length;
    if(!(mean(widths.woman)<.91*mean(widths.man))) throw Error('Shoulder fit '+JSON.stringify(widths));
    const sculpted=people.filter(p=>p.study);
    if(sculpted.length) {
        // A moving jaw alone can pass the opening test with a frozen face.
        if (sculpted.some(p=>p.rig.female)) {
            for (const channel of ['idle/innerBrow','talk/innerBrow','talk/cheek','talk/lipTilt']) {
                const range=minimum(channel);
                if (!Number.isFinite(range) || range<.025)
                    throw Error('Missing facial motion on '+channel+' ('+range+')');
                movement[channel]=range;
            }
        }
        movement.jawMetres=minimum('talk/opening');
        if(!(movement.jawMetres>.003 && movement.jawMetres<.014))
            throw Error('Unexpected speech range on a sculpted resident');
    }
    const cloth={maxIdleStep,maxOffset,maxStrain,hits,pinned,shoeContacts,toeSamples,minToeClearance};
    if(!hits || !pinned || !shoeContacts || !toeSamples || minToeClearance<0 || !(maxIdleStep<.0015 && maxOffset>.03 && maxOffset<.19 && maxStrain<.12))
        throw Error(JSON.stringify(cloth));
    if(!samples || lowest<-.005 || worstSlide>.002) throw Error(JSON.stringify({samples,lowest,worstSlide}));
    if(!(collarSlip<.0001 && Number.isFinite(jawGap) && jawGap>.003))
        throw Error(JSON.stringify({collarSlip, jawGap}));
    const detail = distance => {
        for (const person of people) person.dist=distance;
        step(1/60);
        for(const p of people) {
            const g=p.face.geometry;
            const count=g.attributes.position.count;
            const {skinWeight:w,skinIndex:j}=g.attributes;
            if(w.count!==count || j.count!==count) throw Error('Missing neck skin');
            for(let v=0;v<count;++v) {
                let total=0;
                for(let k=0;k<4;k++) {
                    const influence=w.getComponent(v,k);
                    const bone=p.face.skeleton.bones[j.getComponent(v,k)];
                    if(influence<0 || !bone) throw Error('Bad portrait weight');
                    total+=influence;
                }
                if(!(Math.abs(total-1)<1e-5)) throw Error('Unbound portrait vertex');
            }
            if(p.study) {
                const brush=g.attributes._brush, targets=g.morphAttributes.position;
                if(![brush,g.attributes.position,g.attributes.normal,g.attributes.uv].every(a=>
                    a.count===count && a.array.every(Number.isFinite))) throw Error('Invalid figure attributes');
                const regions=new Set();
                for(let i=0;i<count;i++)regions.add(brush.getZ(i));
                const expected = p.study.family.startsWith('w_') || p.study.family==='monk'
                    ? [0,1,3,4] : [0,1,3,4,5,6];
                if(!expected.every(x=>regions.has(x))) throw Error('Missing facial surface');
                if(distance<3) {
                    // Upper teeth stay in skull space. The lower arch
                    // moves as a unit with the jaw, never with a smile.
                    for (const row of [-1,-2]) {
                        if (!regions.has(row)) throw Error('Missing teeth on '+p.name);
                        for(let i=0;i<count;i++) if(brush.getZ(i)===row) {
                            const drop=targets[0].getY(i);
                            if ((row===-1 ? drop!==0 : drop>-.02) ||
                                targets.slice(1).some(a=>a.getX(i)||a.getY(i)||a.getZ(i)))
                                throw Error('Teeth detached from jaw on '+p.name);
                        }
                    }
                    const normals=g.morphAttributes.normal;
                    if(!normals || normals.length!==targets.length || !normals.every(a=>
                        a.count===count && a.array.every(Number.isFinite) && a.array.some(v=>Math.abs(v)>.001)))
                        throw Error('Missing expression normals');
                    const names=['JawOpen','BlinkLeft','BlinkRight','BrowL','BrowR','Smile'];
                    if(!g.morphTargetsRelative || targets?.length!==names.length || !names.every((name,i)=>
                        p.face.morphTargetDictionary[name]===i && targets[i].count===count &&
                        targets[i].array.every(Number.isFinite) && targets[i].array.some(v=>Math.abs(v)>.001)))
                        throw Error('Expression keys failed');
                } else if(targets?.length || g.index.count>9000) throw Error('Bad street mesh');
                continue;
            }
            if(g.morphAttributes.position[0].count!==count || g.attributes.beard.count!==count ||
               g.attributes.nape.count!==count || !g.attributes.nape.array.every(w=>w>=0 && w<=1) ||
               !g.attributes.nape.array.includes(1) ||
               !g.attributes.position.array.every(Number.isFinite) ||
               g.index.count!==p.head.index.count*(distance<3?4:1)) throw Error('Portrait detail failed');
        }
        __api.render();
        return __api.renderer.info.render.triangles;
    };
    const nearTriangles=detail(1), farTriangles=detail(12);
    for(let i=0;i<15;i++) step(1/60);
    for(const p of people) {
        if(p.drape.active || p.drape.buffer.array.some(v=>v!==0)) throw Error('Stale distant offset');
    }
    const restored=detail(1);
    for(const p of people) p.pos.z+=32;
    step(1/60);
    for(const p of people) p.pos.z-=32;
    step(.25);
    for(const p of people) {
        if(!p.drape.active || !p.drape.buffer.array.every(Number.isFinite)) throw Error('Bad reset');
    }
    // A held pose should produce identical results for the same elapsed
    // physics time, independent of the display refresh rate.
    const p=people[0], solver=p.drape;
    const held=hz=>{
        const tick=(dt,reset)=>solver.tick(dt,p.pos,p.yaw,p.scale,true,reset);
        tick(1/60,true);
        for(let j=0;j<hz;j++) tick(1/hz,false);
        return solver.buffer.array.slice();
    };
    const reference=held(60);
    for(const hz of [30,120]) {
        if(held(hz).some((v,i)=>!(Math.abs(v-reference[i])<1e-6))) throw Error('Step mismatch at '+hz);
    }
    if(farTriangles>=nearTriangles || restored!==nearTriangles) throw Error('Detail switch failed');
    // A fixed collar can still hide a collapsed throat. Sweep the gaze
    // across and above the speaker, then back below the opposite shoulder.
    const neckSweep = {minArea:1, maxArea:1, travel:0};
    __setAnim('talk');
    step(1/30);
    for(const p of people) {
        if(!p.study) continue;
        const g=p.face.geometry, {position:v,_brush:b}=g.attributes;
        // Horizontal cross-sections in bind space catch a pinched throat
        // even if every triangle survives the turn test.
        const sections = [1.45, 1.465, 1.48].map(y => {
            let back=Infinity, front=-Infinity, half=0;
            for(let k=0;k<g.index.count;k+=3) for(let j=0;j<3;j++){
                const a=g.index.getX(k+j), c=g.index.getX(k+(j+1)%3);
                if(b.getZ(a)!==0 || b.getZ(c)!==0) continue;
                if(v.getY(a)>y || v.getY(c)<=y) continue;
                const t=(y-v.getY(a))/(v.getY(c)-v.getY(a));
                const z=THREE.MathUtils.lerp(v.getZ(a),v.getZ(c),t);
                half=Math.max(half,Math.abs(THREE.MathUtils.lerp(v.getX(a),v.getX(c),t)));
                back=Math.min(back,z);
                front=Math.max(front,z);
            }
            return {depth:front-back,half,centre:(front+back)/2};
        });
        const female=p.rig.female;
        for (const s of sections) {
            if(!(s.depth>(female ? .089 : .1) && s.half>(female ? .044 : .052)
                && Math.abs(s.centre)<.009)) throw Error('Neck profile on '+p.name+JSON.stringify(sections));
        }
        if(Math.abs(p.rig.rest.Head.z-p.rig.rest.Neck.z)>.009)
            throw Error('Forward head pivot on '+p.name);
        const bind=[], posed=[], triangles=[];
        const edge=new THREE.Vector3(), area=new THREE.Vector3();
        const cross=(points,[i,j,k])=>area.subVectors(points[j],points[i])
            .cross(edge.subVectors(points[k],points[i]));
        for(let k=0;k<g.index.count;k+=3) {
            const ids=g.index.array.slice(k,k+3);
            if(!ids.every(i=>b.getZ(i)===0 && b.getX(i)===0 && v.getY(i)<1.545 && v.getY(i)>1.426)
                || !ids.some(i=>b.getY(i)>.08 && b.getY(i)<.98)) continue;
            for(const i of ids) {
                bind[i]??=new THREE.Vector3().fromBufferAttribute(v,i);
                posed[i]??=new THREE.Vector3();
            }
            const normal=cross(bind,ids).clone();
            if(normal.length()>1e-7) triangles.push({ids,normal});
        }
        if(!triangles.length) throw Error('No neck surface on '+p.name);
        const {Head,Spine2}=p.rig.bones;
        for(let f=0;f<140;f++) {
            const u=f*Math.PI/35;
            point.set(1.67*Math.sin(u),1.6+.88*Math.sin((f>70?1:2)*u-.5),.26).add(p.pos);
            p.animate(1/30,1,point);
            p.group.updateMatrixWorld(true);
            local.copy(Spine2.matrixWorld).invert();
            Head.getWorldPosition(marker).applyMatrix4(local).add(p.rig.rest.Spine2).sub(p.rig.rest.Head);
            neckSweep.travel=Math.max(neckSweep.travel,Math.abs(marker.z));
            local.multiply(p.face.matrixWorld);
            posed.forEach((q,i)=>p.face.getVertexPosition(i,q).applyMatrix4(local));
            for(const {ids,normal} of triangles) {
                const current=cross(posed,ids);
                if(current.dot(normal)<=0) throw Error('Inverted throat on '+p.name);
                const ratio=current.length()/normal.length();
                neckSweep.minArea=Math.min(neckSweep.minArea,ratio);
                neckSweep.maxArea=Math.max(neckSweep.maxArea,ratio);
            }
        }
    }
    if(!(neckSweep.minArea>.36 && neckSweep.maxArea<2 && neckSweep.travel<.01))
        throw Error('Neck sweep '+JSON.stringify(neckSweep));
    return {residents:people.length,frames,neckSweep,widths,collarSlip,jawGap,samples,lowest,worstSlide,cloth,movement,nearTriangles,farTriangles};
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
        executable_path=shutil.which("chromium"), args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"]
    )
    page = b.new_page(viewport=dict(width=1536, height=620))
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(args.url.rstrip("/") + "/npc-test.html?view=lineup&t=1" + ("&npc=b" if args.before else "&study=6" if args.guard else ""))
    page.wait_for_function("window.__done", timeout=120000)
    print(page.evaluate("({draws:__stats.calls,triangles:__stats.tris})"))
    if args.guard and not page.evaluate("__api.people[6].study?.family==='ansprand'"):
        raise RuntimeError("Sculpted guard failed to load")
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
