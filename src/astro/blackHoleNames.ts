/**
 * The names of the Milky Way's weighed black holes, by the key a link carries: known before
 * their file (`public/data/black-holes.json`) loads, so a link to one opens at once. A test holds
 * the two to the same keys and names.
 *
 * Pure.
 */

/** Gaia's own, numbered in the order its teams published them: "Gaia BH1" to "Gaia BH52". */
const GAIA_COUNT = 52;
const GAIA = /^gaia-bh([1-9]\d?)$/;

const OTHERS: ReadonlyMap<string, string> = new Map([
  ['gaia-dr4-4072369144058313216', 'Gaia DR4 4072369144058313216'],
  ['ngc3201-12560', 'NGC 3201 #12560'],
  ['ngc3201-21859', 'NGC 3201 #21859'],
  ['hd130298', 'HD 130298'],
  ['omega-centauri-bh2', 'oMEGACat BH-2'],
  ['cygnus-x1', 'Cygnus X-1'],
  ['ss433', 'SS 433'],
  ['v4641-sgr', 'V4641 Sagittarii'],
  ['4u1543-475', '4U 1543−475'],
  ['gro-j1655-40', 'GRO J1655−40'],
  ['gro-j0422', 'GRO J0422+32'],
  ['gu-muscae', 'Nova Muscae 1991'],
  ['gx-339-4', 'GX 339−4'],
  ['bw-circini', 'BW Circini'],
  ['swift-j1727', 'Swift J1727.8−1613'],
  ['xte-j1650-500', 'XTE J1650−500'],
  ['v404-cygni', 'V404 Cygni'],
  ['maxi-j1820', 'MAXI J1820+070'],
  ['xte-j1859', 'XTE J1859+226'],
  ['grs-1915', 'GRS 1915+105'],
  ['v616-mon', 'V616 Monocerotis'],
  ['maxi-j1305-704', 'MAXI J1305−704'],
  ['nova-oph-1977', 'Nova Ophiuchi 1977'],
  ['xte-j1550-564', 'XTE J1550−564'],
  ['gs-2000', 'GS 2000+25'],
  ['grs-1009-45', 'Nova Velorum 1993'],
  ['xte-j1118', 'XTE J1118+480'],
  ['ogle-2011-blg-0462', 'OGLE-2011-BLG-0462'],
  ['izanamisia', 'Izanamisia'],
]);

/** The one teams do not agree is there, at the centre of a star cluster
 * (`features/milkyWay/omegaCentauri.ts`): named in the Galaxy and gone to as the rest are, but
 * not weighed, so neither in their file nor in their count. */
export const OMEGA_CENTAURI = { key: 'omega-centauri', name: 'Omega Centauri' } as const;

/** How many are named here, and so weighed. */
export const BLACK_HOLE_COUNT = GAIA_COUNT + OTHERS.size;

/** The name of the black hole a star left with this key; none for a key it does not know. */
export function blackHoleName(key: string): string | undefined {
  const number = GAIA.exec(key)?.[1];
  if (number !== undefined && Number(number) <= GAIA_COUNT) return `Gaia BH${number}`;
  return OTHERS.get(key);
}

/** The name of any black hole the Galaxy has a place for: those weighed, and the disputed one. */
export function placedBlackHole(key: string): string | undefined {
  return key === OMEGA_CENTAURI.key ? OMEGA_CENTAURI.name : blackHoleName(key);
}
