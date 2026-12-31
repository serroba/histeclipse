import { backgroundCount } from './cloud';
import { bowCount, jetCount, outerCount, ringCount } from './outflows';

// The time coordinate t is a chapter index. Only the illustration uses these
// staged changes of scale and pace. No photograph is projected onto moving gas.
const common = `
uniform float t, pixels;
uniform vec3 source;
varying vec3 light;
varying float star;
const vec3 gold=vec3(1.,.46,.16), ice=vec3(.25,.64,1.);
const float tau=6.2831853;
void emitPoint(vec3 p, float size, vec3 flux){
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  float w=size*pixels/max(.05,-eye.z);
  gl_PointSize=clamp(w,1.5,256.);
  light=flux*min(1.,w*w/(gl_PointSize*gl_PointSize))*smoothstep(.04,.18,-eye.z);
  star=0.;
}
void sun(vec3 p, float size, vec3 flux){
  emitPoint(p,size,flux);
  star=1.;
}
`;

export const glow = `
varying vec3 light;
varying float star;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=dot(p,p);
  float falloff=max(0.,1.-r);
  float a=falloff*falloff;
  if(star>.5){
    float rays=exp(-70.*min(abs(p.x),abs(p.y)));
    a=falloff*(exp(-220.*r)+.23*exp(-31.*r)+.035*falloff+.12*rays);
  }
  gl_FragColor=vec4(light*a,0.);
}`;

// Positions for the close-up are independent random triples in [0,1).
// Inner material settles first. Rotation is differential, faster at small
// radii. The two lobes are perpendicular to the disk and overlap accretion.
const birth = `
  float u=position.x, v=position.y, w=position.z;
  float core=smoothstep(.65,1.75,t);
  float clear=smoothstep(2.65,4.,t);
  if(gl_VertexID==0){
    sun(vec3(0.),.3+.56*core+clear*.4,mix(gold,vec3(1.,.88,.69),clear)*core*4.);
  }else if(gl_VertexID<8000){
    float d=t-1.45-1.1*u;
    float h=max(0.,d)*(.49+.05*v);
    float r=(.009+.046*h)*sqrt(v);
    float pulse=pow(.5+.5*cos(25.*u),3.);
    vec3 p=vec3(r*cos(tau*w),h*(gl_VertexID%2==0?1.:-1.),r*sin(tau*w));
    emitPoint(p,.025,mix(ice,gold,pulse)*(.008+.12*pulse)*smoothstep(0.,.12,d)*(1.-clear));
  }else{
    float settle=smoothstep(.12*u,1.+u,t);
    float r=.06+.87*sqrt(u);
    float a=tau*v+.3*t+t*settle*.52/pow(r+.14,1.5);
    float band=sin(3.*a+6.*r-1.4*t);
    float z=(w-.5)*sqrt(1.-u)*mix(1.45,.072,settle);
    r*=mix(1.,.65,settle)*(1.-.54*smoothstep(1.,3.8,t)*(1.-u));
    r+=.035*band+.022*sin(11.*a+17.*u);
    vec3 p=vec3(r*cos(a),z+.025*sin(3.*a+9.*r),r*sin(a));
    vec3 col=mix(vec3(.27,.38,.84),gold,.5+.44*band);
    float gain=(.013+.045*settle)*(.65+.35*sin(a*7.+r*39.));
    emitPoint(p,mix(.069,.024,settle),col*gain*(1.-.94*clear));
  }`;

// Inset before the explosion. The star and its collapsing core are enlarged.
// The shock sweeps past the slower, lobed debris and through the tilted ring.
const explosion = `
  float u=position.x, v=position.y, w=position.z;
  float a=tau*u, b=v*2.-1., r=sqrt(1.-b*b);
  vec3 n=vec3(r*cos(a),b,r*sin(a));
  float reveal=smoothstep(0.,1.,t);
  float collapse=smoothstep(1.,1.86,t);
  float blast=smoothstep(1.88,2.16,t);
  if(gl_VertexID==0){
    float flash=blast*(1.-smoothstep(2.16,2.68,t));
    sun(vec3(0.),.45+flash*.6,vec3(1.,.87,.7)*(.7+flash*3.)*(1.-smoothstep(2.35,2.82,t)));
  }else{
    bool inner=w<.32;
    float radius=inner?.063*(1.-.93*collapse):.106+.032*w;
    float edge=.36*clamp((t-2.)/1.65,0.,1.);
    vec3 col=inner?gold:ice;
    float nearSide=inner?reveal:1.-reveal*smoothstep(.0,.7,n.z);
    vec3 starLight=col*(inner?.014:.013)*nearSide*(1.-blast);
    vec3 wave=ice*.016*blast*(1.-smoothstep(3.35,4.,t));
    emitPoint(n*mix(radius,edge*(.99+.025*w),blast),.013,starLight+wave);
  }`;

const remnant = `
  if(gl_VertexID<${String(ringCount)}){
    float hit=smoothstep(.265,.35,.36*clamp((t-2.)/1.65,0.,1.)+.31-length(position));
    float flash=smoothstep(2.,2.32,t)*(1.-smoothstep(2.32,2.86,t));
    emitPoint(position,diameter,vec3(.2,.38,.6)*.006+colour*(.12*flash+.43*hit));
  }else if(gl_VertexID<${String(ringCount + outerCount)}){
    emitPoint(position,diameter,colour*.29);
  }else{
    float expansion=clamp((t-2.)/2.,0.,1.);
    emitPoint(position*expansion,diameter,colour*.42*expansion*expansion);
  }`;

// Track successive pulses along the measured projected bends rather than
// translating the whole jet. The fast packet catches the first at t=2.
const jet = `
  float x=position.x/(1.-position.z/3.12);
  if(gl_VertexID<${String(jetCount)}){
    float slow=-.92+.42*t;
    float fast=-1.34+.63*t;
    float front=t<2.?slow:-.08+.56*(t-2.);
    float a=exp(-180.*pow(abs(x-front),2.));
    float b=exp(-240.*pow(abs(x-fast),2.))*(1.-smoothstep(2.,2.25,t));
    float c=exp(-130.*pow(abs(x+.92-.46*(t-2.)),2.));
    float shock=smoothstep(1.8,2.1,t);
    emitPoint(position,diameter,colour*(.19+.75*(a+b+c))+vec3(.07)*a*shock);
  }else if(gl_VertexID<${String(jetCount + bowCount)}){
    emitPoint(position,diameter,colour*(.22+1.7*smoothstep(3.45,3.88,t)));
  }else{
    emitPoint(position,diameter,colour*.44);
  }`;

// Move a sample only as the clearing front reaches it. The irregular final
// shell, gaps and cloud behind Herschel 36 come from the static model.
const bubble = `
  vec3 delta=position-source;
  float d=length(delta);
  float edge=smoothstep(1.,3.95,t);
  float initial=.1+.9*fract(float(gl_VertexID)*.618034);
  float f=max(initial,edge);
  #ifdef LAGOON
    // The more distant molecular cloud is not part of the expanding shell.
    if(gl_VertexID<${String(backgroundCount)}){
      emitPoint(position,diameter,colour*(.14+.13*edge));
      return;
    }
  #endif
  float ionised=1.-smoothstep(.0,.17,f*d-.79*smoothstep(.5,2.7,t));
  float swept=smoothstep(initial-.08,initial+.08,edge);
  vec3 p=source+delta*f;
  vec3 col=mix(colour.bgr*.16,colour,.17+.83*ionised);
  emitPoint(p,diameter,col*(.44+.18*swept)*f);
`;

const cluster = `
  float i=mod(float(gl_VertexID),21.);
  vec3 centre=source;
  #ifdef CARINA
    if(i>0.) centre+=vec3(.24*sin(i*31.),.18*cos(i*16.),.18*sin(i*49.));
  #endif
  float lit=smoothstep(.15,.95,t-.025*i);
  if(gl_VertexID<21) {
    sun(centre,gl_VertexID==0?.49:.16,vec3(.61,.82,1.)*(.25+lit*1.8));
  }else{
    float angle=tau*position.x;
    float b=2.*position.y-1., r=sqrt(1.-b*b);
    vec3 axis=vec3(r*cos(angle),b,r*sin(angle));
    float radius=(.09+.11*fract(i*.791))*pow(position.z,.56);
    vec3 pocket=axis*radius*(1.-.88*lit);
    emitPoint(centre+pocket,.036,mix(ice,gold,fract(i*.37))*.029*(1.-lit));
  }
`;

export function movingGas(body: 'sn1987a' | 'hh47' | 'carina' | 'lagoon'): string {
  return (
    common +
    `
  attribute float diameter;
  attribute vec3 colour;
  void main(){${{ sn1987a: remnant, hh47: jet, carina: bubble, lagoon: bubble }[body]}}`
  );
}

export function closeUp(body: 'pillars' | 'sn1987a' | 'carina' | 'lagoon'): string {
  return (
    common +
    `void main(){${{ pillars: birth, sn1987a: explosion, carina: cluster, lagoon: cluster }[body]}}`
  );
}

// Compress the existing birth sequence into the first lifetime chapter.
// Then show a diffuse atmosphere, winds in nested shells, or fast ejecta
// with an irregular shock front. The central black hole is enlarged separately.
export const stellarGas =
  common +
  `
uniform float age,radius,loss,flash;
uniform bool massive,fallback,direct;
uniform float hole;
uniform vec3 tint;
void forming(){${birth}}
void main(){
  if(age<1. && gl_VertexID>0){
    forming();
    light*=(massive?1.55:1.)*(1.-smoothstep(.74,1.,age));
    return;
  }
  if(gl_VertexID==0){
    sun(vec3(0.),.38+1.7*flash,tint*(direct?0.:loss*1.5+3.*flash)*(1.-hole));
    return;
  }
  float u=position.x, v=position.y, w=position.z;
  float a=tau*u, b=v*2.-1., r=sqrt(1.-b*b);
  vec3 n=vec3(r*cos(a),b,r*sin(a));
  float fold=sin(9.*n.x+4.*n.z)*cos(12.*n.y-3.*n.x)+.45*sin(28.*n.z+17.*n.y);
  float grain=.55+.45*sin(55.*n.x+62.*n.y+9.*fold);
  float air=smoothstep(1.,1.1,age)*(1.-smoothstep(.01,.65,loss));
  if(gl_VertexID<13000){
    float d=radius*(1.+.4*w*w+.044*fold);
    emitPoint(n*d,.056,tint*.046*radius*air*(.4+.6*grain));
    return;
  }
  float angle=sin(6.*a+3.*b);
  float size;
  vec3 col;
  float power;
  if(massive){
    if(direct){
      // Most gas starts inwards. Only a loose, cool outer layer drifts
      // out. The red dust is a false-colour infrared cue.
      float elapsed=max(0.,age-2.85);
      float start=.52+.14*w+.045*fold;
      float fall=clamp(elapsed/(.34+.86*w),0.,1.);
      float d=start*(1.-fall*fall);
      float gain=.034*loss*grain*smoothstep(.09,.34,d);
      vec3 colour=mix(gold,vec3(1.,.75,.46),fall);
      if(w>.77){
        d=start+.18*elapsed*(.7+.3*grain);
        gain=.056*loss*(1.-.29*elapsed)*grain*(.85+.42*fold);
        colour=vec3(1.,.26,.085);
      }
      emitPoint(n*d,.045,colour*gain);
      return;
    }
    // In the weaker blast, bound gas turns around before the compact
    // remnant collapses. The fastest material continues outwards.
    if(fallback && w<.76){
      float phase=clamp((age-2.86)/(.73+.29*w),0.,1.);
      float d=(.34+.17*w+.062*fold)*4.*phase*(1.-phase);
      float late=smoothstep(.46,1.,phase);
      float az=a+late*late*1.4;
      vec3 p=vec3(r*cos(az),b*(1.-.8*late),r*sin(az))*d;
      float knots=.5+.5*sin(12.*a+9.*b+3.*fold);
      float gain=(.009+.086*pow(knots,5.))*grain*loss*smoothstep(.035,.23,d);
      emitPoint(p,.032,mix(gold,vec3(1.,.9,.57),late)*gain);
      return;
    }
    float travel=clamp((age-2.91)/1.09,0.,1.);
    float edge=.23+.65*sqrt(travel);
    float filament=.5+.5*sin(9.*a+8.*b+4.*fold);
    size=edge*(.76+.12*fold+.06*grain)*(.68+.3*sqrt(w));
    col=mix(vec3(.24,.4,1.),vec3(1.,.27,.08),smoothstep(.1,.67,w+.24*fold));
    power=(.008+.29*pow(filament,6.))*(.18+.82*grain)*loss;
    if(w>.76){
      size=edge*(1.+.064*fold+.024*grain);
      col=ice;
      power=(.034+.096*grain)*loss*(fallback?.42:1.);
    }
  }else{
    float expansion=clamp((age-2.49)/1.51,0.,1.);
    float edge=.51+.32*expansion;
    bool outer=w>.58;
    size=edge*(outer?1.:.69)*(.9+.16*b*b+.038*fold+.018*angle+.063*fract(w*2.7));
    col=outer?vec3(1.,.33,.12):vec3(.12,.83,.96);
    power=(outer?.028:.048)*(.44+grain)*loss;
  }
  emitPoint(n*size,.035,col*power);
}`;
