// @vitest-environment happy-dom
import { Matrix4, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { Picture } from '../../closeUp/pictureSpace';
import type { BodyVolume } from '../../closeUp/volume';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import { builtFromPicture } from './bodyModels';
import { galaxyBodies, hasBody, picturePixels, shownInView } from './galaxyVolumeView';
import { NEIGHBOURS } from './neighbours';
import { placePicture } from './pictureInSpace';
import type { Shown } from './picturePass';

const galaxy = (id: string) => {
  const found = NEIGHBOURS.find((item) => item.id === id);
  if (found === undefined) throw new Error(id);
  return found;
};
const placed = placePicture({ ra: 202.47, dec: 47.2, width: 500, height: 400, up: 0 }, 28);
const picture: Picture = { width: 1, height: 1, rgb: new Float32Array(3) };
const built: BodyVolume = {
  id: 'm51',
  frame: {
    centre: [1, 1, 1],
    axes: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  },
  old: null,
  young: null,
  dust: null,
  reddening: [1, 1, 1],
  layers: {
    old: { kind: 'exponential', height: 1 },
    young: { kind: 'exponential', height: 1 },
    dust: { kind: 'exponential', height: 1 },
  },
  round: [],
  box: [1, 1, 1],
  focus: 1,
};

/** Lets the build's awaited steps run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('which galaxies have a body', () => {
  it('are the Whirlpool and the Sombrero, as their cards say', () => {
    expect(hasBody('m51')).toBe(true);
    expect(hasBody('m104')).toBe(true);
    expect(hasBody('m31')).toBe(false);
    for (const { id } of NEIGHBOURS) expect(hasBody(id)).toBe(builtFromPicture(id));
  });
});

describe('building a body', () => {
  it('reads the picture once, builds it, and says when it is ready', async () => {
    const ready = vi.fn();
    const load = vi.fn(() => Promise.resolve(picture));
    const recipe = vi.fn(() => Promise.resolve([built]));
    const bodies = galaxyBodies(ready, load, { m51: recipe });
    expect(bodies(galaxy('m51'), '/m51.webp', placed)).toBeNull();
    expect(bodies(galaxy('m51'), '/m51.webp', placed)).toBeNull();
    await settle();
    await settle();
    expect(load).toHaveBeenCalledOnce();
    expect(ready).toHaveBeenCalledOnce();
    expect(bodies(galaxy('m51'), '/m51.webp', placed)).toEqual([built]);
    expect(bodies(galaxy('m31'), '/m31.webp', placed)).toBeNull();
  });

  it('keeps the flat picture when the picture cannot be read', async () => {
    const ready = vi.fn();
    const bodies = galaxyBodies(ready, () => Promise.reject(new Error('gone')), {
      m51: () => Promise.resolve([built]),
    });
    bodies(galaxy('m51'), '/m51.webp', placed);
    await settle();
    expect(bodies(galaxy('m51'), '/m51.webp', placed)).toBeNull();
    expect(ready).not.toHaveBeenCalled();
  });

  it('cannot read a picture without a canvas', async () => {
    await expect(picturePixels('data:image/png;base64,')).rejects.toThrow();
  });
});

describe('showing the selection', () => {
  function setup(bodies: readonly BodyVolume[] | null) {
    const host = {
      drawOver: vi.fn<LayerHost['drawOver']>(),
      renderToTexture: vi.fn<LayerHost['renderToTexture']>(),
      requestRender: vi.fn(),
      maxAnisotropy: 1,
      container: document.createElement('div'),
    };
    const shown = shownInView(host, vi.fn(), () => bodies);
    const view = (pixels: number): Projection => ({
      width: 900,
      height: 600,
      matrix: new Matrix4(),
      eye: new Vector3(),
      stretch: 1,
      closer: 1,
      horizonMly: 46_186,
      project: () => ({ x: 450, y: 300, scale: pixels }),
    });
    return { host, shown, view };
  }
  const selection: Shown = { id: 'galaxy-m51', placed, url: '/m51.webp' };

  it('draws a built body in place of the picture, round from every side', () => {
    const { host, shown, view } = setup([built]);
    expect(shown.draw(view(1e6), selection, galaxy('m51'))).toBe(1);
    expect(host.container.dataset['bodyVolume']).toBe('galaxy-m51');
    expect(host.renderToTexture).toHaveBeenCalledOnce();
    // Too small on screen to show: the marker stays.
    expect(shown.draw(view(1), selection, galaxy('m51'))).toBe(0);
    expect(host.container.dataset['bodyVolume']).toBeUndefined();
    shown.dispose();
  });

  it('draws the picture while there is no body', () => {
    const { host, shown, view } = setup(null);
    host.container.dataset['bodyVolume'] = 'old';
    expect(shown.draw(view(1e6), selection, galaxy('m51'))).toBe(0);
    expect(host.container.dataset['bodyVolume']).toBeUndefined();
    expect(shown.draw(view(1e6), null, undefined)).toBe(0);
    expect(host.renderToTexture).not.toHaveBeenCalled();
  });
});
