import { Vector3 } from 'three';
import type { Nebula } from './catalogue';
import { anchor } from './fieldStars';

/**
 * Where the ultraviolet that lights each nebula comes from. Carina's shell is lit by HD 92206 in
 * NGC 3324 and the Lagoon's Hourglass by Herschel 36: both are the named references placed first
 * in fieldStars. SN 1987A's ring was lit by the explosion at its centre. The Pillars' cluster,
 * NGC 6611, lies far beyond the frame, so only its direction counts (lightChunk); HH 47 shines by
 * its own shocks, not by starlight.
 */
export function lightSource(id: Nebula['id']): Vector3 {
  if (id === 'carina' || id === 'lagoon') return new Vector3(...anchor(id));
  return new Vector3();
}

/**
 * GLSL: `toLight(p)`, the unit direction from `p` towards the stars, and `reach(p)`, how much of
 * their light is left after spreading out over the distance (1 at the source, falling as 1/r²).
 * Needs `uniform vec3 source` and the nebula's id defined.
 */
export const lightChunk = `
vec3 toLight(vec3 p){
  #ifdef PILLARS
    // The pillars point up and right, at NGC 6611 (alignPillars turns them 0.665 rad).
    return normalize(vec3(.62,.79,.12));
  #else
    vec3 d=source-p;
    return d/max(.02,length(d));
  #endif
}
float reach(vec3 p){
  #ifdef PILLARS
    return 1.;
  #else
    vec3 d=source-p;
    return 1./(1.+4.*dot(d,d));
  #endif
}`;
