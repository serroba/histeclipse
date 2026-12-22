/** Project from kpc beside the camera, keeping the J2000 transform in doubles in the caller.
 * The wider the view, the closer the projection is to a telescope's parallel rays. */
export const stellarVertex = /* glsl */ `
attribute vec4 flux;
uniform mat4 projectField;
uniform float sourceScale, perspective;
uniform vec2 orientation;
uniform vec2 origin;
uniform vec3 observer;
uniform float share;
uniform sampler2D shadow;
varying vec3 energy;
varying float kernel;
void main() {
  vec3 p = position / 1024.;
  vec4 projected = projectField * vec4(p, 1.);
  float depth = -dot(observer,p);
  float w = mix(1.,projected.w,perspective);
  gl_Position = vec4(projected.xy + origin*(w-projected.w),0.,w);
  float scale = sourceScale / max(.24,w);
  float sigma = flux.a * (255./16.) * scale;
  float power = share;
  #ifdef STAR
    // Most of the light comes from a small number of resolved associations.
    float rare = pow(flux.a, 17.);
    power *= .07 + 16.74*rare;
    sigma = min(1.2,(.052+.10*rare) * scale);
  #endif
  #ifdef KNOT
    sigma = min(2.2,sigma*.60);
  #endif
  sigma = sqrt(.225 + sigma*sigma);
  power *= smoothstep(.22,.56,w);
  float size = clamp(ceil(5.6*sigma),3.,64.);
  gl_PointSize = size;
  kernel = max(14.,.5 * size*size / (sigma*sigma));
  float norm = scale*scale / (6.2831853*sigma*sigma);
  #ifdef DUST
    // Add optical depth and its first moment. A foreground cloud preferentially
    // absorbs the stars behind it. No per-frame sort of the stellar population.
    energy = vec3(1.,depth,0.) * (4.*flux.r*flux.r*norm);
  #else
    vec2 uv = .5+.5*gl_Position.xy/max(.1,w);
    vec2 moments = texture2D(shadow,uv).rg;
    float centre = moments.y/max(.00001,moments.x);
    float tau = min(8.,moments.x) * mix(.22,1.,smoothstep(-.35,.35,depth-centre));
    vec3 transmitted = exp(-tau * vec3(.77,1.09,1.42));
    // In mosaic coordinates the companion lies about 17 kpc behind M51.
    float exposure = mix(orientation.y,orientation.x,smoothstep(-12.,-7.,p.z));
    energy = transmitted*power*flux.rgb*flux.rgb*norm*exposure;
  #endif
}
`;

export const stellarFragment = /* glsl */ `
varying vec3 energy;
varying float kernel;
void main(){
  vec2 p=gl_PointCoord-.5;
  float d = dot(p,p);
  if (d>.25) discard;
  gl_FragColor=vec4(energy * exp(-d*kernel),0.);
}
`;

export const stellarComposite = /* glsl */ `
uniform sampler2D image;
uniform float fade;
varying vec2 ndc;
void main(){
  vec3 v = max(vec3(0.),texture2D(image,ndc*.5+.5).rgb);
  vec3 soft = mix(v, vec3(.48)+.52*(1.-exp(-max(vec3(0.),v-.48)/.52)),step(.48,v));
  vec3 rgb = clamp(sqrt(soft)*1.01-.032,0.,1.)*fade;
  gl_FragColor = vec4(rgb,max(rgb.r,max(rgb.g,rgb.b)));
}
`;
