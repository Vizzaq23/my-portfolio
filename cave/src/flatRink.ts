import {batTip, type Match} from './match';
import rink from './rink.json';

// The same tilted table photographed from above in Blender, without moving
// parts. The orthographic camera covers x ±.81, z -1.065 through 1.365.
export function drawRink(canvas:HTMLCanvasElement, game:Match) {
  const c=canvas.getContext('2d'); if(!c)return;
  const scale=canvas.width/1.62;
  c.setTransform(scale,0,0,scale,canvas.width*.5,1.065*scale);
  c.clearRect(-.81,-1.065,1.62,2.43);
  c.lineCap='round';
  const line=(x:number,z:number,X:number,Z:number,width:number,color:string)=>{
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,z);c.lineTo(X,Z);c.stroke();
  };
  const disc=(x:number,z:number,r:number,color:string|CanvasGradient)=>{
    c.fillStyle=color; c.beginPath(); c.arc(x,z,r,0,Math.PI*2); c.fill();
  };
  const metal=(x:number,z:number,r:number)=>{
    const g=c.createRadialGradient(x-r*.39,z-r*.44,r*.063,x,z,r);
    for(const [i,color] of ['#fff','#c9e8f8','#284064','#0c152f','#90aaca','#020618'].entries())g.addColorStop(i/5,color);
    disc(x,z,r,g);
  };
  const halo=(x:number,z:number,size:number,value:number)=>{
    if(!value) return;
    const g=c.createRadialGradient(x,z,0,x,z,size);
    g.addColorStop(0,'#ffe8ae');g.addColorStop(.4,'#ff4721');g.addColorStop(1,'#ff320300');
    c.globalAlpha=value;
    disc(x,z,size,g);c.globalAlpha=1;
  }
  if(!canvas.dataset.plate) {
    // Draw directly from the collision map until the Blender plate is ready.
    // The canvas stays playable even if the browser has no network or GPU.
    const trim='#566f8f',red='#b31936',chrome='#b1c5d8';
    const {arch,goal}=rink;
    c.fillStyle='#1b293c';c.fillRect(-.81,-1.065,1.62,2.43);
    c.fillStyle='#e1eef7'; c.fillRect(rink.left,-1.04,rink.wall-rink.left,2.02);
    for(const z of [-.46,.35])line(rink.left,z,rink.divider,z,.04,'#3f70ae');
    line(rink.left,-.064,rink.divider,-.064,.022,red);
    for(const x of [rink.left,rink.wall])line(x,-1.04,x,1.24,.045,chrome);
    line(rink.divider,rink.dividerTop,rink.divider,1.24,.026,trim);
    c.beginPath();c.ellipse(arch.x,arch.z,arch.rx,arch.rz,0,Math.PI,Math.PI*2);
    c.strokeStyle=trim;c.lineWidth=arch.wire*2;c.stroke();
    c.fillStyle=red;c.fillRect(goal.x-goal.half,goal.z-.096,2*goal.half,.105);
    c.fillStyle='#172034';c.fillRect(goal.x-goal.half+.012,goal.z-.071,2*goal.half-.024,.08);
    for(const [x,z,X,Z] of rink.returns)line(x,z,X,Z,.038,trim);
    for(const [x,z,X,Z] of rink.slings){
      line(x,z,X,Z,.09,red);line(x,z,X,Z,.035,'white');
    }
    for(const [i,[x,z]] of rink.targets.entries()){
      const k=i<2?.033:-.033;
      line(x-k,z-.054,x+k,z+.054,.042,red);
    }
    for(const [x,z] of rink.pops){
      disc(x,z+.013,rink.popRadius+.008,trim);
      disc(x,z,rink.popRadius,red);disc(x-.026,z-.04,.056,'#ee4154');
    }
  }
  const angle=-.765-game.gate*.75;
  line(rink.divider,rink.dividerTop,rink.divider+Math.cos(angle)*.18,rink.dividerTop+Math.sin(angle)*.18,.018,'#829bad');
  const z=rink.start+game.pull*rink.pull+rink.radius;
  line(rink.lane,1.15,rink.lane,z+.024,.032,'#97a8b5');
  line(rink.lane-.025,z+.016,rink.lane+.025,z+.016,.031,'#151620');
  for(const [i,[x,z]] of rink.bats.entries()){
    const [tx,tz]=batTip(i,game.screenLift(i));
    line(x+.008,z+.014,tx+.008,tz+.014,.087,'#090b204d');
    line(x,z,tx,tz,.076,'#aa5907');line(x,z-.009,tx,tz-.009,.071,'#ffbf22');
    line(x,z-.034,tx,tz-.03,.009,'#ffe89d');
    disc(x,z,.054,'#ffc32b');metal(x,z,.017);
  }
  for(const [i,[x,z]] of rink.pops.entries())halo(x,z,.23,game.hit[i]);
  for(const [i,[x,z]] of rink.targets.entries())halo(x,z,.16,game.target[i]);
  if(game.phase==='goal')halo(rink.goal.x,rink.goal.z,.204,.8);
  if(game.visible) {
    disc(game.screenX+.008,game.screenZ+.016,rink.radius,'#0b0c1e66');
    metal(game.screenX,game.screenZ,rink.radius);
  }
}
