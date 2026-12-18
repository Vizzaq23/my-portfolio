import { clamp, mix, type Pose } from './path';

// Left, right, top and bottom extents about each camera target, in units of
// viewport height × tan(vertical FOV / 2). tools/extent.cjs measures the
// exported vertices across a full cabinet turn and a complete tide cycle.
// Keeping the envelope fixed prevents the lens pumping as the user rotates.
const wide = [
  [.114, .118, .116, .144],
  [.163, .163, .127, .153],
  [.111, .133, .126, .182],
  [.175, .152, .14, .186],
  [.135, .135, .081, .085],
  [.088, .113, .104, .105],
] as const;
const tall = [
  [.098, .102, .099, .122],
  [.137, .137, .099, .128],
  [.094, .107, .114, .152],
  [.146, .136, .124, .155],
  [.109, .109, .072, .072],
  [.079, .102, .094, .094],
] as const;

export function framing(w:number, h:number, i:number, p:Pose, narrow:boolean, inspect:number, activity:number, viewing=0){
  const sizes = narrow ? tall : wide;
  const from = sizes[[0,2,3,5][i]];
  const to = sizes[i === 0 ? 1 : 4];
  const blend = i === 0 ? inspect : i === 2 ? activity : 0;
  const left = mix(mix(from[0],to[0],blend),.19,viewing);
  // The outer poster fans out past the right-hand molding.
  const right = mix(mix(from[1],to[1],blend),.206,viewing);
  const above = mix(mix(from[2],to[2],blend),.231,viewing);
  const below = mix(mix(from[3],to[3],blend),.123,viewing);
  const margin = clamp(Math.min(w,h) * .022, 6, 25);
  const top = p.top || .072*h;
  let scale:number, x:number, y:number;
  if(narrow) {
    const bottom = p.bottom ? p.bottom-6 : h*([.61,.49,.42,.53][i]-.157*inspect);
    const height = Math.max(.12*h, bottom-top);
    // The sunset sits outside the ship's bound. Leave the sail a clear rim
    // of sky at both the header and the left edge on narrow screens.
    const viewH = i===3 ? .8*height : height-2*Math.min(margin,.059*height);
    const viewW = i===3 ? .73*w : (.89+.055*viewing)*w;
    scale = Math.min(viewH/(above+below), viewW/(left+right));
    x = .5 + (left-right)*scale*.5/w;
    y = (top + .5*(height + (above-below)*scale))/h;
    if(i===3) {x=.475; y+=.017*height/h;}
  } else {
    const start = p.copyRight || w*.5;
    const end = p.foot || h*.914;
    const available = Math.max(.23*w, w-start-2*margin);
    const height = Math.max(.25*h, end-top-2*margin);
    scale = Math.min(h/Math.tan(Math.PI*(i===2 ? 15 : 23)/180),available/(left+right),height/(above+below));
    const desired = h<=550 ? .765 : w/h<1.37 ? .747 : .706;
    // Include the card pin on the right wall in the resting desk view.
    x = clamp((desired + (i===2 ? .008 : 0))*w, start+margin+scale*left, w-margin-scale*right)/w;
    y = clamp(.486*h, top+margin+scale*above, end-margin-scale*below)/h;
  }
  return {x,y,fov: 360/Math.PI * Math.atan(h/scale)};
}
