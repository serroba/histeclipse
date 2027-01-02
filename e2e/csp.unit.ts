import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import providers from '../src/data/scientificProviders.json' with { type: 'json' };
import { contentSecurityPolicy, inlineScriptHashes, sitePolicy } from '../vite.csp';

function sources(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return sources(path);
    return path.endsWith('.ts') && !path.endsWith('.test.ts') ? [path] : [];
  });
}

describe('the site’s Content-Security-Policy (#240)', () => {
  it('hashes inline scripts only, not those loaded from a file', () => {
    const html = '<script type="module" src="/src/main.ts"></script><script>go()</script>';
    expect(inlineScriptHashes(html)).toEqual([
      "'sha256-5KYv+PUboo5h+0+YAtGRPbwv5d/QxzHslP4YGnUaxRw='",
    ]);
  });

  it('allows neither inline code nor eval, beyond the boot script it names by hash', () => {
    const policy = sitePolicy();
    expect(policy).not.toMatch(/'unsafe-inline'|'unsafe-eval'/);
    expect(policy).toMatch(/script-src 'self' 'sha256-[A-Za-z0-9+/]+=' /);
    expect(policy).toMatch(/object-src 'none'/);
  });

  it('limits each scientific provider to fetching release data', () => {
    const directives = sitePolicy().split('; ');
    for (const [id, pin] of Object.entries(providers)) {
      const url = new URL(pin.root);
      expect(id).toMatch(/^[a-zA-Z0-9-]+$/);
      expect(url.protocol).toBe('https:');
      expect(pin.root).toBe(url.origin + url.pathname);
      expect(pin.root).toMatch(/^https:\/\/[a-z0-9.-]+\/(?:[a-z0-9-]+\/)*$/);
      const named: Record<string, string> = {
        mineOutlines: 'mine-outlines-',
        energyRates: 'energy-rates-',
        nationalBiomass: 'national-biomass-',
        seBalances: 'se-balances-',
        usHistory: 'us-history-',
        closeUps: 'closeup-',
        milkyWay: 'milkyway-',
        apollo: 'apollo-',
        clusters: 'clusters-',
        moonImpact: 'moon-impact-',
        nightLights: 'night-lights-',
        heatWork: 'heat-work-',
        builtUp: 'built-up-',
        oceanAcidity: 'ocean-acidity-',
        landWater: 'land-water-',
        haze: 'haze-',
        ozone: 'ozone-',
        forestLoss: 'forest-loss-',
        farmland: 'farmland-',
      };
      const own = [
        'currents',
        'energy',
        'relief',
        'mekong',
        'ground',
        'flares',
        'wells',
        'mines',
        'dams',
        'fertiliser',
        'groundwater',
      ].includes(id)
        ? id + '-'
        : '';
      const prefix = named[id] ?? own;
      expect(pin.release.startsWith(prefix)).toBe(true);
      expect(pin.release.slice(prefix.length)).toMatch(/^\d+\.\d+\.\d+$/);
      expect(pin.manifestSha256).toMatch(/^[0-9a-f]{64}$/);
      const allowed = directives.filter((line) => line.includes(url.origin));
      expect(allowed).toHaveLength(1);
      expect(allowed[0]?.split(' ')[0]).toBe('connect-src');
      expect(
        allowed[0]?.split(' ').filter((value) => value === pin.root + 'releases/'),
      ).toHaveLength(1);
    }
  });

  it('changes with the boot script, so a stale copy in production is caught', () => {
    expect(contentSecurityPolicy('<script>a()</script>')).not.toBe(
      contentSecurityPolicy('<script>b()</script>'),
    );
  });

  it('is never undone by a style attribute: styles go through the style object', () => {
    const src = new URL('../src', import.meta.url).pathname;
    const offenders = sources(src).filter((path) =>
      /\bstyle:\s*`|['"]style['"]\s*:|setAttribute\(\s*['"]style['"]/.test(
        readFileSync(path, 'utf8'),
      ),
    );
    expect(offenders).toEqual([]);
  });
});
