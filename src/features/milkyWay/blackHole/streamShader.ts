import { SEGMENTS } from './transfer';

/** Orbit-scale light for V616. Work in the rotating frame of transfer.ts. Use linear light
 * throughout, including the soft scatter around the three brightest parts of the picture. */
export const STREAM = /* glsl */ `
#ifdef V616
  #define N ${String(SEGMENTS)}
  uniform vec2 trail[N+1];
  uniform float orbitLine;
  uniform float mu;
  uniform float surface;
  uniform float flow;
  uniform float separation;

  // Smooth value noise, evaluated on the surface so detail stays put as the camera turns.
  float seed(vec3 p) {
    p = fract(p * vec3(0.1031,0.1030,0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x+p.y)*p.z);
  }
  float grain(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f*f*(3.0-2.0*f);
    vec3 d = vec3(0,1,0);
    return mix(
      mix(mix(seed(i),seed(i+d.yxx),f.x),mix(seed(i+d),seed(i+d.yyx),f.x),f.y),
      mix(mix(seed(i+d.xxy),seed(i+d.yxy),f.x),mix(seed(i+d.xyy),seed(i+1.0),f.x),f.y),f.z);
  }
  float plasma(vec3 p) {
    return grain(p)*0.42 + grain(p.yzx*2.17)*0.28 + grain(p.zxy*4.38)*0.19 + grain(p*9.2)*0.11;
  }
  // Positive inside the Roche lobe. Its gradient gives the local surface normal.
  const vec3 donor = vec3(1,0,0);
  float potential(vec3 p) {
    vec2 r = p.xy - vec2(mu,0);
    return (1.0-mu)/length(p) + mu/length(p-donor) + 0.5*dot(r,r) - surface;
  }
  vec3 normalAt(vec3 p) {
    vec3 q = p - donor;
    return (1.0-mu)*p/pow(length(p),3.0) + mu*q/pow(length(q),3.0) - vec3(p.x-mu,p.y,0);
  }
  vec3 photosphere(vec3 p, vec3 ray) {
    vec3 u = normalize(p-donor);
    float angle = max(0.0, dot(normalize(normalAt(p)), -ray));
    float cells = plasma(6.0*u + 0.34*grain(u*9.0) + vec3(0,0,flow*0.04));
    float fine = plasma(32.0*u + cells*2.8 + flow*0.09);
    float fire = 0.56*cells + 0.44*fine + 0.09*grain(u*186.0);
    float hot = smoothstep(0.27,0.84,fire) * (0.53+0.47*sqrt(angle));
    vec3 colour = mix(vec3(0.43,0.023,0.003),vec3(1.8,0.43,0.037),hot);
    colour += vec3(1.25,0.89,0.44)*pow(hot,3.0);
    // A narrow incandescent limb, and a bright throat where the gas leaves.
    return colour + vec3(1.0,0.43,0.095)*(pow(1.0-angle,5.0) + 1.8*pow(max(0.0,-u.x),9.0));
  }
  // Restrict the ray to the star's side of L1. Find its deepest point, then bisect
  // back towards the eye to find the visible surface. Return the distance for occlusion.
  float companion(vec3 origin, vec3 ray, inout vec3 light) {
    vec3 to = donor-origin;
    float centre = dot(to,ray);
    float r = length(cross(to,ray));
    if (centre < 0.0 || r > 1.25) return 1e5;
    light += vec3(0.086,0.014,0.002)*exp(-max(0.0,r-0.19)*9.0);
    if (r > 0.34) return 1e5;
    float tip = trail[0].x;
    float start = max(0.0,centre-0.28), end = centre+0.28;
    if (ray.x > 0.0) start = max(start,(tip-origin.x)/ray.x);
    if (ray.x < 0.0) end = min(end,(tip-origin.x)/ray.x);
    if (start >= end) return 1e5;
    float lo = start, hi = end;
    for(int i=0;i<10;i++) {
      float t = (lo+hi)*0.5;
      if(dot(normalAt(origin+t*ray),ray)>0.0) hi=t;
      else lo=t;
    }
    vec3 p = origin+ray*hi;
    float depth = potential(p);
    if(depth < 0.0) {
      float gap = -depth/max(0.32,length(normalAt(p)));
      float wisps = plasma(normalize(p-donor)*16.0+flow*0.13);
      float fringe = smoothstep(0.0,0.075,p.x-tip)*(1.0-smoothstep(0.195,0.256,r));
      light += vec3(1.4,0.28,0.021)*exp(-gap*(156.0-125.0*wisps))*wisps*fringe;
      return 1e5;
    }
    lo=start;
    for(int i=0;i<12;i++) {
      float t=(lo+hi)*0.5;
      if(potential(origin+ray*t)>0.0) hi=t;
      else lo=t;
    }
    light = photosphere(origin+hi*ray,ray);
    return hi;
  }

  // Shearing eddies. Use a periodic direction around each ring to avoid a seam at 2π.
  vec3 rings(vec2 point, float r) {
    float radial = log(max(0.00001,r));
    // Advect fine structure from ring to ring without winding it up indefinitely.
    float turn = radial*2.8 - flow*1.6 + 0.35*sin(radial*7.0-flow*1.2);
    vec2 around = mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*point;
    float billow = plasma(vec3(around*3.0,radial*6.0));
    float band = plasma(vec3(around*5.0,radial*36.0+billow*3.1));
    float threads = grain(vec3(around*9.0,radial*150.0+band*2.0));
    float lit = 0.07 + 3.45*pow(0.46*billow+0.37*band+0.17*threads,3.1);
    vec3 tint = mix(vec3(0.17,0.43,0.98),vec3(0.27,0.13,0.56),smoothstep(0.22,0.8,r));
    tint = mix(tint,vec3(0.71,0.17,0.12),smoothstep(0.67,1.0,r));
    float edge = 1.0-smoothstep(0.87,1.02,r+0.062*(billow-0.5));
    vec3 colour = (tint + vec3(0.21,0.33,0.64)*pow(max(0.0,1.0-r),4.0))*lit;
    // A bright wake swept round the rim from the point of impact.
    vec2 spot = normalize(trail[N]);
    float arc = atan(dot(point,vec2(-spot.y,spot.x)),dot(point,spot));
    float wake = exp(-abs(arc)*1.9)*smoothstep(-0.10,0.06,arc);
    colour += vec3(2.4,0.93,0.44)*wake*lit*exp(-abs(r-0.94+0.05*arc+0.06*(band-0.5))*22.0);
    return edge*colour;
  }

  // The distance of this sight line from the ballistic stream and the distance along it.
  vec3 ribbon(vec3 origin, vec3 ray, float until) {
    float best=1.0, along=0.0;
    vec3 side = vec3(0);
    for(int i=0;i<N;i++) {
      vec3 a=vec3(trail[i],0.0)-origin;
      vec3 d=vec3(trail[i+1]-trail[i],0.0);
      vec3 across=d-ray*dot(d,ray);
      float t=clamp(-dot(a,across)/max(1e-10,dot(across,across)),0.0,1.0);
      vec3 at=a+t*d;
      float depth=dot(ray,at);
      vec3 off=at-depth*ray;
      if(depth>0.0 && depth<until && dot(off,off)<best) {
        best=dot(off,off);
        along=(float(i)+t)/float(N);
        side=off;
      }
    }
    if(best>0.012) return vec3(0);
    float radius = 0.014+0.032*exp(-along*11.0)+0.005*along;
    float distance_ = sqrt(best)/radius;
    float strands=plasma(side*137.0+vec3(1,0,0)*(along*3.7-flow*4.5));
    float ripple = grain(side*240.0+vec3(0,1,0)*(along*6.0-flow*7.0));
    float core=exp(-distance_*distance_*1.7);
    vec3 filament=vec3(1.4,0.56,0.18)*(0.22+4.8*strands*strands*ripple)*core;
    float pulse=0.5+0.5*cos(25.0*along-18.0*flow);
    filament+=vec3(0.94,0.56,0.31)*core*pow(pulse,4.0);
    return filament + vec3(1.4,0.24,0.04)*exp(-distance_*0.87)*strands*strands;
  }

  void binary(vec3 from,vec3 way,inout vec3 seen) {
    vec3 axis=normalize(star);
    vec3 up=vec3(0,1,0);
    mat3 frame=mat3(axis,cross(up,axis),up);
    vec3 origin=from*frame/separation, ray=way*frame;
    float centre=length(cross(origin,ray));
    float starDepth=companion(origin,ray,seen);
    float depth=starDepth;
    float rim=disc.y/separation;
    float meet=-origin.z/ray.z;
    if(meet>0.0 && meet<depth) {
      vec2 p=origin.xy+meet*ray.xy;
      float r=length(p)/rim;
      // Draw the orbit in its own plane, behind the star.
      float width_=max(pixel*meet/max(0.15,abs(ray.z)),0.0001);
      seen += vec3(0.10,0.17,0.27)*orbitLine*(1.0-smoothstep(0.0,width_,abs(length(p)-1.0)));
      if(r<1.1) {
        vec3 discLight=rings(normalize(p),r);
        seen=seen*smoothstep(0.81,1.02,r)+discLight;
        if(r<0.98) depth=meet+0.025;
      }
    }
    // Forward scatter. Even a bright unresolved centre has no visible shadow here.
    if(dot(-origin,ray)<starDepth)
      seen+=vec3(0.35,0.56,1.0)*(0.13*exp(-centre*8.0)+2.7*exp(-centre*45.0));
    if(length(cross(vec3(0.56,0.08,0)-origin,ray))<0.32)
      seen+=ribbon(origin,ray,depth);
    vec3 spot=vec3(trail[N],0)-origin;
    if(dot(spot,ray)>0.0 && dot(spot,ray)<starDepth) {
      float d=length(cross(spot,ray));
      seen+=vec3(1.0,0.56,0.25)*(0.51*exp(-d*16.0)+3.7*exp(-d*63.0));
    }
  }
#endif
`;
