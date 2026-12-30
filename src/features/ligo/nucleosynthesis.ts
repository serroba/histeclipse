/**
 * Three different nuclei, each on its own illustrative clock. These cues
 * are neither isotope lifetimes nor measured abundances in GW170817.
 * Beta-minus branches without delayed neutron emission (ENSDF A=78,88,197).
 * Only the first example also follows the preceding neutron captures.
 */
export const FIRST_HOUR_MS = 29_000;
export const CAPTURES = [5100, 6400, 7550] as const;

export const PATHS = [
  {
    from: 'Nickel',
    to: 'Copper',
    mass: 78,
    protons: 28,
    decay: 9600,
    scale: 'milliseconds',
    start: 3900,
  },
  {
    from: 'Rubidium',
    to: 'Strontium',
    mass: 88,
    protons: 37,
    decay: 15_600,
    scale: 'minutes',
    start: 13_600,
  },
  {
    from: 'Platinum',
    to: 'Gold',
    mass: 197,
    protons: 78,
    decay: 22_000,
    scale: 'hours',
    start: 19_800,
  },
] as const;

export function insideEjecta(ms: number): boolean {
  return ms >= 0 && ms < FIRST_HOUR_MS;
}

/** One continuous tracking shot. The caption changes as the next nucleus
 * moves closer to the centre than the previous one. */
export function tracking(ms: number): number {
  const glide = (end: number) => {
    const t = Math.min(1, Math.max(0, 1 + (ms - end) / 2000));
    return t * t * (3 - 2 * t);
  };
  return glide(PATHS[1].start) + glide(PATHS[2].start);
}

export function nucleusAt(ms: number): {
  name: string;
  mass: number;
  protons: number;
  neutrons: number;
} {
  const path = PATHS[Math.round(tracking(ms))] ?? PATHS[0];
  const mass = path.mass - (path === PATHS[0] ? CAPTURES.filter((time) => ms < time).length : 0);
  const changed = ms >= path.decay;
  const protons = path.protons + Number(changed);
  return { name: changed ? path.to : path.from, mass, protons, neutrons: mass - protons };
}

export function reactionText(ms: number): string {
  if (ms < 3650) return 'Inside the glowing debris, three nuclei drift through hot plasma.';
  if (ms < 7800) return 'Nickel captures neutrons faster than it decays. This is the r-process.';
  if (ms < PATHS[0].decay) return 'Nickel-78 is unstable. Watch the blue neutron glow.';
  if (ms < PATHS[1].start - 1000)
    return 'In beta decay a neutron becomes a proton. The extra proton makes this copper.';
  if (ms < PATHS[1].decay)
    return 'Now follow rubidium-88. Watch for the electron and antineutrino as it decays.';
  if (ms < PATHS[2].start - 1000)
    return 'With 38 protons it’s strontium. Astronomers found this element in the kilonova’s light.';
  if (ms < PATHS[2].decay)
    return 'This much heavier nucleus is platinum-197. One more proton will make it gold.';
  if (ms < 25_800)
    return 'Gold-197 is stable. Models predict gold here, but astronomers couldn’t detect it.';
  return 'Across the cloud, radioactive decay heats the debris and powers the kilonova.';
}
