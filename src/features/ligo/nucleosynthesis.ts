/**
 * A possible path through the r-process, slowed for illustration. Follow
 * 75Ni through three captures, then the beta-minus branch of 78Ni that
 * leaves 78Cu without emitting a delayed neutron (NNDC, ENSDF A=78).
 * These are animation cues, neither measured abundances nor half-lives.
 */
export const FIRST_HOUR_MS = 16_000;
export const CAPTURES = [4800, 6200, 7350] as const;
export const DECAY = 9600;

export function insideEjecta(ms: number): boolean {
  return ms >= 0 && ms < FIRST_HOUR_MS;
}

export function nucleusAt(ms: number): {
  name: 'Nickel' | 'Copper';
  mass: number;
  protons: number;
  neutrons: number;
} {
  const mass = 75 + CAPTURES.filter((time) => ms >= time).length;
  const protons = ms < DECAY ? 28 : 29;
  const name = ms < DECAY ? 'Nickel' : 'Copper';
  return { name, mass, protons, neutrons: mass - protons };
}

export function reactionText(ms: number): string {
  if (ms < 3000) return 'Inside the debris, free neutrons rush past a nickel nucleus.';
  if (ms < 7650) return 'Nickel captures neutrons faster than it decays. This is the r-process.';
  if (ms < DECAY) return 'Nickel-78 is unstable. Watch the bright blue neutron.';
  if (ms < 12_600)
    return 'A neutron turns into a proton by beta decay. That extra proton makes this copper.';
  return 'Many rounds of capture and decay can build even heavier elements, including gold.';
}
