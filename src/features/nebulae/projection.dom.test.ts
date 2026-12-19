// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { volume } from './cloud';
import { particles } from './projection';

it.each(['carina', 'lagoon', 'pillars'] as const)(
  'uses the loaded %s field and a three-dimensional dust volume',
  async (id) => {
    const photo = document.createElement('img');
    vi.spyOn(photo, 'naturalWidth', 'get').mockReturnValue(1200);
    const model = particles(await volume(id), id, photo);
    const draw = vi.fn();
    expect(model.dust.visible).toBe(false);
    expect(model.atmosphere.visible).toBe(false);
    const release = vi.spyOn(model.atmosphere.material, 'dispose');
    model.listen(draw);
    expect(draw).toHaveBeenCalledOnce();
    expect(model.dust.visible).toBe(true);
    expect(model.atmosphere.visible).toBe(true);
    expect(model.atmosphere.renderOrder).toBeLessThan(model.dust.renderOrder);
    model.dust.geometry.computeBoundingBox();
    const bounds = model.dust.geometry.boundingBox;
    if (!bounds) throw new Error('Missing dust volume');
    expect(bounds.max.z - bounds.min.z).toBeGreaterThan(0.5);
    model.dispose();
    expect(release).toHaveBeenCalledOnce();
  },
);

it('redraws when an image loads late and ignores events after disposal', async () => {
  const cloud = await volume('carina');
  for (const cancelled of [false, true]) {
    const photo = document.createElement('img');
    const model = particles(cloud, 'carina', photo);
    const draw = vi.fn();
    model.listen(draw);
    if (cancelled) model.dispose();
    photo.dispatchEvent(new Event('load'));
    expect(model.dust.visible).toBe(!cancelled);
    expect(model.atmosphere.visible).toBe(!cancelled);
    expect(draw).toHaveBeenCalledTimes(cancelled ? 0 : 1);
    if (!cancelled) model.dispose();
  }
});
