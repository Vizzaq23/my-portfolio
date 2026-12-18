import * as T from 'three';
import { dice, spring } from './geology';

export function basin(i: number) {
  const light = spring(i);
  return new T.Vector3(light.x + (i === 0 ? 1.13 : .35), 0, light.z - .16);
}

// A short rock chute at the lip splits a fall into separate threads. Each
// strand stretches as it accelerates. The curve is in world space, so the
// edges and the inset streams separate when viewed from the side.
export function waterfall(scene:T.Scene, i:number, grain:T.Texture, clock:{value:number}) {
  const pos=basin(i);
  const rng=dice(337+i);
  const columns:number[]=[], uv:number[]=[], cells:number[]=[], phase:number[]=[];
  for(let strand=0; strand<6; strand++){
    const width = strand===0 ? .246 : .045+.096*rng();
    const offset = strand===0 ? 0 : (strand%2 ? -1 : 1) * (.095+.21*rng());
    const arc = .13+.24*rng(), depth = (rng()-.5)*.30;
    const first=columns.length/3;
    for(let j=0;j<=34;j++){
      const u=j/34, y=6.92*(1-u*u);
      const mist=1-T.MathUtils.smoothstep(y,0,.27);
      for(let k=0;k<3;k++){
        const v=k-1;
        columns.push(offset*(.4+.6*u) + arc*(1.-u) + width*v*(.85-.42*u+mist*.96),
          y-.041, depth+.077*(.5-Math.abs(v))-.66*(1.-u));
        uv.push(k*.5,u);phase.push(strand);
        const m=first+j*3+k;
        if (j&&k) cells.push(m-4,m-3,m,m,m-1,m-4);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(columns,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('thread',new T.Float32BufferAttribute(phase,1));
  g.setIndex(cells);
  const fall=new T.Mesh(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{clock,grain:{value:grain}, tint:{value:new T.Color(i===0?'#74dafa':'#72dace')}},
    vertexShader:`
      uniform float clock;
      attribute float thread;
      varying vec3 f;
      varying float dist;
      void main(){
        f=vec3(uv,thread);
        vec3 p=position;
        p.x+=(.021*sin(13.*uv.y+thread-clock*2.)+.012*sin(23.*uv.y+thread*1.6-clock*3.1))*uv.y;
        p.z+=.022*cos(9.*uv.y+thread*.94-clock*1.9)*uv.y;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        dist=length(eye.xyz);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform float clock;
      uniform vec3 tint;
      uniform sampler2D grain;
      varying vec3 f;
      varying float dist;
      void main(){
        float t=clock*.82;
        float x=f.x+.027*sin(13.*f.y+f.z*63.-2.*t);
        float run=f.y-t*(.97+.05*sin(f.z*2.1));
        float column=f.z*.173+x*.271;
        float streak=texture2D(grain,vec2(column,run*.196)).r;
        float water=texture2D(grain,vec2(x*.56,run*.31)+streak*.065).r;
        float width=1.-smoothstep(.112,.516,abs(x-.5)+.13*(water-.5));
        float foam=pow(f.y,82.);
        float a=(.058+.41*smoothstep(.37,.79,water*.4+streak*.6)+.23*foam)*width;
        a*=smoothstep(.09,.33,f.y)*smoothstep(.61,1.82,dist)*(1.-smoothstep(11.,18.,dist));
        gl_FragColor=vec4(mix(tint,vec3(.91,.98,1.),foam*.58+.53*water),a*.76);
        #include <colorspace_fragment>
      }`,
  }));
  fall.position.copy(pos);
  scene.add(fall);
  // Ballistic splash trails share the impact point and stop with the scene.
  const origin=[];
  for(let j=0;j<92;j++) origin.push(rng()*6.283,.17+rng()**2*.42,rng());
  const drops = new T.BufferGeometry();
  drops.setAttribute('position',new T.Float32BufferAttribute(origin,3));
  const flecks=new T.Points(drops,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{clock},
    vertexShader:`
      uniform float clock;
      varying float alpha;
      void main(){
        float t=fract(clock*(1.34+.27*position.y)+position.z);
        float r=position.y*(.26+t);
        vec3 p=vec3(r*cos(position.x),t*(1.-t)*position.y*1.85,r*sin(position.x));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        alpha=sin(t*3.141593)*(1.-smoothstep(8.,14.,length(eye.xyz)));
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(17./max(.1,-eye.z),1.,6.);
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){gl_FragColor=vec4(.48,.86,1.,alpha*.48*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));}`,
  }));
  flecks.position.copy(pos);
  flecks.geometry.boundingSphere=new T.Sphere(new T.Vector3(),1);
  scene.add(flecks);
}
