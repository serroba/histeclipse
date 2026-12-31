import { JETS, ROUND_STAR } from './windShader';
import { NECK, SEGMENTS } from './transfer';
import { DEEPEST, RINGS, RINGS_EACH } from './turning';

/** Orbit-scale light for feeding binaries. Work in the rotating frame of transfer.ts. Use linear light
 * throughout, including the soft scatter around the three brightest parts of the picture. */
export const STREAM = /* glsl */ `
#ifdef FLOW_DISC
  #define N ${String(SEGMENTS)}
  #define NECK ${String(NECK)}
  #define RINGS ${String(RINGS)}
  #define RINGS_EACH ${RINGS_EACH.toFixed(1)}
  #define DEEPEST ${String(DEEPEST)}
  uniform vec2 trail[N+1];
  uniform float orbitLine;
  uniform float mu;
  uniform float surface;
  uniform float pull;
  uniform float when[N+1];
  uniform float flow;
  uniform float haste;
  uniform sampler2D turned;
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
  const vec3 donor = vec3(1,0,0);
#if defined(WIND) || defined(OUTBURST)
  #define JETS
  ${JETS}
#endif
#ifndef OVERFLOW
  ${ROUND_STAR}
#else
  // Positive inside the Roche lobe. Its gradient gives the local surface normal.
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
    // Where the pull is weak the surface is cooler and dimmer: its light goes as the pull to the
    // power 0.415 ([van Grunsven et al.](vanGrunsven2017)), down to nothing at the tip.
    float dim = pow(min(length(normalAt(p))/pull,1.4),0.415);
    float hot = smoothstep(0.27,0.84,fire) * (0.53+0.47*sqrt(angle)) * dim;
    vec3 colour = mix(vec3(0.43,0.023,0.003),vec3(1.8,0.43,0.037),hot);
    colour += vec3(1.25,0.89,0.44)*pow(hot,3.0);
    // A narrow incandescent limb, gone before the neck.
    float limb = pow(1.0-angle,5.0)*smoothstep(0.02,0.13,p.x-trail[0].x);
    return (colour + vec3(1.0,0.43,0.095)*limb) * mix(0.45,1.0,min(dim,1.0));
  }
  // Restrict the ray to the star's side of L1. Find its deepest point, then bisect
  // back towards the eye to find the visible surface. Return the distance for occlusion.
  // Where the stream is drawn, the surface gives way to it through the neck.
  float companion(vec3 origin, vec3 ray, bool streaming, inout vec3 light) {
    vec3 to = donor-origin;
    float centre = dot(to,ray);
    float r = length(cross(to,ray));
    if (centre < 0.0 || r > 1.25) return 1e5;
    // No part of the star is farther from its middle than its tip. Look no farther: past its
    // outer side the turning frame would show a second surface that is not there.
    float tip = trail[0].x;
    float reach = 1.0-tip;
    light += vec3(0.086,0.014,0.002)*exp(-max(0.0,r-0.71*reach)*9.0);
    if (r > reach) return 1e5;
    float start = max(0.0,centre-reach), end = centre+reach;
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
      float fringe = smoothstep(0.0,0.075,p.x-tip)*(1.0-smoothstep(0.73*reach,0.955*reach,r));
      light += vec3(1.4,0.28,0.021)*exp(-gap*(156.0-125.0*wisps))*wisps*fringe;
      // Soften the outline over the width of a pixel.
      float over = -depth/max(0.05,length(normalAt(p)))/max(1e-6,pixel*hi);
      if(over<1.0) light=mix(photosphere(p,ray),light,max(over,1.0-smoothstep(0.0,0.05,p.x-tip)));
      return 1e5;
    }
    lo=start;
    for(int i=0;i<12;i++) {
      float t=(lo+hi)*0.5;
      if(potential(origin+ray*t)>0.0) hi=t;
      else lo=t;
    }
    p = origin+hi*ray;
    float whole = streaming
      ? max(smoothstep(0.0,0.046,p.x-tip),smoothstep(0.55,0.9,abs(ray.x))) : 1.0;
    light = mix(light,photosphere(p,ray),whole);
    return hi + 0.12*smoothstep(0.0,0.2,1.0-whole);
  }

#endif
  // The disc is made of narrow rings, each turning whole at the speed gravity gives it there:
  // the nearer the hole, the faster. So nothing winds up, however long the clock runs. The
  // frame turns with the star, once an orbit. Use a direction round each ring, with no seam at 2π.
  // turning.ts works out how each lies now: inner rings turn too often to do it here.
  float ringlet(vec2 point, float k, float fine, float cells) {
    int ring = clamp(int(floor((k/fine+DEEPEST)*RINGS_EACH+0.5)),0,RINGS-1);
    vec3 back = texelFetch(turned,ivec2(ring,0),0).xyz;
    vec2 at = mat2(back.x,back.y,-back.y,back.x)*point*cells;
    vec2 i = floor(at), f = fract(at);
    f = f*f*(3.0-2.0*f);
    float eddies = mix(
      mix(seed(vec3(i,k)),seed(vec3(i+vec2(1,0),k)),f.x),
      mix(seed(vec3(i+vec2(0,1),k)),seed(vec3(i+1.0,k)),f.x),f.y);
    // What passes too fast to follow is smeared into an even ring, as an eye would see it:
    // haste is how far the pair turns in one second watched.
    float smear = back.z*haste*cells*0.048;
    return mix(mix(0.5,seed(vec3(k,cells,7.0)),0.6),eddies,1.0/(1.0+smear*smear));
  }
  // Rings finer than a pixel, even out. A pixel covers this much of the radius's logarithm: blur.
  float swept(vec2 point, float radial, float blur, float fine, float cells) {
    float k = floor(radial*fine), f = fract(radial*fine);
    float even = blur*fine*1.4;
    if (even > 5.0) return 0.5;
    return mix(0.5,
      mix(ringlet(point,k,fine,cells),ringlet(point,k+1.0,fine,cells),f*f*(3.0-2.0*f)),
      1.0/(1.0+even*even));
  }
  // Billows, the bands that ride on them, and fine threads. Each layer is drawn for every pixel
  // of a view inside the disc, so there are no more than show.
  vec3 streaks(vec2 point, float r, float blur) {
    float radial = log(max(0.00001,r));
    float billow = swept(point,radial,blur,6.0,3.0)*0.58 + swept(point,radial,blur,14.0,7.0)*0.42;
    float at = radial+billow*0.086;
    float band = swept(point,at,blur,36.0,5.0)*0.45 + swept(point,at,blur,78.0,11.0)*0.32
      + swept(point,at,blur,158.0,22.0)*0.23;
    return vec3(billow,band,swept(point,radial+band*0.013,blur,150.0,9.0));
  }
  vec3 rings(vec2 point, float r, float blur) {
    vec3 streak = streaks(point,r,blur);
    float billow = streak.x, band = streak.y;
    float lit = 0.07 + 3.45*pow(dot(streak,vec3(0.46,0.37,0.17)),3.1);
#ifdef WIND
    vec3 tint = mix(vec3(1.2,0.92,0.61),vec3(0.75,0.19,0.045),smoothstep(0.1,0.92,r));
    return tint*lit*(1.0-smoothstep(0.86,1.0,r));
#elif defined(OUTBURST)
    vec3 tint = mix(vec3(1.1,0.66,0.43),vec3(0.32,0.17,0.71),smoothstep(0.05,0.86,r));
#else
    vec3 tint = mix(vec3(0.17,0.43,0.98),vec3(0.27,0.13,0.56),smoothstep(0.22,0.8,r));
    tint = mix(tint,vec3(0.71,0.17,0.12),smoothstep(0.67,1.0,r));
#endif
#if defined(OUTBURST) && !defined(OVERFLOW)
    return tint*lit*(1.0-smoothstep(0.78,1.0,r));
#elif defined(OVERFLOW)
    // The rim swells where the stream lands, and the swelling is carried round with the gas.
    vec2 spot = normalize(trail[N]);
    float arc = atan(dot(point,vec2(-spot.y,spot.x)),dot(point,spot));
    float swell = exp(-arc*arc*(arc<0.0 ? 90.0 : 5.0));
    float edge = 1.0-smoothstep(0.87,1.02,r+0.062*(billow-0.5)*(1.0-swell)-0.085*swell);
    vec3 colour = (tint + vec3(0.21,0.33,0.64)*pow(max(0.0,1.0-r),4.0))*lit;
    // A bright wake swept round the rim from the point of impact.
    float wake = exp(-max(0.0,arc)*1.7)*smoothstep(-0.16,0.05,arc);
    float ridge = (r-0.985+0.07*arc+0.05*(band-0.5)*smoothstep(0.0,0.5,arc))*13.0;
    colour += vec3(2.4,0.93,0.44)*wake*mix(0.42,lit,smoothstep(0.0,0.6,arc))*exp(-ridge*ridge);
    return edge*colour;
#endif
  }

#ifdef OVERFLOW
  // The gas from the neck to the rim: the light along this sight line, by how near it passes the
  // middle of the stream. The first piece lies inside the star, and widens as the star does.
  vec3 ribbon(vec3 origin, vec3 ray, float until) {
    float best=1.0, along=0.0, since=0.0, inside=0.0;
    vec3 side = vec3(0), tangent = vec3(0);
    for(int i=-1;i<N;i++) {
      vec3 first=i<0 ? vec3(trail[0].x+0.07,0,0) : vec3(trail[i],0.0);
      vec3 a=first-origin;
      vec3 d=vec3(trail[i+1],0.0)-first;
      vec3 across=d-ray*dot(d,ray);
      float t=clamp(-dot(a,across)/max(1e-10,dot(across,across)),0.0,1.0);
      vec3 at=a+t*d;
      float depth=dot(ray,at);
      vec3 off=at-depth*ray;
      if(depth>0.0 && depth<until && dot(off,off)<best) {
        best=dot(off,off);
        side=off;
        tangent=d;
        inside=i<0 ? 1.0-t : 0.0;
        along=i<0 ? 0.0 : (float(i)+t)/float(N);
        // The gas gains speed evenly with distance, so time runs as a logarithm of it.
        float head=float(i)+0.14;
        since=i<0 ? 0.0 : mix(when[i],when[i+1],log(1.0+t/head)/log(1.0+1.0/head));
      }
    }
    if(best>0.02) return vec3(0);
    float width_=NECK*mix(1.0,0.72,smoothstep(0.0,0.3,along));
    // The star's own surface opens from the neck at this slope.
    width_=sqrt(width_*width_+0.0107*inside*inside);
    float off_=sqrt(best)/width_;
    // Full to its edge at the neck, as the star is, and softer as it falls free.
    float body=exp(-pow(off_,mix(3.4,2.0,smoothstep(0.0,0.3,along)))*mix(0.9,1.5,smoothstep(0.0,0.3,along)));
    // Mark the gas by when it left the star: the marks draw apart as it speeds up. At the neck
    // it barely moves, and they are too close to tell apart.
    float left=since-flow;
    float apart=smoothstep(0.03,0.36,along);
    float strands=mix(0.5,plasma(side*96.0+vec3(1,0,0)*left*5.0),apart);
    float clump=mix(0.5,grain(vec3(left*6.5,2.3,5.1))*0.7+grain(vec3(left*15.0,7.7,1.4))*0.3,apart);
    // It leaves as cool as the star's tip, and brightens as it falls.
    float glow=mix(0.55,0.78,smoothstep(0.0,0.8,along))*(0.25+1.5*clump);
    vec3 tint=mix(vec3(1.0,0.27,0.045),vec3(1.35,0.52,0.17),smoothstep(0.05,0.9,along));
    vec3 lit=tint*glow*body*(0.2+1.6*smoothstep(0.22,0.78,strands));
    // Brighter threads near the middle, and a thin haze about it.
    lit+=vec3(1.0,0.66,0.34)*pow(body,2.0)*glow*apart*pow(strands,3.0)*3.4;
    lit+=vec3(0.26,0.052,0.010)*exp(-off_*1.05)*(0.45+0.55*along)*mix(1.0,0.6+0.8*strands,apart);
#ifdef OUTBURST
    // Trace fine strands of the same stream. Carry bright patches with the
    // gas using its flight time, stretching them out towards the impact.
    float edge = dot(side,cross(ray,tangent))<0.0 ? -off_ : off_;
    float lanes = edge*1.55 + 0.56*grain(vec3(edge,left*5.0,5.0));
    float strand = exp(-25.0*pow(abs(fract(lanes)-0.5),2.0));
    float flash = grain(vec3(floor(lanes),left*10.0,8.2));
    lit *= 1.0-0.35*apart;
    lit += vec3(1.0,0.64,0.32)*exp(-edge*edge*0.46)*strand*(0.18+3.8*flash*flash)
      * (1.0-smoothstep(1.0,2.6,off_))*smoothstep(0.0,0.12,along);
#endif
    return lit*(1.0-smoothstep(0.0,0.6,inside));
  }

#endif
  mat3 turning() {
    vec3 axis=normalize(star);
    vec3 up=vec3(0,1,0);
    return mat3(axis,cross(up,axis),up);
  }
  // The same streaks close to the hole, where they carry the picture: at is a place on the disc,
  // on the stage, r from the hole. The sight line that meets it has come this far, and leans on
  // the disc by this much, which stretches a pixel towards and away from us but not sideways.
  float streaksAt(vec3 at, float r, float far_, float lean) {
    vec3 out_ = at/r;
    float along = dot(out_.xz,normalize(eye.xz));
    float wide = pixel*far_/r*sqrt(1.0-along*along+along*along/max(0.01,lean*lean));
    vec3 streak = streaks(normalize((at*turning()).xy),r/disc.y,wide*0.6);
    return 0.5+1.9*(dot(streak,vec3(0.40,0.40,0.20))-0.5);
  }
  // The same star from close to the hole, along a ray already bent by it.
  void donorSeen(vec3 from,vec3 way,inout vec3 seen) {
    mat3 frame=turning();
    companion(from*frame/separation,way*frame,false,seen);
  }
  void binary(vec3 from,vec3 way,inout vec3 seen) {
    mat3 frame=turning();
    vec3 origin=from*frame/separation, ray=way*frame;
    float centre=length(cross(origin,ray));
    float starDepth=companion(origin,ray,true,seen);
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
        float blur=pixel*meet/(rim*max(0.1,abs(ray.z))*max(0.0001,r));
        vec3 discLight=rings(normalize(p),r,blur);
        seen=seen*smoothstep(0.81,1.02,r)+discLight;
        if(r<0.98) depth=meet;
      }
    }
    // Forward scatter. Even a bright unresolved centre has no visible shadow here.
    if(dot(-origin,ray)<starDepth)
      seen+=vec3(0.35,0.56,1.0)*(0.13*exp(-centre*8.0)+2.7*exp(-centre*45.0));
#ifdef JETS
    seen+=jets(origin,ray,depth);
#endif
#ifdef OVERFLOW
    if(length(cross(vec3(0.56,0.08,0)-origin,ray))<0.32)
      seen+=ribbon(origin,ray,depth < starDepth ? depth+0.025 : depth);
    // The hot spot: drawn out along the rim, the way the disc carries the gas it is given.
    vec3 spot=vec3(trail[N],0)-origin;
    if(dot(spot,ray)>0.0 && dot(spot,ray)<starDepth) {
      vec3 away_=vec3(-trail[N].y,trail[N].x,0)*0.17-vec3(trail[N],0)*0.03;
      vec3 across=away_-ray*dot(away_,ray);
      vec3 off=spot-ray*dot(spot,ray);
      float t=clamp(-dot(off,across)/max(1e-10,dot(across,across)),0.0,1.0);
      float d=length(off+t*across);
      seen+=vec3(1.0,0.56,0.25)*(0.51*exp(-length(off)*16.0)
        + (1.9*exp(-d*d*4800.0)+0.8*exp(-d*46.0))*exp(-t*2.0));
    }
#endif
  }
#endif
`;
