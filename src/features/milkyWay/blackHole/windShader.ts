/** A spherical star with fine, turbulent structure and a hazy limb. Its size comes
 * from the binary fit. The texture and blue-white light are illustrative. */
export const ROUND_STAR = /* glsl */ `
  float companion(vec3 origin, vec3 ray, bool streaming, inout vec3 light) {
    vec3 to = donor-origin;
    float centre = dot(to,ray);
    float r = length(cross(to,ray));
    if (centre <= 0.0) return 1e5;
    float radius = starRadius/separation;
    float gap = max(0.0,r-radius);
#ifdef OUTBURST
    light += starColour*0.52*exp(-gap*45.0);
    if (r > radius) return 1e5;
    float chord = sqrt(radius*radius-r*r);
    light = starColour*(0.42+0.68*chord/radius);
    return centre-chord;
#else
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
#endif
  }
`;

/** In the pair's frame z is height above the disc and the donor is on +x. Treat each
 * jet as a thin luminous cone with a bright core. The colours, width and outward
 * motion of its knots are illustrative. Only the live clock advances them. */
export const JETS = /* glsl */ `
  uniform float watched;

  // Height and signed distance across the jet in horizon radii.
  vec3 jetLight(float z, float across, float toward, float footprint) {
    float h = abs(z);
    float width_ = 0.48 + 0.051*h + 1.7*footprint;
    float x = across/width_;
    if (h < 2.0 || abs(x) > 3.8) return vec3(0.0);
    float along = log(h) - watched*1.15;
    float knots = grain(vec3(along*4.0, 3.2, 1.0));
    float threads = grain(vec3(x*6.0, along*8.0, 7.0));
    float body = exp(-x*x*1.7);
    float spine = exp(-x*x*17.0);
    float halo = exp(-x*x*0.39);
    vec3 light = vec3(0.34,0.055,0.68)*halo*0.36
      + vec3(0.50,0.34,1.0)*body*(0.18+1.35*threads)
      + vec3(0.49,1.0,1.2)*spine*(0.48+threads);
#ifdef OUTBURST
    // Repeat the launch in slow motion. The approaching knot appears farther
    // out at a given arrival time. Compress the contrast so both stay visible.
    float arrival = 1.0 - 0.85*toward;
    float phase = fract(watched*0.24 + 0.13);
    float front = phase*1.34*away/arrival;
    float offset = (h-front)/max(1.0,0.09*front);
    float pulse = exp(-offset*offset)*(1.0-smoothstep(0.78,1.0,phase));
    float tail = smoothstep(-6.0,0.0,offset)*(1.0-smoothstep(0.0,1.5,offset))*(1.0-smoothstep(0.78,1.0,phase));
    float fade = smoothstep(2.0,3.7,h);
    vec3 shell = vec3(0.81,0.47,1.0)*exp(-x*x*0.64)*pulse;
    return fade*(light*(0.22+knots*knots)*(0.55+tail*2.0)+shell)/max(0.44,arrival);
#else
    // Doppler brightening for a continuous jet at about half light speed.
    float boost = 0.75 / pow(1.0-0.5*toward,2.0);
    float fade = smoothstep(2.0,3.7,h)*(1.0-smoothstep(0.55,2.4,h/separation));
    return light*fade*boost*(0.29+1.75*knots*knots);
#endif
  }

#ifdef OUTBURST
  // Closest approach of the sight line to a straight polar axis.
  vec3 jets(vec3 origin, vec3 ray, float until) {
    float depth = -dot(origin.xy,ray.xy)/max(1e-8,dot(ray.xy,ray.xy));
    if (depth <= 0.0 || depth >= until) return vec3(0.0);
    vec3 p = origin+depth*ray;
    float across = dot(p.xy,normalize(vec2(-ray.y,ray.x)));
    float fade = smoothstep(0.0,0.38,depth/length(origin));
    return fade*jetLight(p.z*separation,across*separation,-sign(p.z)*ray.z,pixel*depth*separation);
  }
#else
  // The wind pushes both jets away from the star. Let the slope build up over
  // roughly one separation, exaggerating it for visibility ([Prabu et al. 2026](doi:10.1038/s41550-026-02828-3)).
  // Find the closest point on the bent axis by projecting its local tangent
  // perpendicular to the ray. As in binary(), distances here are separations.
  vec3 jets(vec3 origin, vec3 ray, float until) {
    const float bend = 0.27;
    const float scale = 0.65;
    float z = 0.0;
    vec3 axis, tangent;
    for (int i=0; i<3; i++) {
      float h = abs(z);
      float push = bend*h/(h+scale);
      axis = vec3(-push*h,0,z);
      tangent = vec3(-sign(z)*push*(1.0+scale/(h+scale)),0,1);
      vec3 projected = tangent-ray*dot(tangent,ray);
      z += dot(origin-axis,projected)/max(1e-6,dot(projected,projected));
    }
    float h = abs(z);
    if (h > 2.4) return vec3(0.0);
    axis = vec3(-bend*h*h/(h+scale),0,z);
    float depth = dot(axis-origin,ray);
    if (depth <= 0.0 || depth >= until) return vec3(0.0);
    vec3 off = axis-origin-depth*ray;
    float across = length(off)*(dot(off,cross(tangent,ray))<0.0 ? -1.0 : 1.0);
    float toward = -sign(z)*dot(normalize(tangent),ray);
    float fade = smoothstep(0.0,0.38,depth/length(origin));
    return fade*jetLight(z*separation,across*separation,toward,pixel*depth*separation);
  }
#endif
`;
