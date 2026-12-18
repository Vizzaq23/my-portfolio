import * as T from 'three';
import { add } from './model';

// A shallow convex screen, with a soft reflected strip that slides as the
// cabinet is inspected. Display treatment lives here, never over the HTML.
export function screenGlass(
  parent: T.Group,
  map: T.Texture,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  bulge: number,
) {
  const glass = new T.PlaneGeometry(width, height, 32, 24);
  const p = glass.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = (2 * p.getX(i)) / width,
      v = (2 * p.getY(i)) / height;
    p.setZ(i, bulge * (1 - u * u) * (1 - v * v));
  }
  glass.computeVertexNormals();
  const surface = new T.MeshBasicMaterial({ map });
  surface.onBeforeCompile = (shader) => {
    const varying = 'varying vec3 watch;\n';
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      watch=normalize((cameraPosition-(modelMatrix*vec4(position,1.)).xyz)*mat3(modelMatrix));`,
      );
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 card=2.*vMapUv-1.;
      vec2 edge=abs(card)-vec2(.902,.86);
      float border=length(max(vec2(0.),edge))+min(max(edge.x,edge.y),0.);
      float vignette=1.-.086*dot(card,card);
      float rim=smoothstep(.051,.089,border);
      float shine=card.x-.24*card.y+.16*dot(card,card)+watch.x*1.2;
      float top=pow(max(0.,card.y*.5+.5),3.);
      float strip=(1.-smoothstep(.06,.34,abs(shine+.84)))*top;
      float roll=smoothstep(-.75,.33,card.y)*smoothstep(-1.,-.72,-shine);
      outgoingLight *= vignette*1.05;
      outgoingLight += vec3(.4,.69,1.)*(.003*roll+.003*top+strip*.014);
      outgoingLight *= 1.-.84*rim;
      outgoingLight += vec3(.037,.057,.082)*pow(1.-abs(rim*2.-1.),4.)*top;
      #include <opaque_fragment>`,
      );
  };
  surface.customProgramCacheKey = () => 'cathode-glass-v1';
  return add(parent, glass, surface, x, y, z);
}
