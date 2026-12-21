import { describe, expect, it } from 'vitest';
import { bandwidthAttributes } from './bandwidth';
import providers from '../data/scientificProviders.json' with { type: 'json' };

function sample(url: string, length: string | null = '317') {
  return {
    url,
    status: 200,
    redirected: false,
    headers: new Headers(length === null ? {} : { 'Content-Length': length }),
  };
}
const viewer = 'https://histeclipse.limits.world/';
const earth = providers.earth.root + 'releases/';

describe('response sizes on existing fetch spans', () => {
  it('labels only known sites and formats and drops identifying data', () => {
    for (const [site, root, format] of [
      ['viewer', viewer, 'onnx'],
      ['earth', earth, 'webp'],
      ['universe', providers.universe.root + 'releases/', 'bin'],
    ] as const) {
      expect(
        bandwidthAttributes(sample(root + 'private/file.' + format + '?token=private#hidden')),
      ).toEqual({
        'bandwidth.site': site,
        'bandwidth.format': format,
        'bandwidth.body_bytes': 317,
      });
    }
    expect(bandwidthAttributes(sample(viewer + 'secret.unexpected'))['bandwidth.format']).toBe(
      'other',
    );
  });
  it('leaves missing and invalid sizes unknown but preserves genuine empty responses', () => {
    for (const length of [null, '', '-1', '3.5', 'abc', '1e4', '9007199254740992'])
      expect(bandwidthAttributes(sample(earth + 'manifest.json', length))).toEqual({
        'bandwidth.site': 'earth',
        'bandwidth.format': 'json',
      });
    expect(bandwidthAttributes(sample(earth + 'x.png', '0'))['bandwidth.body_bytes']).toBe(0);
  });
  it('excludes unrelated paths, redirects, partial bodies and errors', () => {
    for (const url of [
      viewer.replace('world/', 'world.example/'),
      providers.earth.root,
      earth.replace('releases/', 'releases-other/'),
      'https://other.example/',
    ])
      expect(bandwidthAttributes(sample(url))).toEqual({});
    for (const changes of [{ status: 404 }, { status: 206 }, { redirected: true }])
      expect(bandwidthAttributes({ ...sample(earth + 'data.json'), ...changes })).toEqual({});
  });
  it('covers every registered release root', () => {
    for (const pin of Object.values(providers))
      expect(
        bandwidthAttributes(sample(pin.root + 'releases/' + pin.release + '/manifest.json'))[
          'bandwidth.site'
        ],
      ).toBeDefined();
  });
});
