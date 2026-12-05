import { describe, expect, it, vi } from 'vitest';

import claimsJson from '../../../public/data/humans/claims.json';
import type { HumanClaims, HumanSite } from '../../data/humanClaims';
import { onlyDatedFinds, shows } from './datedOnly';

const claims = claimsJson as unknown as HumanClaims;

function site(id: string, extra: Partial<HumanSite> = {}): HumanSite {
  return {
    id,
    label: id,
    species: 'neanderthal',
    point: { latitude: 0, longitude: 0 },
    disputed: false,
    ...extra,
  };
}

describe('which of Humans’ finds show', () => {
  it('every find, one species’, or those with DNA', () => {
    expect(shows('all', site('a'))).toBe(true);
    expect(shows('neanderthal', site('a'))).toBe(true);
    expect(shows('sapiens', site('a'))).toBe(false);
    expect(shows('dna', site('a'))).toBe(false);
    expect(shows('dna', site('a', { hasDna: true }))).toBe(true);
  });

  it('Given no dating method, Then every find, and nothing more said', () => {
    const sites = [site('la-pasiega')];
    expect(onlyDatedFinds(claims, sites, null, vi.fn())).toEqual({ sites, note: [] });
  });

  it('Given U–Th, Then La Pasiega and not a find dated otherwise, said so, with every find again (#1485)', () => {
    const show = vi.fn();
    const shown = onlyDatedFinds(claims, [site('la-pasiega'), site('no-such-find')], 'u-th', show);
    expect(shown.sites.map((each) => each.id)).toEqual(['la-pasiega']);
    const [line] = shown.note;
    if (typeof line !== 'object' || !('paragraph' in line)) throw new Error('expected a paragraph');
    const count = claims.claims.filter((claim) => claim.methods.includes('u-th')).length;
    expect(line.paragraph[0]).toBe(
      `Only the finds dated by Uranium-series (U–Th): ${String(count)} in all.`,
    );
    const every = line.paragraph[2];
    if (typeof every !== 'object' || !('run' in every)) throw new Error('expected a link');
    every.run();
    expect(show).toHaveBeenCalledWith(null);
  });

  it('Given a method that dated one find, Then it says one', () => {
    const one = { ...claims, claims: claims.claims.filter((claim) => claim.id === 'la-pasiega') };
    const [line] = onlyDatedFinds(one, [], 'u-th', vi.fn()).note;
    expect(typeof line === 'object' && 'paragraph' in line ? line.paragraph[0] : '').toContain(
      'one in all',
    );
  });
});
