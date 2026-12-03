export type CameraAxis={position:number;velocity:number};

/** Exact critically damped spring: starts and stops gently without overshoot.
 * Keep fractional positions here; browser scroll offsets may round to pixels. */
export function cameraStep(state:CameraAxis,target:number,seconds:number,max:number,reduced=false):CameraAxis {
  target=Math.max(0,Math.min(max,target));
  if(reduced)return {position:target,velocity:0};
  const dt=Math.max(0,Math.min(.05,seconds)),rate=8;
  const offset=state.position-target,impulse=state.velocity+rate*offset,decay=Math.exp(-rate*dt);
  const position=target+(offset+impulse*dt)*decay;
  const velocity=(state.velocity-rate*impulse*dt)*decay;
  if(position<0||position>max)return {position:Math.max(0,Math.min(max,position)),velocity:0};
  if(Math.abs(position-target)<.05&&Math.abs(velocity)<.1)return {position:target,velocity:0};
  return {position,velocity};
}

export function cameraOverflow(offset:number,deadzone:number){
  return Math.sign(offset)*Math.max(0,Math.abs(offset)-deadzone);
}
