import { lightChunk } from './light';

type Colour = [number, number, number];

/**
 * How each kind of light from the gas is coloured, the way the telescope's own picture assigns a
 * colour to each filter, so the model and the picture speak the same language.
 *
 * - hydrogen: recombination light of ionised gas (Hα with the bluer Balmer lines, magenta-pink to
 *   the eye; Paschen and Brackett lines in the near infrared), as bright as the density squared.
 * - oxygen: doubly ionised oxygen, [O III], which needs the hardest photons: gas near the stars.
 * - front: the ionisation front, where the starlight is used up: [S II] and [N II] and bright Hα
 *   rims in visible light; in the infrared, the warm skin of dust and its PAH glow.
 * - dust: the albedo of dust grains times the colour of the stars: dust scatters the starlight
 *   that reaches it in proportion to how strongly it dims each colour, so lit faces are bluish,
 *   as reflection nebulae are, and deeper layers, lit by already reddened light, turn brown.
 * - redden: how strongly dust dims each channel. Shorter wavelengths are dimmed more: in visible
 *   light, A(R):A(G):A(B) ≈ 0.57:0.76:1 for the Milky Way's dust (Cardelli et al. 1989); across
 *   Webb's near-infrared filters the fall is steeper and dust is far more transparent.
 */
interface Palette {
  hydrogen: Colour;
  oxygen: Colour;
  front: Colour;
  dust: Colour;
  redden: Colour;
  /** Overall dust opacity relative to visible light. */
  opacity: number;
  /** Strength of the ionised gas's lines against the fronts and the dust. */
  lines: number;
}

export const palettes: Record<'visible' | 'infrared', Palette> = {
  visible: {
    hydrogen: [1, 0.3, 0.6],
    oxygen: [0.25, 0.82, 0.9],
    front: [1, 0.5, 0.24],
    dust: [0.55, 0.58, 0.62],
    redden: [0.57, 0.76, 1],
    opacity: 1,
    lines: 1,
  },
  infrared: {
    hydrogen: [0.36, 0.52, 1],
    oxygen: [0.62, 0.78, 1],
    front: [1, 0.74, 0.5],
    dust: [0.45, 0.47, 0.5],
    redden: [0.3, 0.55, 1],
    opacity: 0.75,
    lines: 1,
  },
};

const vec3 = ([r, g, b]: Colour) => `vec3(${r.toFixed(3)},${g.toFixed(3)},${b.toFixed(3)})`;

export const vertexShader = `
varying vec3 place;
void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  place=world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;

// Turbulence for structure finer than the grid, and the column of gas towards the stars.
const helpers = `
float noise(vec3 p){return texture(noiseMap,p).r;}
float ridged(vec3 p){return 1.-abs(2.*noise(p)-1.);}
// Structure finer than the grid holds: turbulence, not observation; finer octaves near the eye.
float turbulence(vec3 p,float fine){
  float v=.5*noise(p)+.25*noise(p*2.03+.31)+.125*ridged(p*4.11+.17);
  float total=.875;
  if(fine>0.){
    v+=fine*(.09*ridged(p*8.3+.7)+.06*ridged(p*17.1+.43)+.04*ridged(p*35.7+.11));
    total+=fine*.19;
  }
  // Sums of noise crowd round a half; stretch them back out.
  return clamp((v/total-.5)*2.6+.5,0.,1.);
}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 at(vec3 p,vec3 extent){return (p-lo)/extent;}
// Between here and the stars, a few taps further apart the further they go, so near walls and
// distant pillars both cast shadows: x, the dust (density), which dims starlight; y, the
// recombinations (density squared), which use up the ionising ultraviolet (Strömgren).
vec2 column(vec3 p,vec3 extent,float voxel){
  vec3 l=toLight(p)*voxel;
  vec4 g=vec4(texture(gas,at(p+l*1.5,extent)).a,texture(gas,at(p+l*4.,extent)).a,
    texture(gas,at(p+l*9.,extent)).a,texture(gas,at(p+l*20.,extent)).a);
  vec4 n=g*g,w=vec4(1.5,2.5,5.,11.)*voxel*DENSITY;
  return vec2(dot(n,w),dot(n*n,w));
}
`;

// The march itself: see fragmentShader.
const march = `void main(){
  vec3 eye=cameraPosition;
  vec3 ray=normalize(place-eye);
  vec3 inv=1./ray;
  vec3 t0=(lo-eye)*inv,t1=(hi-eye)*inv;
  vec3 near3=min(t0,t1),far3=max(t0,t1);
  float near=max(max(max(near3.x,near3.y),near3.z),0.);
  float far=min(min(far3.x,far3.y),far3.z);
  if(cut){
    if(ray.z>0.) far=min(far,-eye.z/ray.z);
    else if(eye.z>0.) near=max(near,ray.z<0. ? -eye.z/ray.z : far);
  }
  if(far<=near) discard;
  vec3 extent=hi-lo;
  float voxel=max(extent.x,max(extent.y,extent.z))/VOXELS;
  float stride=max(voxel*.8,(far-near)/steps);
  float s=near+stride*hash(gl_FragCoord.xy);
  vec3 light=vec3(0.);
  vec3 clear=vec3(1.);
  for(int i=0;i<160;i++){
    if(float(i)>=steps*1.6||s>far||max(clear.r,max(clear.g,clear.b))<.015) break;
    vec3 p=eye+ray*s;
    float g=texture(gas,at(p,extent)).a;
    // Short steps through dense gas: a column's skin is crossed in a step or two, and long ones
    // would land each pixel's ray at a different depth of it, as grain.
    float pace=stride*mix(1.,.3,smoothstep(.15,.5,g));
    if(g>.02){
      float n=turbulence(p*.55,1.-smoothstep(.2,1.6,s));
      // Turbulence frays thin gas and gives dense gas its knots and hollows; cores stay whole
      // however they are turned. The grid holds the square root of density (grid), so square it.
      float shape=min(1.,g*(.5+n)*smoothstep(0.,.3,g-(1.-n)*.6*(1.-g)));
      float rho=shape*shape;
      if(rho>0.){
        #ifdef HH47
          // Lit by its own shocks: ionised throughout, with the strong [S II] of shocked gas.
          float x=1.,warm=.7,ionising=0.,tau=0.;
        #else
          vec2 path=column(p,extent,voxel);
          float tau=path.x;
          // Ionised while the stars' ultraviolet outlasts the recombinations on the way: thin gas
          // all through, dense gas only on its skin. Visible starlight reaches deeper.
          float x=exp(-UV*path.y/reach(p)),warm=4.*x*(1.-x),ionising=reach(p)*x/(rho+.05);
        #endif
        // Recombination needs an electron and an ion: as bright as the density squared.
        float ion=rho*rho*x;
        float oxygen=ion*smoothstep(.4,2.5,ionising);
        vec3 emit=(HYDROGEN*(ion-oxygen)+OXYGEN*oxygen)*LINES+FRONT*rho*rho*warm*.7;
        #ifndef HH47
          // Dust scatters the starlight that gets through: more of the colours it dims more.
          emit+=DUST*REDDEN*rho*exp(-tau*REDDEN);
        #endif
        vec3 dim=exp(-rho*pace*DENSITY*REDDEN);
        light+=clear*sqrt(dim)*emit*pace*DENSITY*BRIGHT;
        clear*=dim;
      }
    }
    s+=pace;
  }
  // Fronts seen face on add up past white: roll the brightest off gently and keep their hue.
  light/=1.+.6*max(light.r,max(light.g,light.b));
  // Face on, the telescope's picture is the observation and leads (projection.ts); the model
  // takes over as the view turns, rising faster than the picture fades so nothing thins between.
  float shown=1.-.75*smoothstep(.9,1.,viewMatrix[2][2]);
  float covered=1.-dot(clear,vec3(.3,.4,.3));
  gl_FragColor=vec4(light,covered)*shown;
}`;

/**
 * March through the grid from the eye. At each step: how much gas lies between here and the
 * stars decides whether the gas is ionised (glowing in its lines), at the ionisation front, or
 * neutral dust in shadow; then the gas in front of it dims and reddens that light on its way to
 * the eye. Nothing moves: the time these nebulae change over is thousands of years.
 */
export function fragmentShader(palette: Palette): string {
  return `
precision highp sampler3D;
uniform sampler3D gas;
uniform sampler3D noiseMap;
uniform vec3 lo;
uniform vec3 hi;
uniform vec3 source;
uniform float steps;
uniform bool cut;
varying vec3 place;
const vec3 HYDROGEN=${vec3(palette.hydrogen)};
const vec3 OXYGEN=${vec3(palette.oxygen)};
const vec3 FRONT=${vec3(palette.front)};
const vec3 DUST=${vec3(palette.dust)};
const float LINES=${palette.lines.toFixed(2)};
const vec3 REDDEN=${vec3(palette.redden)}*${palette.opacity.toFixed(3)};
${lightChunk}
${helpers}${march}`;
}
