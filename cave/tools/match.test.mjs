import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Match, Hz, ballsPerGame, letters } from '../src/match.ts';
import rink from '../src/rink.json' with { type: 'json' };

// Expected values from the physical machine's controller, game.py, blob
// d4af6a80832bb5ca5f18d1eca2024b1e5b1039d2 at github.com/Vizzaq23/pinball-scoreboard.
// Use actual collisions. For boundary tests, place the ball a step before a switch.
function ticks(m, n) {
  for (let i=0; i<n; ++i) m.advance(1/Hz);
}
function until(m, condition, limit=40*Hz) {
  for (let i=0; i<limit && !condition(m); ++i) m.advance(1/Hz);
  assert.ok(condition(m), 'Timed out at ' + JSON.stringify(m.view()));
}
function plunge(n=0, m=new Match()) {
  m.input('launch',true);
  ticks(m,n);
  m.input('launch',false);
  return m;
}
function switchHit(m, x, z, vx, vz) {
  assert.equal(m.phase,'rolling');
  Object.assign(m,{x,z,vx,vz,inLane:false});
  ticks(m,1);
}

test('a quick launch works, a longer pull gives more speed, and the spring stops at the end of its travel',()=>{
  const tap=plunge(), half=plunge(138), full=plunge(276), long=plunge(1800);
  assert.ok(full.vz<half.vz && half.vz<tap.vz && tap.vz<0);
  assert.equal(full.vz,long.vz);
  assert.equal(full.pull,1);
  assert.equal(long.z,rink.start+rink.pull);
  assert.equal(half.pull,0.5);
  for(const m of [tap,half,full,long]){
    until(m,g=>!g.inLane,Hz*2);
    assert.ok(m.z<rink.dividerTop && m.x<rink.divider);
    assert.equal(m.pull,0);
  }
});

test('pausing cancels a pull without firing and freezes both the ball and score during play',()=>{
  const m=new Match();
  m.input('launch',true); ticks(m,65); m.setPaused(true);
  assert.deepEqual([m.phase,m.pull,m.z],['ready',0,rink.start]);
  m.input('launch',false); m.setPaused(false);
  plunge(90,m); ticks(m,82); m.input('left',true); ticks(m,8);
  m.setPaused(true); const before=[m.ticks,m.x,m.z,m.score,...m.lift];
  m.input('right',true); ticks(m,Hz*3);
  assert.deepEqual([m.ticks,m.x,m.z,m.score,...m.lift],before);
  assert.deepEqual(m.held,[false,false]);
  m.setPaused(false); ticks(m,35);
  assert.notEqual(m.z,before[2]); assert.deepEqual(m.lift,[0,0]);
});

test('a tap on each side can return a full shot up the ice, with one save sound per stroke',()=>{
  for(const [strength,side] of [[0,'right'],[162,'left']]){
    const m=plunge(strength);
    until(m,g=>!g.inLane && g.z>.61);
    const sounds=[];
    m.sound=cue=>sounds.push(cue);
    m.input(side,true); m.input(side,false);
    ticks(m,18);
    assert.ok(m.lift[side==='left'?0:1]>.99);
    assert.equal(m.lift[side==='left'?1:0],0);
    ticks(m,34);
    assert.ok(m.z<.1 && m.vz<0 && !m.inLane);
    assert.equal(sounds.filter(s=>s==='save').length,1);
    assert.equal(m.saves,1);
  }
});

test('a cradle is stable and letting go returns the ball to play on either side',()=>{
  for(const strength of [0,162]){
    const m=plunge(strength);
    for(const side of ['left','right'])m.input(side,true);
    ticks(m,Hz*12);
    assert.equal(m.phase,'rolling');
    assert.ok(m.z>.57 && m.z<.75 && Math.abs(m.vz)<.02);
    const score=m.score;
    ticks(m,Hz*2);
    assert.equal(m.score,score);
    m.input('left',false); m.input('right',false);
    until(m,g=>g.phase==='ready',Hz*4);
    assert.equal(m.ball,2);
  }
});

test('a 300 ms lockout is independent per pop bumper, with no extension for ignored hits',()=>{
  const m=plunge();
  const hit=i=>{
    const [x,z]=rink.pops[i];
    switchHit(m,x,z+rink.popRadius+rink.radius+.001,0,-1);
  };
  hit(0); assert.equal(m.score,500);
  hit(1); assert.equal(m.score,1000);
  ticks(m,Hz*.3-3);
  hit(0); assert.equal(m.score,1000);
  hit(0); assert.equal(m.score,1500);
});
test('targets share a 400 ms cooldown and each accepted contact counts for 100',()=>{
  const m=plunge();
  const hit=i=>{
    const [x,z]=rink.targets[i];
    switchHit(m,x+(i<2?.061:-.061),z,i<2?-1:1,0);
    // Isolate this switch from incidental bounces between pulses.
    Object.assign(m,{x:-.04,z:-.35,vx:0,vz:0});
  };
  hit(0); assert.equal(m.score,100);
  ticks(m,Hz*.4-2);
  hit(2); assert.equal(m.score,100);
  hit(1); assert.equal(m.score,200);
});

test('a goal holds for two seconds, and the seventh adds 10,000 then clears the lamps after 1.5 seconds',()=>{
  assert.equal(letters,'PIONEER');
  const m=plunge();
  for(let n=1;n<=8;n++){
    switchHit(m,rink.goal.x,rink.goal.z+.013,0,-1);
    assert.equal(m.phase,'goal');
    assert.equal(m.score,2000*n+(n>=7?10000:0));
    assert.equal(m.view().event,n===7?'jackpot':'goal');
    ticks(m,1.5*Hz-1);
    assert.equal(m.view().lit,n===8?1:n);
    ticks(m,1);
    if(n===7)assert.equal(m.view().lit,0);
    ticks(m,.5*Hz-1); assert.equal(m.phase,'goal');
    ticks(m,1); assert.equal(m.phase,'rolling');
    assert.ok(m.vz>0);
  }
});

test('two real drains end a game, a fresh serve clears the last award and replay resets the cabinet',()=>{
  assert.equal(ballsPerGame,2);
  const m=plunge();
  until(m,g=>g.phase==='drained');
  const earned=m.score;
  assert.ok(earned>0 && !m.visible);
  until(m,g=>g.phase==='ready');
  assert.deepEqual([m.ball,m.score,m.view().award,m.view().event],[2,earned,0,'']);
  plunge(0,m);
  until(m,g=>g.phase==='over');
  assert.equal(m.score,earned*2);
  assert.ok(!m.visible && !m.animated);
  m.input('launch',true); m.input('launch',false);
  assert.equal(m.phase,'over');
  const fresh=new Match();
  assert.deepEqual([fresh.phase,fresh.score,fresh.ball,fresh.goals],['ready',0,1,0]);
});

test('the same real-time inputs produce the same trajectory across refresh rates and bounded stalls',()=>{
  const atRate=rate=>{
    const m=plunge(162);
    for(let i=0;i<rate*3;i++)m.advance(1/rate);
    return [m.ticks,m.x,m.z,m.vx,m.vz,m.score,m.phase];
  };
  for(const rate of [24,30,60,75,90,120,144,240])assert.deepEqual(atRate(rate),atRate(300));
  const stalled=plunge();stalled.advance(30);
  assert.ok(stalled.ticks<=.08*Hz && stalled.z>0);
});

test('every reachable launch strength reaches the flippers and drains without input',()=>{
  for(let n=0;n<=276;n++){
    const m=plunge(n);
    until(m,g=>!g.inLane&&g.z>.52);
    until(m,g=>g.phase==='drained');
    assert.ok(Number.isFinite(m.x) && m.z<1.025 && !m.inLane);
  }
});
