export type PixelWake = {
  x:number; y:number; homeX:number; homeY:number;
  vx:number; vy:number; weight:number; weightVelocity:number;
};

/** Small, damped spring wake. Fixed-size substeps stay stable after slow frames. */
export function stepPixelWake(wake:PixelWake,seconds:number):void {
  const duration=Math.max(0,Math.min(seconds,.06));
  const steps=Math.max(1,Math.ceil(duration*120)),dt=duration/steps;
  for(let i=0;i<steps;i++){
    wake.vx+=(-90*(wake.x-wake.homeX)-14*wake.vx)*dt;
    wake.vy+=(-90*(wake.y-wake.homeY)-14*wake.vy)*dt;
    wake.x+=wake.vx*dt;wake.y+=wake.vy*dt;
    wake.weightVelocity+=(-70*wake.weight-12*wake.weightVelocity)*dt;
    wake.weight+=wake.weightVelocity*dt;
  }
}
