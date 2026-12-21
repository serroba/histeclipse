import { Color, ShaderMaterial, type Texture } from 'three';
import type { Shell } from './model';

// Keep the material independent of the order of the depth buttons. Zero is the ocean.
const KIND: Record<Shell, number> = {
  crust: 1,
  'upper-mantle': 2,
  'lower-mantle': 3,
  'outer-core': 4,
  'inner-core': 5,
};

export interface Magnification {
  readonly heat: { value: boolean };
  readonly detail: { value: number };
  readonly frequency: { value: number };
  readonly blend: { value: number };
}

/** All skins and cut faces sample the same 3D field. At very different magnifications
 * crossfade between fixed scales so the grain stays anchored while orbiting and zooming.
 * Only the geometry has a km scale. The textures are enlarged specimen illustrations. */
export function magnification(): Magnification {
  return {
    heat: { value: true },
    detail: { value: 0 },
    frequency: { value: 32 },
    blend: { value: 0 },
  };
}

function smooth(t: number) {
  const x = Math.max(0, Math.min(t, 1));
  return x * x * (3 - 2 * x);
}

export function setMagnification(state: Magnification, zoom: number): void {
  // The same camera scale must give the same texture across every layer selection.
  state.detail.value = smooth((zoom - 1.02) / 0.88);
  const octave = Math.max(0, Math.log(zoom / 1.25) / Math.log(4));
  state.frequency.value = 32 * 4 ** Math.floor(octave);
  state.blend.value = smooth(((octave % 1) - 0.68) / 0.32);
}

const vertexShader = `
  varying vec3 point;
  varying vec3 facing;
  varying vec2 tex;
  void main() {
    point = position;
    facing = normalMatrix * normal;
    tex = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const fragmentShader = `
  varying vec3 point;
  varying vec3 facing;
  varying vec2 tex;
  uniform vec3 tint;
  uniform vec2 limits;
  uniform sampler2D marble;
  uniform bool mapped;
  uniform bool heat;
  uniform bool curved;
  uniform int kind;
  uniform float detail;
  uniform float frequency;
  uniform float blend;

  float hash(vec3 p) {
    p = fract(p * vec3(.1031, .1030, .0973));
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  vec3 seed(vec3 p) {
    p = fract(p * vec3(.1031, .1030, .0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yzz) * p.zyx);
  }
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    vec3 e = vec3(0.,1.,0.);
    return mix(mix(mix(hash(i), hash(i+e.yxx), f.x),
                   mix(hash(i+e.xyx), hash(i+e.yyx), f.x), f.y),
               mix(mix(hash(i+e.xxy), hash(i+e.yxy), f.x),
                   mix(hash(i+e.xyy), hash(i+e.yyy), f.x), f.y), f.z);
  }

  // Distances to the two nearest crystal nuclei give an irregular interlocking
  // mosaic on any section, with the same mineral on either side of a cut edge.
  vec3 crystal(vec3 p, out float edge) {
    vec3 cell = floor(p), f = fract(p), tag = vec3(0.);
    float first = 10., second = 10.;
    for (int z = -1; z <= 1; z++) {
      for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
          vec3 offset = vec3(x,y,z);
          vec3 random = seed(cell + offset);
          vec3 delta = offset + .12 + .76*random - f;
          float d = dot(delta,delta);
          if (d < first) {
            second = first;
            first = d;
            tag = random;
          } else {
            second = min(second, d);
          }
        }
      }
    }
    edge = sqrt(second) - sqrt(first);
    return tag;
  }

  const vec3 key = vec3(-.49,.57,.66);

  // Mineral contrasts under a soft white light. These are artistic palettes, not
  // estimates of deep-Earth optical properties. See the specimen links in model.ts.
  vec3 rock(float mineral, float value) {
    if (kind == 1) {
      // Pale feldspars, smoky quartz and dark mica.
      if (mineral < .085) return vec3(.12,.11,.105);
      if (mineral < .41) return vec3(.54,.54,.56);
      if (mineral < .63) return vec3(.90,.73,.60);
      return vec3(.92,.88,.80);
    }
    if (kind == 2) {
      // Peridotite with glassy, olive-green grains.
      if (mineral < .14) return vec3(.12,.15,.09);
      if (mineral < .33) return vec3(.28,.37,.22);
      return mix(vec3(.34,.44,.17),vec3(.82,.86,.47),value);
    }
    // Two mineral phases in the lower-mantle illustration.
    if (mineral < .24) return vec3(.18,.135,.12);
    return mix(vec3(.39,.30,.26), vec3(.82,.67,.51),value);
  }

  // Studio reflections separate the solid metal's facets from the continuous
  // highlights in the fluid. No assumption of an exposed metal surface at depth.
  vec3 metal(vec3 n, float warmth) {
    vec3 r = reflect(vec3(0.,0.,-1.),n);
    float band = r.y + .33*r.x - .12*r.z;
    float soft = exp(-5.*abs(band-.42));
    float strip = exp(-34.*abs(band-.46));
    float fill = exp(-10.*abs(band+.48));
    float rim = pow(1.-max(0.,n.z),3.);
    vec3 shade = mix(vec3(.10,.115,.145),vec3(.17,.065,.025),warmth);
    vec3 reflection = mix(vec3(.75,.83,.93),vec3(1.,.58,.22),warmth);
    return shade*(.55+.65*n.y) + reflection*(.75*soft+.52*fill+.43*rim)
      + vec3(1.,.93,.77)*(.75*strip+.36*pow(max(0.,dot(r,key)),7.));
  }

  vec3 solid(vec3 p, vec3 n, float pixel) {
    bool iron = kind == 5;
    float m = iron ? .56 : (kind == 3 ? 1.48 : 1.);
    if (iron) p *= vec3(.92,1.9,.75);
    p *= m;
    pixel *= m;
    float coarse = noise3(p*1.7);
    float grit = noise3(p*6.2);
    float fine = noise3(p*19.)-.5;
    vec3 warp = vec3(coarse-.5,grit-.5,fine);
    float edge;
    vec3 drift = vec3(noise3(p*.77+9.),noise3(p*.75),noise3(p*.9-6.))-.5;
    vec3 tag = crystal(p + (iron ? .34 : .95)*drift +
       (iron ? .15 : .56)*warp*vec3(1.,.6,.30),edge);
    float seam = 1.-smoothstep(0.,max(.04,pixel),edge);
    vec3 tilt = mat3(viewMatrix)*(tag-.5);
    vec3 facet = normalize(n + tilt*(iron ? .29 : .38) + mat3(viewMatrix)*warp*(iron ? .066 : .35));
    float lamina = dot(p,normalize(tag+vec3(.1))) * 85.;
    float lines = sin(lamina+1.7*grit)*(1.-smoothstep(.012,.065,pixel));
    if (iron) {
      vec3 silver = mix(metal(facet,.08),metal(n,.16),.27);
      vec3 warm = vec3(.33,.125,.043)*pow(max(0.,-n.y),2.);
      return (silver + warm) * (.69+.51*tag.y+.23*fine+.17*lines)
        * (1.-.23*seam);
    }
    // Irregular smaller inclusions and fractures break up the large crystals.
    float impurity = .53*grit+.31*coarse+.16*(fine+.5);
    float bits = smoothstep(.55,.67,impurity+.08*seam);
    float vein = 1.-smoothstep(.006,.045,abs(impurity-.45));
    vec3 base = rock(hash(tag*13.),tag.y);
    vec3 fleck = rock(hash(floor(p*3.)),grit);
    base = mix(base, fleck, .76*bits);
    if (kind == 1) base *= 1.-.82*smoothstep(.62,.73,impurity+.05*tag.x);
    // A shallower plane at each glint gives the broken mineral faces a little relief.
    float height = .13*coarse + .052*grit + .014*fine - .018*seam;
    vec2 slope = vec2(dFdx(height),dFdy(height))/max(.0001,pixel);
    facet = normalize(facet - vec3(slope,0.));
    float diffuse = .40 + .81*max(0.,dot(facet,key)) + .22*max(0.,facet.z);
    float sparkle = pow(max(0.,dot(facet,normalize(key+vec3(0.,0.,1.)))),44.);
    float shade = .68 + .45*tag.x + .53*(coarse-.5) + .42*(grit-.5) + .55*fine;
    float glint = (kind == 2 ? .66 : .42)*sparkle*(.35+tag.z);
    return (base*base*diffuse*shade + glint*(.85+fine+.15*lines))*(1.-.24*seam-.23*vein);
  }

  vec3 liquid(vec3 p, vec3 n) {
    // Warp the field twice to create folded, continuous streaks. They are
    // illustrative, not a simulation of currents or a map of temperatures.
    p *= vec3(.10,.23,.14);
    vec3 fold = vec3(noise3(p),noise3(p+31.),noise3(p-17.))-.5;
    vec3 q = p + 1.65*fold;
    q.y *= 2.5;
    float ribbon = noise3(q*1.35) + .24*noise3(q*4.) + .08*noise3(q*12.);
    vec3 ripple = vec3(ribbon-.6,noise3(q+8.)-.5,noise3(q-3.)-.5);
    vec3 normal = normalize(n + mat3(viewMatrix)*(.74*fold+.74*ripple));
    vec3 reflected = metal(normal,.30);
    float streak = smoothstep(.44,.80,ribbon);
    float glint = exp(-34.*abs(ribbon-.77));
    return reflected*vec3(1.12,.85,.68)*(.35+streak)
       + vec3(.44,.102,.022)*(.21+streak)+vec3(.87,.48,.205)*glint;
  }

  vec3 specimen(vec3 p, vec3 n, float pixel) {
    if (kind == 4) return liquid(p,n);
    return solid(p,n,pixel);
  }

  // The overview preserves the locator colours. Light the cut planes separately
  // so the wedge stays legible even when the same mineral crosses the edge.
  vec3 overview(vec3 n, float light, float rim, float t) {
    vec3 p = point / limits.y;
    float g = noise3(p*7.)*.46 + noise3(p*21.)*.29 + noise3(p*75.)*.16 + noise3(p*280.)*.09;
    vec3 c = tint * (.64 + .68*g);
    if (curved) {
      c *= .24 + .95*light + .18*n.z;
      c += tint * (.42*rim + .18*pow(light, 10.));
      if (kind == 5) c = c*.78 + vec3(.42,.20,.035) * (.4 + light);
    } else {
      c *= (.68 + .45*light) * (1.30 - .55*t);
      c += tint * .35 * exp(-50.*t);
      c *= 1.-.29*pow(t, 20.);
      if (kind == 4) c += vec3(.58,.28,.045) * pow(1.-t, 3.);
    }
    return c;
  }

  // A qualitative heat ramp in linear RGB. Keep the grain relief and the
  // reflected highlights of the underlying material in the hotter colours.
  vec3 incandescent(vec3 c, vec3 n, float t) {
    float luma = dot(c,vec3(.30,.60,.10));
    if (kind == 1) {
      vec3 granite = mix(vec3(luma),c,detail);
      return granite * vec3(1.,.84,.70) + vec3(.06,.014,.003);
    }
    float d = 1. - t;
    vec3 glow;
    float reference;
    if (kind == 2) {
      glow = mix(vec3(.25,.018,.004),vec3(.95,.085,.006),d);
      reference = .32;
    } else if (kind == 3) {
      glow = mix(vec3(.92,.112,.005),vec3(1.55,.44,.022),d*d);
      reference = mix(.19,.27,detail);
    } else if (kind == 4) {
      glow = mix(vec3(1.17,.36,.018),vec3(1.50,.78,.14),d);
      reference = mix(.56,.48,detail);
    } else {
      glow = mix(vec3(1.33,.53,.065),vec3(1.7,1.18,.64),max(0.,n.z));
      // Even the unlit side stays incandescent beside the liquid outer core.
      return glow * (.50 + .55*luma/mix(.84,.48,detail));
    }
    float relief = luma / reference;
    float bright = max(0.,relief-1.);
    // Compress the brightest mineral glints so the mantle stays legible
    // against the brighter liquid metal below it.
    if (kind < 4) {
      bright /= 1. + .85*bright;
      relief = min(1.,relief) + bright;
    }
    return glow * (.26+.74*relief) + vec3(.09,.18,.15)*bright;
  }

  void main() {
    vec3 n = normalize(facing);
    float rim = pow(1.-max(0., n.z), 3.);
    float light = max(0., dot(n, key));
    vec3 c;
    if (mapped) {
      c = texture2D(marble, tex).rgb * (.62 + 1.1 * light);
      c += vec3(.09,.31,.65) * rim;
    } else {
      float t = clamp((length(point) - limits.x) / (limits.y - limits.x), 0., 1.);
      c = detail == 1. && kind != 0 ? vec3(0.) : overview(n,light,rim,t);
      if (detail > 0. && kind != 0) {
        vec3 p = point * frequency;
        float pixel = length(fwidth(p));
        vec3 close = specimen(p,n,pixel);
        if (blend > 0.) close = mix(close,specimen(p*4.,n,pixel*4.),blend);
        // Retain depth cues on the rounded skin and at layer boundaries.
        if (curved) close *= .31+.57*max(0.,n.z)+.55*light;
        else close *= (.90+.40*light)*(.50+.50*smoothstep(0.,.055,min(t,1.-t)));
        c = mix(c,close,detail);
      }
      if (heat && kind != 0) c = incandescent(c,n,t);
    }
    gl_FragColor = vec4(max(c,vec3(0.)), 1.);
    #include <colorspace_fragment>
  }
`;

export function material(
  id: Shell,
  top: number,
  base: number,
  colour: string,
  curved: boolean,
  magnify: Magnification,
  map?: Texture,
): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      ...magnify,
      limits: { value: [base, top] },
      tint: { value: new Color(colour) },
      curved: { value: curved },
      mapped: { value: map !== undefined },
      marble: { value: map ?? null },
      kind: { value: map === undefined ? KIND[id] : 0 },
    },
  });
}
