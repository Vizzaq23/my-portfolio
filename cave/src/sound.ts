import type { Cue } from './match';

// Tiny procedural cabinet sounds. Only an explicit press of the sound control
// creates an AudioContext. The context and queued notes belong to this visit.
export function cabinetSound() {
  const audio = new AudioContext();
  const bus=audio.createGain();
  bus.gain.value=.28;
  bus.connect(audio.destination);
  let count=0;
  function tone(hz:number,end:number,duration:number,gain:number,delay=0,wave:OscillatorType='sine') {
    const oscillator=audio.createOscillator(), envelope=audio.createGain(), start=audio.currentTime+delay;
    oscillator.type=wave;
    oscillator.frequency.setValueAtTime(hz,start);
    oscillator.frequency.exponentialRampToValueAtTime(end,start+duration);
    envelope.gain.setValueAtTime(.0001,start);
    envelope.gain.linearRampToValueAtTime(gain,start+.003);
    envelope.gain.exponentialRampToValueAtTime(.0001,start+duration);
    oscillator.connect(envelope).connect(bus);
    oscillator.start(start);
    oscillator.stop(start+duration+.005);
  }
  const ring=(hz:number,delay=0)=> {
    tone(hz,hz,.32,.38,delay); tone(hz*2.01,hz*2,.13,.09,delay);
  };
  function play(cue:Cue) {
    const bend=1+Math.sin(++count*2.423)*.036;
    if(cue==='rail') tone(360*bend,120,.033,.105,0,'triangle');
    if(cue==='flip'||cue==='save') {
      tone(184*bend,62,.081,.35,0,'triangle');
      tone(1110*bend,350,.028,.12,.008,'triangle');
    }
    if(cue==='launch') {
      tone(89,227,.21,.4,0,'triangle');
      tone(1320,183,.27,.18,.013);
    }
    if(cue==='target') ring(587);
    if(cue==='bumper') { tone(210,90,.16,.4); ring(count%2?880:740); }
    if(cue==='goal'||cue==='jackpot') {
      const notes=cue==='jackpot'?[392,494,587,784,988,1175,1568]:[392,494,587,784];
      notes.forEach((pitch,i)=>ring(pitch,i*.096));
    }
    if(cue==='drain') tone(270,78,.36,.4,0,'triangle');
    if(cue==='over') [523,440,392,262].forEach((pitch,i)=>ring(pitch,i*.14));
  }
  return {
    start:()=>audio.resume(), play,
    dispose:()=>{bus.disconnect(); void audio.close().catch(()=>{});},
  };
}
