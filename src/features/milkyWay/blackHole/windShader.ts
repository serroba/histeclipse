/** A spherical supergiant with fine, turbulent structure and a hazy limb. Its size comes
 * from the binary fit. The texture and blue-white light are illustrative. */
export const SUPERGIANT = /* glsl */ `
  float companion(vec3 origin, vec3 ray, bool streaming, inout vec3 light) {
    vec3 to = donor-origin;
    float centre = dot(to,ray);
    float r = length(cross(to,ray));
    if (centre <= 0.0) return 1e5;
    float radius = starRadius/separation;
    float gap = max(0.0,r-radius);
    light += vec3(0.16,0.41,1.0)*(0.32*exp(-gap*10.0)+0.65*exp(-gap*82.0));
    if (r > radius) return 1e5;
    float depth = centre-sqrt(radius*radius-r*r);
    vec3 n = normalize(origin+depth*ray-donor);
    float angle = max(0.0,-dot(n,ray));
    float cells = plasma(n*10.0+0.52*grain(n*12.0)+flow*0.15);
    float fire = plasma(n*42.0+2.3*cells+flow*0.18);
    float hot = smoothstep(0.29,0.73,0.55*cells+0.45*fire);
    vec3 surfaceLight = mix(vec3(0.09,0.32,0.88),vec3(1.18,1.54,2.0),hot);
    light = surfaceLight*(0.14+0.86*angle) + vec3(0.31,0.62,1.0)*pow(1.0-angle,5.0);
    return depth;
  }
`;
