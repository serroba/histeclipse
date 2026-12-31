/** Illustrative false colour. Sample in the star's own coordinates so its filaments
 * stay on the surface as the reader orbits, with no seam at the back. */
export const SURFACE_VERTEX = /* glsl */ `
  varying vec3 site;
  varying float facing;
  void main() {
    site = position;
    facing = (normalMatrix * normal).z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

export const SURFACE = /* glsl */ `
  varying vec3 site;
  varying float facing;
  uniform float flash;

  float hash(vec3 p) {
    p = fract(p * vec3(.1031,.103,.0973));
    p += dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float noise3(vec3 p) {
    vec3 i=floor(p), f=fract(p);
    f = f*f*(3.-2.*f);
    vec3 x=vec3(1,0,0), y=x.yxz, z=x.yzx;
    return mix(mix(mix(hash(i),hash(i+x),f.x),mix(hash(i+y),hash(i+y+x),f.x),f.y),
               mix(mix(hash(i+z),hash(i+z+x),f.x),mix(hash(i+y+z),hash(i+y+z+x),f.x),f.y),f.z);
  }
  float grain(vec3 p) {
    return noise3(p)*.54 + noise3(p*2.1)*.26 + noise3(p*4.5)*.13 + noise3(p*9.1)*.07;
  }
  void main() {
    vec3 p = normalize(site);
    float flow = grain(p*4.);
    float heat = grain(p*10. + 5.*flow);
    float veins = pow(1.-abs(heat-.49),25.);
    float edge = 1.-clamp(facing,0.,1.);
    float poles = pow(abs(p.y),6.);
    vec3 col = mix(vec3(.025,.05,.20), vec3(.16,.78,1.),
                   smoothstep(.32,.73,heat*.65 + flow*.35 + .14*edge));
    col += vec3(.37,.69,.88)*veins*(flow+.18);
    col += vec3(.7,.95,1.)*(pow(edge,2.) + poles*heat);
    col += vec3(.94,.82,.7)*flash*(heat+.08);
    gl_FragColor = vec4(col,1.);
  }
`;

// Twist about the magnetic axis, varying along each loop. Relax the
// twist on the GPU so each scrub position uses the same field geometry.
export const FIELD_VERTEX = /* glsl */ `
  uniform float twist;
  attribute float strength;
  varying vec4 light;
  void main() {
    float a = twist*position.y/length(position);
    vec3 p = position;
    p.xz = mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
    vec4 eye = modelViewMatrix*vec4(p,1.);
    float hot = 1.-smoothstep(1.,1.65,length(p));
    vec3 colour = mix(vec3(.48,.33,1.),vec3(.38,.95,1.),hot);
    light = vec4(colour, strength*(.5+hot));
    gl_Position = projectionMatrix * eye;
  }
`;
export const FIELD = /* glsl */ `
  varying vec4 light;
  void main() { gl_FragColor = light; }
`;

// A billboard centred on the star. The thin bright rim is the limb of the
// outgoing spherical pulse, the same blue as the ring on the Galaxy map.
export const HALO_VERTEX = /* glsl */ `
  varying vec2 offset;
  void main() {
    offset = position.xy;
    vec4 centre = modelViewMatrix * vec4(0.,0.,0.,1.);
    gl_Position = projectionMatrix * (centre + vec4(offset,0.,0.));
  }
`;
export const HALO = /* glsl */ `
  varying vec2 offset;
  uniform float radius;
  uniform float flash;
  uniform float wave;
  void main() {
    vec2 p = offset/radius;
    float r = length(p);
    float a = atan(p.y,p.x);
    float d = max(0.,r-1.);
    float rays = .55 + .22*sin(59.*a+sin(137.*a)) + .2*sin(331.*a);
    vec3 col = vec3(.13,.41,1.)*exp(-d*2.6)*(.72+.43*rays);
    col += vec3(.39,.96,1.)*exp(-d*32.);
    col += vec3(.56,.49,.82)*flash*exp(-d*1.3)*(.65+1.2*rays);
    float front = length(offset)-wave;
    float pulse = exp(-abs(front)*90.)+.45*exp(-abs(front)*16.);
    col += vec3(.44,.95,1.)*pulse*step(.01,wave);
    gl_FragColor = vec4(col,clamp(max(col.b,col.r)*1.7,0.,1.));
  }
`;
