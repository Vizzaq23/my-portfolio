import board from './rink.json' with {type: 'json'};
import { bumperDelay, bumperValue } from './bumper.ts';

// Cabinet space. X is right, Z is down the tilted ice. Time is in seconds.
// All switches use integer ticks so equality at a cooldown boundary is exact.
export const Hz = 300;
const dt = 1 / Hz;
const { radius: R, arch, goal, bat } = board;
const batLength = Math.hypot(bat.dx, bat.dz);
const restAngle = Math.atan2(bat.dz, bat.dx);
const limit = (x: number, lo=0, hi=1) => Math.min(hi, Math.max(lo,x));
const arc = Array.from({length:arch.steps + 1}, (_,j) => {
  const angle = j * Math.PI / arch.steps;
  return [arch.x + arch.rx * Math.cos(angle), arch.z - arch.rz * Math.sin(angle)];
});
export const letters = 'PIONEER';
export const ballsPerGame = 2;
export type Phase = 'ready' | 'charging' | 'rolling' | 'goal' | 'drained' | 'over';
export type Control = 'left' | 'right' | 'launch';
export type Cue = 'flip' | 'launch' | 'rail' | 'save' | 'bumper' | 'target' | 'goal' | 'jackpot' | 'drain' | 'over';
export type Readout = {
  phase: Phase; score: number; ball: number; goals: number; lit: number; paused: boolean;
  award: number; event: Cue | ''; sequence: number;
};

export function batTip(i: number, lift: number) {
  const [x,z] = board.bats[i];
  const a = restAngle - bat.stroke * lift;
  return [x+(i ? -1 : 1)*batLength*Math.cos(a), z+batLength*Math.sin(a)];
}

// Physics, score and cabinet pose are a single clock, even in the 2D fallback.
// React subscribes only to switches, scoring and mode changes.
export class Match {
  phase: Phase = 'ready';
  paused = false;
  score = 0;
  ball = 1;
  goals = 0;
  x = board.lane;
  z = board.start;
  vx = 0;
  vz = 0;
  pull = 0;
  lift = [0,0];
  hit = [0,0];
  target = [0,0,0,0];
  sling = [0,0];
  held = [false,false];
  inLane = true;
  ticks = 0;
  saves = 0;
  private rising = [false,false];
  private savedStroke = [false,false];
  private resetLamps = 0;
  lit = 0;
  private until = 0;
  private residual = 0;
  private lastPop = [-Infinity,-Infinity];
  private lastTarget = -Infinity;
  private lastNoise = -Infinity;
  private lastKick = [-Infinity,-Infinity];
  gate = 0;
  private chargeTicks = 0;
  private sequence = 0;
  private award = 0;
  private event: Cue | '' = '';
  private posX = this.x;
  private posZ = this.z;
  private lastLift = [0,0];
  private quietTicks = 0;
  private anchorX = 0;
  private anchorZ = 0;
  onChange?: (value:Readout)=>void;
  sound?: (cue:Cue)=>void;
  onFrame?: (game:Match)=>void;
  view() : Readout {
    return {phase:this.phase,score:this.score,ball:this.ball,goals:this.goals,lit:this.lit,
      paused:this.paused,award:this.award,event:this.event,sequence:this.sequence};
  }
  private publish() { this.onChange?.(this.view()); }
  private points(cue:Cue, amount:number) {
    this.score += amount;
    this.award = amount;
    this.event = cue;
    this.sequence++;
    this.sound?.(cue);
    this.publish();
  }
  get visible() { return this.phase!=='drained' && this.phase!=='over'; }
  get animated() {
    return !this.paused && this.phase!=='over' && (this.phase!=='ready' ||
      this.lift.some(Boolean) || this.rising.some(Boolean));
  }
  get screenX() { return this.posX+(this.x-this.posX)*this.residual; }
  get screenZ() { return this.posZ+(this.z-this.posZ)*this.residual; }
  screenLift(i:number) { return this.lastLift[i]+(this.lift[i]-this.lastLift[i])*this.residual; }
  get charge() { return this.phase==='charging' ? limit(this.chargeTicks/(Hz*.92)) : 0; }

  setPaused(paused:boolean) {
    if (this.paused===paused || this.phase==='over') return;
    this.paused=paused;
    this.releaseAll();
    this.publish();
  }
  releaseAll() {
    this.held.fill(false);
    this.rising.fill(false);
    this.cancelLaunch();
  }
  cancelLaunch() {
    if(this.phase!=='charging') return;
    this.phase='ready';
    this.pull=this.chargeTicks=0;
    this.z=this.posZ=board.start;
    this.publish();
  }
  input(key:Control, down:boolean) {
    if(this.paused || this.phase==='over') return;
    if(key!=='launch') {
      const i=key==='left' ? 0 : 1;
      if(down && !this.held[i]) {
        // A quick tap still completes the solenoid's upstroke.
        if(!this.rising[i]) this.savedStroke[i]=false;
        this.rising[i]=true;
        this.sound?.('flip');
      }
      this.held[i]=down;
      return;
    }
    if(down && this.phase==='ready') {
      this.chargeTicks=0;
      this.phase='charging';
      this.publish();
    } else if(!down && this.phase==='charging') {
      const power=this.charge;
      this.phase='rolling';
      this.gate=0;
      this.vz=-(3.555 + power*1.68);
      this.vx=0;
      this.sound?.('launch');
      this.publish();
    }
  }
  private serve() {
    this.phase='ready';
    this.event='';
    this.award=0;
    this.gate=0;
    this.x=this.posX=board.lane;
    this.z=this.posZ=board.start;
    this.vx=this.vz=this.pull=this.chargeTicks=this.quietTicks=0;
    this.inLane=true;
    this.hit.fill(0);
    this.sling.fill(0);
    this.target.fill(0);
    this.publish();
  }
  // Advance in small fixed steps. At 6 units/s a step covers 0.020, under half a radius.
  advance(seconds:number) {
    if(this.paused || this.phase==='over') return;
    this.residual+=limit(seconds,0,.08)*Hz;
    while(this.residual>=1-1e-9) {
      this.residual=Math.max(0,this.residual-1);
      this.posX=this.x; this.posZ=this.z;
      this.lastLift[0]=this.lift[0]; this.lastLift[1]=this.lift[1];
      this.step();
    }
    this.onFrame?.(this);
  }
  private step() {
    if(this.phase==='over') return;
    this.ticks++;
    if(this.resetLamps && this.ticks>=this.resetLamps) {
      this.lit=0;
      this.resetLamps=0;
      this.publish();
    }
    for(let i=0;i<2;i++) {
      const up=this.held[i]||this.rising[i];
      this.lift[i]=limit(this.lift[i]+(up ? 1/18 : -1/28));
      if(this.lift[i]===1) this.rising[i]=false;
      this.hit[i]=Math.max(0,this.hit[i]-dt*5.7);
      this.sling[i]=Math.max(0,this.sling[i]-dt*6);
    }
    for(let i=0;i<4;i++) this.target[i]=Math.max(0,this.target[i]-dt*4);
    if(this.phase==='ready') return;
    if(this.phase==='charging') {
      this.chargeTicks++;
      this.pull=this.charge;
      this.z=board.start+board.pull*this.pull;
      return;
    }
    if(this.phase==='drained') {
      if(this.ticks>=this.until) {
        if(this.ball===ballsPerGame) {
          this.phase='over';
          this.sound?.('over');
          this.publish();
        } else { this.ball++; this.serve(); }
      }
      return;
    }
    if(this.phase==='goal') {
      if(this.ticks<this.until) return;
      this.phase='rolling';
      this.vx=this.goals%2 ? 1.06 : -1.06;
      this.vz=2.52;
      this.publish();
    }
    this.pull=Math.max(0,this.pull-dt*19);
    this.gate=Math.max(0,this.gate-dt*8);
    this.vx*=1-.119*dt;
    this.vz=(this.vz+2.72*dt)*(1-.119*dt);
    this.x+=this.vx*dt; this.z+=this.vz*dt;
    this.walls();
    if (this.phase!=='rolling') return;
    this.bumpers();
    for(let i=0;i<2;i++) this.flipper(i);
    const speed=Math.hypot(this.vx,this.vz);
    if(speed>6) { this.vx*=6/speed; this.vz*=6/speed; }
    if(this.z>.999 && !this.inLane) {
      this.phase='drained';
      this.until=this.ticks+Math.round(.77*Hz);
      this.sound?.('drain');
      this.publish();
      return;
    }
    // A wedged ball can trigger a real machine's search. Give it a small impulse,
    // without points or a teleport. A deliberate cradle should stay put.
    if(Math.hypot(this.x-this.anchorX,this.z-this.anchorZ)>.053 || (this.z>.57 && this.held.some(Boolean))) {
      this.quietTicks=0; this.anchorX=this.x; this.anchorZ=this.z;
    } else if(++this.quietTicks>Hz*1.55) {
      this.vx=this.x<-.06 ? 1.38 : -1.38;
      this.vz=-1.37; this.quietTicks=0;
    }
  }
  private railNoise(strength:number) {
    if(strength>1.05 && this.ticks-this.lastNoise>.08*Hz) {
      this.lastNoise=this.ticks; this.sound?.('rail');
    }
  }
  // Resolve against a circle, rubber post, or nearest point on a rail.
  // No impulse when already separating, even if position needs correction.
  private circle(x:number,z:number,r:number,bounce:number,kick=0) {
    const dx=this.x-x, dz=this.z-z, d2=dx*dx+dz*dz;
    if(d2>=(R+r)**2 || d2<1e-14) return 0;
    const d=Math.sqrt(d2), nx=dx/d, nz=dz/d;
    this.x=x+nx*(R+r); this.z=z+nz*(R+r);
    const approach=-(this.vx*nx+this.vz*nz);
    if(approach<=0) return 0;
    const impulse=approach+Math.max(approach*bounce,kick);
    this.vx+=nx*impulse; this.vz+=nz*impulse;
    return approach;
  }
  private rail(ax:number,az:number,bx:number,bz:number,r:number,bounce=.64,kick=0) {
    const dx=bx-ax,dz=bz-az;
    const f=limit(((this.x-ax)*dx+(this.z-az)*dz)/(dx*dx+dz*dz));
    return this.circle(ax+dx*f,az+dz*f,r,bounce,kick);
  }
  private walls() {
    const xMin=board.left+R, xMax=board.wall-R;
    if(this.x<xMin || this.x>xMax) {
      this.x=limit(this.x,xMin,xMax);
      this.railNoise(Math.abs(this.vx));
      this.vx=Math.abs(this.vx)*(this.x===xMin ? .68 : -.68);
    }
    if(this.z<arch.z+R+arch.wire) {
      for(let i=1;i<arc.length;i++) {
        const [ax,az]=arc[i-1], [bx,bz]=arc[i];
        if(this.x<bx-R-arch.wire || this.x>ax+R+arch.wire) continue;
        this.railNoise(this.rail(ax,az,bx,bz,arch.wire,.55));
      }
      for(const side of [-1,1]){
        const post=goal.x+side*goal.half;
        this.railNoise(this.rail(post,goal.z,post+side*.09,goal.z-.101,.012,.73));
      }
      if(this.z<goal.z+.012 && Math.abs(this.x-goal.x)<goal.half-.01 && this.vz<0) {
        this.phase='goal';
        this.until=this.ticks+2*Hz;
        this.vx=this.vz=0;
        this.goals++;
        const jackpot=++this.lit===letters.length;
        // The physical scoreboard clears the bulbs before ejecting the ball.
        if(jackpot) this.resetLamps=this.ticks+1.5*Hz;
        this.points(jackpot?'jackpot':'goal',2000+(jackpot ? 10000 : 0));
        return;
      }
    }
    if(this.inLane && this.z<board.dividerTop+.09) this.gate=1;
    if(this.inLane && this.z<board.dividerTop && this.x<board.divider-R) this.inLane=false;
    if(this.inLane) {
      this.rail(board.divider,board.dividerTop,board.divider,1.25,.012,.65);
      // A short plunge which rolls back into the trough can be shot again.
      if(this.z>board.start && this.vz>0 && this.x>board.divider) {
        this.serve();
      }
      return;
    }
    // The spring gate closes behind the plunge. Its slope feeds the ball back
    // to the targets instead of letting it fall down the shooter lane.
    this.railNoise(this.rail(board.divider,board.dividerTop,board.divider,1.25,.012,.69));
    this.railNoise(this.rail(board.divider,board.dividerTop,board.wall,board.dividerTop-.125,.009,.54));
    for(const [ax,az,bx,bz] of board.returns)
      this.railNoise(this.rail(ax,az,bx,bz,.019,.48));
  }
  private bumpers() {
    if(this.inLane) return;
    for(let i=0;i<2;i++) {
      const [x,z]=board.pops[i];
      if(this.circle(x,z,board.popRadius,.83,2.69)>0) {
        this.hit[i]=1;
        if(this.ticks-this.lastPop[i]>=bumperDelay*Hz/1000) {
          this.lastPop[i]=this.ticks;
          this.points('bumper',bumperValue);
        }
      }
      const [ax,az,bx,bz]=board.slings[i];
      const inner=(i ? -1 : 1)*((this.x-ax)*(bz-az)-(this.z-az)*(bx-ax))>0;
      const hot=inner && this.ticks-this.lastKick[i]>.14*Hz;
      if(this.rail(ax,az,bx,bz,.045,inner ? .82 : .43,hot ? 1.93 : 0)>0 && hot) {
        this.lastKick[i]=this.ticks;
        this.sling[i]=1; this.railNoise(2);
      }
    }
    for(let i=0;i<4;i++) {
      const [x,z]=board.targets[i];
      const slope=i<2 ? .033 : -.033;
      if(this.rail(x-slope,z-.054,x+slope,z+.054,.022,.86)>.04 && this.ticks-this.lastTarget>=.4*Hz) {
        this.lastTarget=this.ticks;
        this.target[i]=1;
        this.points('target',100);
      }
    }
  }
  private flipper(i:number) {
    if(this.z<.48 || this.z>.99 || this.inLane) return;
    const [x,z]=board.bats[i];
    const [tx,tz]=batTip(i,this.lift[i]);
    const dx=tx-x,dz=tz-z;
    const f=limit(((this.x-x)*dx+(this.z-z)*dz)/(batLength*batLength));
    const r=bat.heel+(bat.tip-bat.heel)*f;
    const ax=x+f*dx, az=z+f*dz;
    const dist=Math.hypot(this.x-ax,this.z-az);
    if(dist>=R+r || dist<1e-9) return;
    const nx=(this.x-ax)/dist,nz=(this.z-az)/dist;
    this.x=ax+nx*(R+r); this.z=az+nz*(R+r);
    // The surface has angular velocity. A held bat supports the ball,
    // the tip of a moving one makes a much stronger shot than its heel.
    const omega=(i?1:-1)*bat.stroke*(this.lift[i]-this.lastLift[i])*Hz;
    const speed=omega*((ax-x)*nz-(az-z)*nx);
    const closing=speed-this.vx*nx-this.vz*nz;
    if(closing<=0) return;
    const bounce=closing<.24 ? 0 : (speed>.25 ? .67 : .32);
    const impulse=(1+bounce)*closing;
    this.vx+=nx*impulse; this.vz+=nz*impulse;
    if(speed>.32 && nz<0) {
      // The solver can make contact on consecutive ticks of one upward stroke.
      if(this.savedStroke[i]) return;
      this.savedStroke[i]=true;
      this.saves++;
      this.sound?.('save');
    } else this.railNoise(closing);
  }
}
