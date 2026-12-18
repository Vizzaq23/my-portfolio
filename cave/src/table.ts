import * as T from 'three';
import { glow } from './atmosphere';
import { model, part } from './models';
import { paint } from './model';
import type { Pose } from './path';
import rink from './rink.json';
import contactMap from './ice-contact.webp';
import { batTip, letters } from './match';

// A tiny studio reflection map gives the polished ball a dark contour against
// white ice and a continuous highlight against the dark launcher and goal.
function steel() {
  const map = paint(256,256,c=>{
    const ice=c.createLinearGradient(0,0,10,256);
    const colors=['#0c1527','#8eb3ce','#20344d','#081020','#10223d','#5886b0','#f6f9ff','#b3cde8','#193559','#020615'];
    [0,.12,.22,.37,.53,.58,.61,.76,.88,1].forEach((t,i)=>ice.addColorStop(t,colors[i]));
    c.fillStyle=ice;c.fillRect(0,0,256,256);
    c.fillStyle='#f2ffff';
    c.beginPath(); c.ellipse(89,73,51,24,-.5,0,Math.PI*2); c.fill();
    c.fillStyle='#85d9ff';
    c.beginPath(); c.ellipse(205,94,10,42,-.38,0,Math.PI*2); c.fill();
    const rim=c.createRadialGradient(128,128,82,128,128,128);
    rim.addColorStop(0,'#03112f00'); rim.addColorStop(.82,'#021027c8'); rim.addColorStop(1,'#050817');
    c.fillStyle=rim; c.fillRect(0,0,256,256);
  });
  return new T.MeshMatcapMaterial({matcap:map});
}

const yAt=(z:number)=>rink.surface-z*Math.tan(rink.slope);
const normal=new T.Vector3(0,Math.cos(rink.slope),Math.sin(rink.slope));

async function contactShadows(scene:T.Group) {
  const map=await new T.TextureLoader().loadAsync(contactMap);
  map.colorSpace=T.NoColorSpace;
  const tips=new T.Vector4();
  scene.traverse(o=>{
    if (o instanceof T.Mesh && o.material.name==='Faceoff print') {
      o.material.aoMap=map;
      o.material.userData.tips=tips;
    }
  });
  const shade=paint(128,128,c=>{
    const dark=c.createRadialGradient(64,64,0,64,64,64);
    dark.addColorStop(0,'#03091cff');dark.addColorStop(.45,'#060f27ad');dark.addColorStop(1,'#05122500');
    c.fillStyle=dark;c.fillRect(0,0,128,128);
  });
  const shadow=new T.Mesh(new T.PlaneGeometry(.148,.16),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}));
  shadow.rotation.x=rink.slope-Math.PI/2;
  scene.add(shadow);
  return {shadow,tips};
}

export async function table(parent: T.Group, flare: T.Texture) {
  const {scene} = await model('pioneers');
  parent.add(scene);
  const ball=part(scene,'Steel'), piston=part(scene,'Piston'), handle=part(scene,'Plunger');
  const coil=part(scene,'Coil'), gate=part(scene,'LaneGate');
  const p0=piston.position.clone(), h0=handle.position.clone();
  const {shadow,tips}=await contactShadows(scene);
  ball.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    o.material.dispose();
    o.material=steel();
  });
  const bumpers = ['Left','Right'].map((side) => {
    const cap = part(scene, 'Pop' + side);
    const bat = part(scene, 'Bat' + side);
    const led = glow(cap, flare, '#ff3645',0,.025,.03,.60,.60,.23);
    return { cap, bat, led, rest: cap.position.y };
  });
  const targetLamps=rink.targets.map(([x,z])=>glow(scene,flare,'#ffa83d',x,yAt(z)+.12,z,.34,.34,0));
  const net=glow(scene,flare,'#ff2538',rink.goal.x,yAt(rink.goal.z)+.112,rink.goal.z,.68,.41,0);
  const laneLight=glow(scene,flare,'#83eaff',rink.lane,yAt(.81)+.038,.81,.36,.37,0);
  // Preserve the UV-mapped jumbotron from Blender. Only the score changes.
  let previous = -2, progress=-2;
  const screen = paint(640,368,()=>{});
  screen.flipY = false;
  const ctx = (screen.image as HTMLCanvasElement).getContext('2d')!;
  let back!: T.Texture<CanvasImageSource>;
  scene.traverse((node) => {
    if (!(node instanceof T.Mesh) || node.material.name !== 'Score LCD') return;
    back = node.material.map;
    node.material.dispose();
    node.material = new T.MeshBasicMaterial({map:screen});
  });
  if (!back) throw new Error('Missing jumbotron');
  const ice = glow(scene, flare, '#38dbff', -.037, 1.525, -.033, .77, .28, .045);
  const front = glow(scene,flare,'#6cd3ff',0,2.04,-.887,1.73,1.36,.09);
  const setScore = (score:number, lit=-1) => {
    if (previous === score && lit===progress) return;
    previous=score;
    progress=lit;
    ctx.fillStyle='#111c2c';
    ctx.fillRect(156,142,328,115);
    ctx.font='bold 110px Plex, Arial, sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillStyle='#fffef1';
    ctx.fillText(String(Math.max(0,score)),320,207,310);
    ctx.fillStyle='#b51930';
    ctx.fillRect(156,269,328,47);
    if(lit<0){
      ctx.fillStyle='#fffaee';
      for(let i=0;i<13;i++) {
        ctx.beginPath();ctx.arc(181+i*23,297,6,0,2*Math.PI);ctx.fill();
      }
    }else{
      ctx.font='800 38px Bricolage, sans-serif';
      for(let i=0;i<letters.length;i++){
        ctx.fillStyle=i<lit?'#ffe586':'#701426';
        ctx.fillRect(174+i*42,272,39,42);
        ctx.fillStyle=i<lit?'#32162c':'#ffddd0';
        ctx.fillText(letters[i],194+i*42,294,33);
      }
    }
    screen.needsUpdate=true;
  };
  ctx.drawImage(back.image,0,0,640,368);
  if (typeof ImageBitmap !== 'undefined' && back.image instanceof ImageBitmap) back.image.close();
  setScore(0);
  back.dispose();
  return (p:Pose) => {
    const game=p.game;
    setScore(game?.score ?? p.score,game?.lit);
    const pull=game?.pull??0;
    const z=game?.screenZ ?? rink.start, x=game?.screenX ?? rink.lane;
    const track=x>rink.divider && z>rink.dividerTop-.03 ? .024 : .002;
    ball.visible=shadow.visible=game?.visible??true;
    ball.position.set(x,yAt(z)+rink.radius+track,z);
    shadow.position.set(x+.008,yAt(z)+track+.006,z+.014);
    piston.position.copy(p0);
    piston.position.z+=pull*rink.pull;
    piston.position.y-=pull*rink.pull*Math.tan(rink.slope);
    handle.position.copy(h0);handle.position.z+=pull*rink.pull;
    coil.scale.z=1+pull*1.71;
    gate.quaternion.setFromAxisAngle(normal,.75*(game?.gate??0));
    net.material.opacity=game?.phase==='goal'?.85:0;
    laneLight.material.opacity=game?.phase==='charging'?.23+pull*.23:game?.phase==='ready'?.25:0;
    laneLight.position.set(rink.lane,yAt(z)+.048,z);
    for(const [i,t] of targetLamps.entries()) t.material.opacity=game?.target[i]??0;
    let pulse=0;
    for (const [i,{cap,bat,led,rest}] of bumpers.entries()) {
      const hit = game ? game.hit[i] : i === 0 ? p.hit : 0;
      pulse=Math.max(pulse,hit);
      cap.position.y = rest - .031*hit;
      led.material.opacity = .11 + hit * .86;
      const turn=game ? rink.bat.stroke*game.screenLift(i) : .91*p.hit;
      bat.quaternion.setFromAxisAngle(normal,(i ? -1 : 1)*turn);
      const [x,z]=batTip(i,turn/rink.bat.stroke);
      tips.setComponent(i*2,x);
      tips.setComponent(i*2+1,z);
    }
    ice.material.opacity = .045 + pulse*.28;
    front.material.opacity = .071+pulse*.16;
  };
}
