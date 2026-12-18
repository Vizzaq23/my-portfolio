import * as T from 'three';
import { glow } from './atmosphere';
import { paint } from './model';
import { model, part } from './models';
import { drawActivity } from './activity';
import { gunzipSync } from 'three/addons/libs/fflate.module.js';
import occlusion from './models/DeskShade.gz';
import ink from './models/desk.webp';

// Broad soft reflections stay on the glazing, away from the GitHub LCD.
// Their position is driven by the viewer, including when the camera backs out.
function glazing() {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 st;
      varying vec3 sight;
      void main(){
        st=uv;
        vec4 at=modelMatrix*vec4(position,1.);
        sight=(cameraPosition-at.xyz)*mat3(modelMatrix);
        gl_Position=projectionMatrix*viewMatrix*at;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 sight;
      void main(){
        vec3 eye=normalize(sight);
        float sweep=st.x+st.y*.29-eye.x*.72;
        float light=1.-smoothstep(.016,.235,abs(sweep-.32));
        float slit=1.-smoothstep(.017,.048,abs(sweep-.51));
        vec2 rim=min(st,1.-st);
        float edge=1.-smoothstep(.0,.026,min(rim.x,rim.y));
        float shine=(light+.55*slit)*(.128-.087*st.y);
        vec3 color=mix(vec3(.21,.49,.74),vec3(.98,.63,.3),pow(1.-st.y,4.));
        gl_FragColor=vec4(color,.021+shine+.12*edge+.038*(1.-abs(eye.z)));
        #include <colorspace_fragment>
      }`,
  });
}

// The workstation and case are one static build. The screen and printed
// surfaces use Blender's UV coordinates with a top-left texture origin.
export async function terminal(parent: T.Group, flare: T.Texture) {
  const [{ scene: desk }, art] = await Promise.all([
    model('desk'), new T.TextureLoader().loadAsync(ink),
  ]);
  art.flipY = false;
  art.colorSpace = T.SRGBColorSpace;
  art.anisotropy = 4;
  const screen = paint(1024, 568, (c) => drawActivity(c, -1));
  screen.flipY = false;
  function replace(name: string, next: T.Material) {
    const mesh = part(desk, 'Desk_' + name) as T.Mesh<T.BufferGeometry, T.Material>;
    mesh.material.dispose();
    mesh.material = next;
    return mesh;
  }
  replace('GitHub', new T.MeshBasicMaterial({ map: screen }));
  replace('Portrait', new T.MeshBasicMaterial({ map: art, color: 0xc9dbf4 }));
  const printed = new T.MeshBasicMaterial({ map: art });
  printed.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 paper;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\npaper=position*5.;',
    );
    shader.fragmentShader = 'varying vec3 paper;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        // Sun-faded wanted posters, the case lights and stickers on matte black.
        if (paper.z < -.84) {
          outgoingLight *= vec3(.77,.69,.54)*(.4+.73*smoothstep(3.36,3.78,paper.y));
        } else if (paper.z > 0.) {
          outgoingLight *= vec3(.42,.44,.57);
        } else {
          outgoingLight *= vec3(1.,.95,.88)*(.54+.45*smoothstep(2.21,2.53,paper.y));
        }
        #include <opaque_fragment>`,
    );
  };
  replace('Prints', printed);
  replace('Neon', new T.MeshBasicMaterial({ vertexColors: true }));
  replace('Glazing', glazing());
  const body = part(desk,'Desk_Enamel') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
  body.material.color.setHex(0xdfdded);
  const shade = new T.DataTexture(gunzipSync(occlusion),448,208,T.RedFormat);
  shade.magFilter=T.LinearFilter;
  shade.minFilter=T.LinearMipmapLinearFilter;
  shade.generateMipmaps = true;
  shade.needsUpdate = true;
  body.material.userData.worktop = shade;
  body.material.addEventListener('dispose', () => shade.dispose());
  parent.add(desk);
  glow(parent, flare, '#589fff', -1.045, 1.508, .155, 1.55, 1.76, .061);
  glow(parent, flare, '#58dbca', .37, 1.78, .013, 2.04, 1.03, .038);
  glow(parent, flare, '#ff3fa8', .024, 1.246, .51, 1.3, .25, .11);
  let current = -1, start = -1;
  return (day: number, week: number) => {
    if (day === current && start === week) return;
    current = day;
    start = week;
    drawActivity((screen.image as HTMLCanvasElement).getContext('2d')!, day, week);
    screen.needsUpdate = true;
  };
}
