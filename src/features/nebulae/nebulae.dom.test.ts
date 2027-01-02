// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type * as Three from 'three';
import served from '../../../public/data/nebulae/ngc6611-stars.json';
import { openNebulae } from './index';

const gpu = vi.hoisted(() => ({ draw: vi.fn(), dispose: vi.fn() }));
vi.mock('three', async (original) => ({
  ...(await original<typeof Three>()),
  WebGLRenderer: class {
    domElement = document.createElement('canvas');
    setPixelRatio = vi.fn();
    getPixelRatio = () => 1;
    setSize = vi.fn();
    render(scene: Three.Scene, camera: Three.Camera) {
      camera.updateMatrixWorld();
      gpu.draw(scene, camera);
    }
    dispose = gpu.dispose;
    forceContextLoss = vi.fn();
    getDrawingBufferSize(size: Three.Vector2) {
      return size.set(400, 300);
    }
    getRenderTarget = () => null;
    setRenderTarget = vi.fn();
    setClearColor = vi.fn();
    clear = vi.fn();
  },
}));

// The Pillars fetch their cluster's stars as they open (cluster.ts): the site's copy.
const fetchStars = vi.fn(() => Promise.resolve(Response.json(served)));
beforeEach(() => {
  fetchStars.mockImplementation(() => Promise.resolve(Response.json(served)));
  vi.stubGlobal('fetch', fetchStars);
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Building each nebula's gas grid takes a while under coverage. */
const waitFor = (check: () => void) => vi.waitFor(check, { timeout: 5000 });

/** Ask for less motion: every flight lands at once. */
function stillness() {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches: query.includes('reduced-motion'),
        addEventListener: vi.fn(),
      }) as unknown as MediaQueryList,
  );
}

/** Leave as Escape does; with reduced motion the way back is immediate. */
function leave() {
  stillness();
  document.querySelector('dialog')?.dispatchEvent(new Event('cancel', { cancelable: true }));
}

function click(label: string) {
  const button = [...document.querySelectorAll('button')].find((b) => b.textContent === label);
  if (!button) throw new Error(label);
  button.click();
}

// Builds two nebulae's gas grids from scratch, the heaviest work in this file.
it('keeps the chosen cloud when switching during load and frees each scene', async () => {
  openNebulae();
  const field = document.querySelector('.neb-field');
  if (!field) throw new Error('Missing cloud');
  Object.defineProperties(field, { clientWidth: { value: 400 }, clientHeight: { value: 300 } });
  click('Pillars of Creation');
  await waitFor(() => {
    expect(gpu.draw).toHaveBeenCalled();
  });

  await vi.dynamicImportSettled();
  expect(document.querySelectorAll('canvas')).toHaveLength(1);
  expect(document.querySelector('h2')?.textContent).toBe('Pillars of Creation');
  // Where its light comes from, with the studies it rests on (#1927).
  expect(
    [...document.querySelectorAll('details a.cite')].map((a) => a.getAttribute('href')),
  ).toEqual([
    'https://doi.org/10.1051/0004-6361:20042446',
    'https://doi.org/10.1051/0004-6361:20042386',
    'https://doi.org/10.1093/mnras/stv680',
  ]);
  click('+');
  click('−');
  click('Reset');
  click('Telescope image');
  expect(document.querySelector('img')?.hidden).toBe(false);
  click('Explore in 3D');
  expect(document.querySelector('img')?.hidden).toBe(true);
  click('Lagoon Nebula');
  await waitFor(() => {
    expect(document.querySelector('canvas')).not.toBeNull();
  });
  expect(gpu.dispose).toHaveBeenCalledOnce();
  document.querySelector('dialog')?.dispatchEvent(new KeyboardEvent('keydown'));
  leave();
  await waitFor(() => {
    expect(gpu.dispose).toHaveBeenCalledTimes(2);
  });
  expect(document.querySelector('dialog')).toBeNull();
}, 15_000);

it("shows the Pillars' picture, not the model, when their stars cannot load", async () => {
  fetchStars.mockImplementation(() => Promise.resolve(new Response('', { status: 404 })));
  openNebulae();
  click('Pillars of Creation');
  await waitFor(() => {
    expect(document.querySelector('.neb-status')?.textContent).toBe(
      'Showing telescope image · 3D unavailable',
    );
  });
  expect(fetchStars).toHaveBeenCalledWith('/data/nebulae/ngc6611-stars.json', undefined);
  expect(document.querySelector('canvas')).toBeNull();
  expect(document.querySelector('img')?.hidden).toBe(false);
  leave();
});

it('keeps the release link when a picture cannot load', async () => {
  openNebulae();
  await waitFor(() => {
    expect(document.querySelector('canvas')).not.toBeNull();
  });
  document.querySelector('img')?.dispatchEvent(new Event('error'));
  expect(document.body.textContent).toContain('Telescope image unavailable');
  expect(document.querySelector('canvas')).not.toBeNull();
  // Carina's light is placed from the picture alone: no studies to cite.
  expect(document.querySelector('details a.cite')).toBeNull();
  expect(document.querySelector<HTMLAnchorElement>('details a')?.href).toContain(
    'science.nasa.gov/asset/roman/',
  );
  leave();
});

it('selects a single landmark and restores the overview on a second click', async () => {
  openNebulae();
  await waitFor(() => {
    expect(document.querySelectorAll('.neb-tag')).toHaveLength(3);
  });
  const selected = () => document.querySelector('.neb-tag[aria-pressed="true"]')?.textContent;
  const title = () => document.querySelector('.neb-panel strong')?.textContent;
  const overview = title();
  click('NGC 3324');
  expect(selected()).toBe('NGC 3324');
  expect(title()).toBe('NGC 3324');
  expect(document.querySelector('.neb-panel')?.textContent).toContain('young cluster');
  click('Gum 31 shell');
  expect(selected()).toBe('Gum 31 shell');
  expect(title()).toBe('Gum 31 shell');
  click('Gum 31 shell');
  expect(selected()).toBeUndefined();
  expect(title()).toBe(overview);
  leave();
});

it('hides near-side markers in the cutaway and returns to the map with reduced motion', async () => {
  stillness();
  openNebulae();
  await waitFor(() => {
    expect(document.querySelectorAll('.neb-tag')).toHaveLength(3);
  });
  click('Side');
  click('Cutaway');
  expect(
    [...document.querySelectorAll('.neb-tag[hidden]')].map((tag) => tag.textContent),
  ).toContain('Gum 31 shell');
  click('Cutaway');
  expect(document.querySelectorAll('.neb-tag[hidden]')).toHaveLength(0);
  // Out to the farthest orbit, then once more: the way back.
  for (let i = 0; i < 3; i++) click('−');
  await waitFor(() => {
    expect(document.querySelector('dialog')).toBeNull();
  });
});

it('still opens the model if the telescope photo fails before the scene loads', async () => {
  openNebulae();
  document.querySelector('img')?.dispatchEvent(new Event('error'));
  expect(document.body.textContent).toContain('Image unavailable');
  await waitFor(() => {
    expect(document.querySelector('canvas')).not.toBeNull();
  });
  expect(document.body.textContent).toContain('Telescope image unavailable');
  expect(document.querySelector('header button:last-child')?.hasAttribute('disabled')).toBe(true);
  leave();
});

it.each([true, false])('handles WebGL failure when the photo failed = %s', async (failed) => {
  const scene = await import('./scene');
  const create = vi.spyOn(scene, 'createModel').mockImplementationOnce(() => {
    throw new Error('WebGL unavailable');
  });
  openNebulae();
  if (failed) document.querySelector('img')?.dispatchEvent(new Event('error'));
  await waitFor(() => {
    expect(create).toHaveBeenCalledOnce();
  });
  expect(document.querySelector('.neb-status')?.textContent).toContain(
    failed ? 'See the NASA release' : 'Showing telescope image',
  );
  expect(document.querySelector('img')?.hidden).toBe(false);
  leave();
});

it('ignores a failed photo from the previous nebula', async () => {
  openNebulae();
  const previous = document.querySelector('img');
  click('Lagoon Nebula');
  await waitFor(() => {
    expect(document.querySelector('canvas')).not.toBeNull();
  });
  previous?.dispatchEvent(new Event('error'));
  click('Telescope image');
  expect(document.querySelector('img')?.hidden).toBe(false);
  leave();
});

it.each([
  ['HH 47', 'hh47', 'Jet knots', 'mp4'],
  ['SN 1987A', 'sn1987a', 'Hot spots', 'webm'],
] as const)(
  'opens %s from the film and keeps its landmark aligned in both views',
  async (name, id, tag, format) => {
    stillness();
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue(
      format === 'mp4' ? 'probably' : '',
    );
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause');
    openNebulae();
    await waitFor(() => {
      expect(document.querySelector('canvas')).not.toBeNull();
    });
    click('Hubble films');
    if (id === 'sn1987a') click('Supernova');
    const film = document.querySelector('video');
    expect(film?.src).toContain(id + '.' + format);
    film?.dispatchEvent(new Event('error'));
    expect(document.querySelector<HTMLParagraphElement>('.neb-film > p')?.hidden).toBe(false);
    click('Explore ' + name + ' in 3D');
    await waitFor(() => {
      expect(document.querySelector('video')).toBeNull();
      expect(document.querySelector('.neb-tag')).not.toBeNull();
    });
    expect(pause).toHaveBeenCalled();
    expect(document.querySelector('h2')?.textContent).toBe(name);
    expect(document.querySelector('.neb-panel')?.textContent).not.toContain('2MASS');
    const field = document.querySelector('.neb-field');
    const photo = document.querySelector('img');
    if (!field || !photo) throw new Error('Missing telescope image');
    Object.defineProperties(field, { clientWidth: { value: 400 }, clientHeight: { value: 300 } });
    Object.defineProperties(photo, {
      naturalWidth: { value: 1000 },
      naturalHeight: { value: 800 },
    });
    photo.dispatchEvent(new Event('load'));
    click('Telescope image');
    expect(photo.style.transform).toContain('scale(1)');
    click(tag);
    expect(photo.style.transform).toContain('scale(3)');
    expect(document.querySelectorAll('.neb-tag:not([hidden])')).toHaveLength(1);
    click('Explore in 3D');
    expect(document.querySelector('.neb-panel strong')?.textContent).toBe(tag);
    click('Reset');
    click('Hubble films');
    expect(document.querySelector('video')?.src).toContain(id + '.' + format);
    click('Close');
    leave();
  },
);

it('plays a film in the nebula’s stage while its cloud loads, and then tells of the nebula', async () => {
  stillness();
  openNebulae();
  const title = () => document.querySelector('h2')?.textContent;
  const dialog = document.querySelector('dialog');
  click('Hubble films');
  // Asked for twice, it is still one film.
  click('Hubble films');
  expect(document.querySelectorAll('.neb-stage video')).toHaveLength(1);
  expect(document.querySelector('.neb-film figcaption')?.textContent).toBe(
    'NASA, ESA, P. Hartigan (Rice University) and G. Bacon (STScI) · NASA video ↗',
  );
  await waitFor(() => {
    expect(document.querySelector('canvas')).not.toBeNull();
  });
  expect(title()).toContain('newborn star');
  click('Close');
  expect(dialog?.classList.contains('neb-filming')).toBe(false);
  expect(title()).toBe('Carina Nebula');
  expect(document.querySelector('.neb-panel')?.textContent).toContain('light-years away');
  // Part way out of the nebula there is no stage for a film.
  dialog?.classList.add('neb-passage');
  click('Hubble films');
  expect(document.querySelector('video')).toBeNull();
  dialog?.classList.remove('neb-passage');
  // Another nebula's name ends the film.
  click('Hubble films');
  click('Lagoon Nebula');
  expect(document.querySelector('video')).toBeNull();
  expect(title()).toBe('Lagoon Nebula');
  leave();
});

it('pulls the camera back along the way out and restores the orbit on the way back in', async () => {
  stillness();
  openNebulae();
  await waitFor(() => {
    expect(document.querySelector('canvas')).not.toBeNull();
  });
  const canvas = document.querySelector('canvas');
  const wheel = (deltaY: number) =>
    canvas?.dispatchEvent(new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true }));
  const eye = () => {
    const call = gpu.draw.mock.calls.at(-1) as [unknown, Three.Camera] | undefined;
    return call?.[1].position.length() ?? 0;
  };
  const passage = () => document.querySelector('dialog')?.classList.contains('neb-passage');
  // A wheel over a label reaches the orbit beneath it.
  const heard = vi.fn();
  canvas?.addEventListener('wheel', heard);
  document
    .querySelector('.neb-tag')
    ?.dispatchEvent(new WheelEvent('wheel', { deltaY: 1, cancelable: true }));
  expect(heard).toHaveBeenCalledTimes(1);
  canvas?.removeEventListener('wheel', heard);
  click('−');
  // Short of the farthest orbit the wheel is the orbit's: it zooms out to its limit.
  wheel(400);
  expect(passage()).toBe(false);
  const farthest = eye();
  wheel(100);
  expect(passage()).toBe(true);
  expect(eye()).toBeGreaterThan(farthest * 1.01);
  // Zoom buttons do nothing while the camera is on the way.
  click('+');
  expect(passage()).toBe(true);
  wheel(-100);
  expect(eye()).toBeCloseTo(farthest, 5);
  expect(passage()).toBe(false);
  leave();
});

it('has the ruler of every view in space, with the camera\u2019s true distance', async () => {
  stillness();
  openNebulae();
  click('Pillars of Creation');
  await waitFor(() => {
    expect(document.querySelector('h2')?.textContent).toBe('Pillars of Creation');
    expect(document.querySelector('.zoom-rail')).not.toBeNull();
  });
  const rail = document.querySelector<HTMLElement>('.zoom-rail');
  const slider = document.querySelector<HTMLInputElement>('.zoom-slider');
  if (rail === null || slider === null) throw new Error('no ruler');
  const reading = () => rail.querySelector('.zoom-reading')?.textContent;
  const reached = () => rail.querySelector('[aria-pressed="true"]')?.textContent;
  const slide = (to: string) => {
    slider.value = to;
    slider.dispatchEvent(new Event('input'));
  };
  expect([reading(), reached()]).toEqual(['18 light-years', 'All the Pillars']);
  expect(slider.getAttribute('aria-valuetext')).toBe('18 light-years from the middle of the view');
  // A tap on it says what a light-year is.
  rail.querySelector<HTMLElement>('.zoom-reading .term, .zoom-reading.term')?.click();
  expect(document.querySelector('.nebulae .term-tip')?.textContent).toMatch(/light/i);
  click('Close up');
  expect([reading(), reached()]).toEqual(['5.7 light-years', 'Close up']);
  click('Side');
  expect(reading()).toBe('18 light-years');
  // A tapped name goes as near as the first stop, and the distance is then from there.
  click('1B');
  expect(reading()).toBe('5.7 light-years');
  slide('0');
  expect(reading()).toBe('0.5 light-years');
  click('Reset');
  expect(reading()).toBe('18 light-years');
  // The slider's end is the farthest orbit, never the way out.
  slide('1000');
  slide('1000');
  expect(reading()).toBe('32 light-years');
  expect(document.querySelector('dialog')?.classList.contains('neb-passage')).toBe(false);
  click('Telescope image');
  expect(rail.hidden).toBe(true);
  click('Explore in 3D');
  expect(rail.hidden).toBe(false);
  click('HH 47');
  await waitFor(() => {
    expect(document.querySelector('.zoom-reading')?.textContent).toBe('0.8 light-years');
  });
  expect(document.querySelectorAll('.zoom-rail')).toHaveLength(1);
  click('−');
  click('−');
  click('−');
  await waitFor(() => {
    expect(document.querySelector('dialog')).toBeNull();
  });
}, 15_000);

it.each(['Pillars of Creation', 'SN 1987A', 'HH 47', 'Carina Nebula', 'Lagoon Nebula'])(
  'scrubs the %s illustration in place and restores the same camera and selection',
  async (name) => {
    stillness();
    openNebulae();
    click(name);
    const invitation = () => document.querySelector<HTMLButtonElement>('.neb-watch');
    await waitFor(() => {
      expect(invitation()?.hidden).toBe(false);
    });
    const canvas = document.querySelector('canvas');
    const tag = document.querySelector<HTMLButtonElement>('.neb-tag');
    // At this start time (start + 650) - start is slightly under 650.
    const now = vi.spyOn(performance, 'now').mockReturnValue(374.59499999999855);
    tag?.click();
    now.mockRestore();
    const eye = () => {
      const call = gpu.draw.mock.calls.at(-1) as [Three.Scene, Three.Camera];
      return call[1].position.toArray();
    };
    const original = eye();
    await new Promise(requestAnimationFrame);
    expect(eye()).toEqual(original);
    invitation()?.click();
    const clock = () => document.querySelector<HTMLInputElement>('.neb-track input');
    await waitFor(() => {
      expect(clock()?.value).toBe('0');
    });
    expect(document.querySelector('canvas')).toBe(canvas);
    expect(document.querySelector('.neb-track button')?.textContent).toBe('Play');
    const slider = clock();
    if (!slider) throw new Error('Missing slider');
    for (const stage of document.querySelectorAll<HTMLButtonElement>('.neb-stops button')) {
      stage.click();
      expect(slider.getAttribute('aria-valuetext')).toContain(stage.textContent);
      expect(document.querySelector('.neb-narration a')?.getAttribute('href')).toMatch(/^https:/);
    }
    expect(slider.value).toBe('4');
    click('Replay');
    click('Pause');
    slider.value = '1.75';
    slider.dispatchEvent(new Event('input'));
    click('Hubble films');
    leave();
    expect(document.querySelector('video')).toBeNull();
    expect(clock()?.value).toBe('1.75');
    const fieldEye = eye();
    click('Star lives');
    const startsSmall = name === 'Pillars of Creation' || name === 'HH 47';
    expect(clock()?.getAttribute('aria-label')).toBe(
      startsSmall ? 'Sun-like star' : 'Massive star',
    );
    expect(clock()?.value).toBe('0');
    expect(document.querySelector('.neb-track button')?.textContent).toBe('Play');
    click('Sun-like star');
    const age = clock();
    if (!age) throw new Error('Missing lifetime slider');
    age.value = '1.47';
    age.dispatchEvent(new Event('input'));
    expect(age.getAttribute('aria-valuetext')).toContain('Billions');
    const orbit = eye();
    click('Massive star');
    expect(clock()?.value).toBe('1.47');
    expect(clock()?.getAttribute('aria-valuetext')).toContain('Millions');
    expect(eye()).toEqual(orbit);
    click('Blast');
    click('Sun-like star');
    expect(clock()?.getAttribute('aria-valuetext')).toContain('Planetary nebula');
    click('Core');
    expect(clock()?.getAttribute('aria-valuetext')).toContain('White dwarf');
    click('Massive star');
    expect(clock()?.getAttribute('aria-valuetext')).toContain('Neutron star');
    click('Fallback');
    expect(clock()?.getAttribute('aria-valuetext')).toContain('Black hole');
    expect(document.querySelector('.neb-endings [aria-pressed=true]')?.textContent).toBe(
      'Fallback',
    );
    expect(eye()).toEqual(orbit);
    click('Blast');
    const blast = clock();
    if (!blast) throw new Error('Missing blast slider');
    blast.value = '3.72';
    blast.dispatchEvent(new Event('input'));
    expect(document.querySelector('.neb-narration')?.textContent).toContain('falls back');
    click('Sun-like star');
    expect(document.querySelector('.neb-endings')?.hasAttribute('hidden')).toBe(true);
    click('Massive star');
    expect(clock()?.value).toBe('3.72');
    expect(clock()?.getAttribute('aria-valuetext')).toContain('falls back');
    click('Neutron star');
    expect(clock()?.value).toBe('3.72');
    expect(clock()?.getAttribute('aria-valuetext')).toContain('Core-collapse');
    click('Direct collapse');
    expect(clock()?.value).toBe('3.72');
    expect(clock()?.getAttribute('aria-valuetext')).toBe('Fade · Direct collapse');
    const source = () => document.querySelector<HTMLAnchorElement>('.neb-narration a')?.href;
    expect(source()).toContain('#page=3');
    expect(eye()).toEqual(orbit);
    click('Fallback');
    expect(source()).toContain('#page=4');
    expect(clock()?.value).toBe('3.72');
    click('Direct collapse');
    click('Core');
    expect(clock()?.getAttribute('aria-valuetext')).toContain('Black hole by direct collapse');
    expect(source()).toContain('jpl.nasa.gov');
    click('Sun-like star');
    click('Massive star');
    expect(document.querySelector('.neb-endings [aria-pressed=true]')?.textContent).toBe(
      'Direct collapse',
    );
    click('Replay');
    click('Pause');
    expect(clock()?.value).toBe('0');
    leave();
    expect(document.activeElement?.textContent).toBe('Star lives');
    expect(document.querySelector('.neb-endings')).toBeNull();
    expect(clock()).toBe(slider);
    expect(clock()?.value).toBe('1.75');
    eye().forEach((value, i) => {
      expect(value).toBeCloseTo(Number(fieldEye[i]), 6);
    });
    expect(document.querySelector('canvas')).toBe(canvas);
    leave();
    expect(clock()).toBeNull();
    expect(tag?.getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(invitation());
    eye().forEach((value, i) => {
      expect(value).toBeCloseTo(Number(original[i]), 6);
    });
    leave();
  },
  15000,
);

it('finishes once and returns to the labelled telescope image', async () => {
  stillness();
  openNebulae();
  await waitFor(() => {
    expect(document.querySelector('.neb-tag')).not.toBeNull();
  });
  click('Telescope image');
  click('NGC 3324');
  click('Star cluster');
  await waitFor(() => {
    expect(document.querySelector('.neb-track input')).not.toBeNull();
  });
  const slider = document.querySelector<HTMLInputElement>('.neb-track input');
  if (!slider) throw new Error('Missing slider');
  slider.value = '3.99';
  slider.dispatchEvent(new Event('input'));
  click('Play');
  await waitFor(() => {
    expect(document.querySelector('.neb-track button')?.textContent).toBe('Replay');
  });
  expect(slider.value).toBe('4');
  click('← Carina Nebula');
  expect(document.querySelector('img')?.hidden).toBe(false);
  expect(document.querySelector('.neb-panel strong')?.textContent).toBe('NGC 3324');
  leave();
});
