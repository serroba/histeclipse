import {
  DataTexture,
  type Data3DTexture,
  FloatType,
  Mesh,
  PlaneGeometry,
  RedFormat,
  ShaderMaterial,
} from 'three';
import { PATHS, STEPS, pathLookup, pathTable } from '../../sky/lightPaths';

// The surrounding ejecta are at nebula scale. Enlarge just the central
// region as the star disappears. Keep its spin axis aligned with the birth
// disk. Treat the viewer as distant even while zooming this illustration.
const vertexShader = `
  varying vec2 impact;
  uniform float horizon;
  void main(){
    impact=position.xy*16.;
    vec4 centre=modelViewMatrix[3];
    centre.xy+=impact*horizon;
    gl_Position=projectionMatrix*centre;
  }
`;

const fragmentShader = `
  uniform sampler2D paths;
  uniform highp sampler3D noiseMap;
  uniform float age;
  varying vec2 impact;
  const float PI=3.14159265;
  ${pathLookup}

  // A thin disk of returning gas with enough angular momentum to orbit.
  // Colour and brightness suggest temperature and Doppler shift.
  vec4 disk(vec3 at,float spin){
    float r=length(at);
    float a=atan(at.z,at.x)-7.*(age-3.5)*pow(4./r,1.5);
    vec3 p=vec3(.048*cos(a),.048*sin(a),.032*r);
    float streaks=.65*texture(noiseMap,p).r+.35*texture(noiseMap,2.4*p).r;
    float shift=sqrt(1.-1.5/r)/(1.-spin*sqrt(.5/(r*r*r)));
    float heat=shift*pow(4./r,.75);
    vec3 light=mix(vec3(1.,.32,.09),vec3(1.,.92,.75),smoothstep(.38,1.45,heat));
    float opacity=smoothstep(3.,3.7,r)*(1.-smoothstep(7.,14.,r));
    return vec4(light*(.47+streaks)*heat*1.35,opacity);
  }

  void main(){
    float b=length(impact);
    vec3 eye=normalize(cameraPosition);
    vec3 tangent=vec3(impact/max(b,1.e-6),0.)*mat3(viewMatrix);
    float spin=b*cross(eye,tangent).y;
    // Crossings of the disk plane, farthest first. The shadow itself
    // emits no light. Only foreground disk crossings can light it.
    float first=mod(atan(-eye.y,tangent.y+1.e-7),PI);
    // Unresolved higher-order images sit behind the foreground gas.
    float ring=.6*exp(-14.*abs(b-CAPTURE));
    vec4 seen=vec4(vec3(1.,.65,.28)*ring,max(ring,1.-smoothstep(CAPTURE-.05,CAPTURE+.05,b)));
    for(int k=2;k>=0;k--){
      float angle=first+float(k)*PI;
      float u=pathAt(b,angle);
      if(u>1./14. && u<1./3.){
        vec4 gas=disk((cos(angle)*eye+sin(angle)*tangent)/u,spin);
        seen.rgb=mix(seen.rgb,gas.rgb,gas.a);
        seen.a+=gas.a*(1.-seen.a);
      }
    }
    gl_FragColor=seen;
  }
`;

export function fallbackDisk(
  age: { value: number },
  noiseMap: { value: Data3DTexture },
): {
  mesh: Mesh;
  horizon: { value: number };
  dispose: () => void;
} {
  const paths = new DataTexture(pathTable(1e6), STEPS, PATHS, RedFormat, FloatType);
  paths.needsUpdate = true;
  const horizon = { value: 0 };
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { paths: { value: paths }, age, horizon, noiseMap },
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
  });
  const mesh = new Mesh(new PlaneGeometry(2, 2), material);
  mesh.renderOrder = 1;
  return {
    mesh,
    horizon,
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
      paths.dispose();
    },
  };
}
