import * as T from 'three';

// Record radial distance from each ceiling opening once. The rock never moves,
// so both cameras can reuse these maps during travel without any shadow passes.
export function captureStone(renderer: T.WebGLRenderer, scene: T.Scene, sources: T.Vector3[]) {
  const distance = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 offset;
      void main(){
        vec4 p = modelMatrix * vec4(position,1.);
        offset = p.xyz-cameraPosition;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 offset;
      void main(){
        gl_FragColor=vec4(1.-length(offset)/18.,0.,0.,1.);
      }`,
  });
  const maps: T.WebGLCubeRenderTarget[] = [];
  const release = () => maps.forEach((map) => map.dispose());
  const original = scene.overrideMaterial;
  const saved = renderer.getRenderTarget();
  try {
    scene.overrideMaterial = distance;
    for (const source of sources) {
      const depth = new T.WebGLCubeRenderTarget(224, {
        generateMipmaps: false,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
        format: T.RedFormat,
      });
      maps.push(depth);
      const view = new T.CubeCamera(0.1, 18, depth);
      view.position.copy(source);
      view.update(renderer, scene);
    }
    return { textures: maps.map((map) => map.texture), release };
  } catch (error) {
    release();
    throw error;
  } finally {
    scene.overrideMaterial = original;
    renderer.setRenderTarget(saved);
    distance.dispose();
  }
}

// Small cross filter in light space. Smooth the edge in metres so the shadow
// stays attached when the camera reverses direction or moves to a closer view.
export const visibility = /* glsl */ `
uniform samplerCube caveDepth[4];
float vis(samplerCube cube, vec3 ray, float d){
  float closest=(1.-textureCube(cube,ray).r)*18.;
  return smoothstep(-.13,.036,closest-d);
}
float opening(samplerCube cube, vec3 toLight, vec3 n){
  vec3 L=-toLight+n*.058;
  float d=length(L);
  vec3 radius=vec3(.012*d,0.,0.);
  return .36*vis(cube,L,d)
       + .16*vis(cube,L+radius.xyx,d)
       + .16*vis(cube,L-radius.xyx,d)
       + .16*vis(cube,L+radius.xxy,d)
       + .16*vis(cube,L-radius.xxy,d);
}`;
