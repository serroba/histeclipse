// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { SURFACE_PRIORITY, type LayerHost } from './layerHost';
import { ringPins, type RingPin } from './ringPins';

describe('the names that open a card (#2079, #2081)', () => {
  it('are buttons on their places, laid out again only when they change', () => {
    const show =
      vi.fn<(labels: { element: HTMLElement; point: unknown; anchor?: number }[] | null) => void>();
    const surfaceLabels = vi.fn(() => ({ show }));
    const layer = ringPins({ kind: 'mine', priority: 'mines', what: 'a Roman mine' })({
      container: document.createElement('div'),
      pickable: vi.fn(),
      surfaceLabels,
    } as unknown as LayerHost);
    const named: RingPin[] = [{ index: 7, label: 'Laurion', at: [37.71, 24.012] }];
    layer.update(named);
    layer.update([...named]);
    expect(show).toHaveBeenCalledTimes(1);
    expect(surfaceLabels).toHaveBeenCalledWith(SURFACE_PRIORITY.mines, expect.anything());
    const [pin] = show.mock.lastCall?.[0] ?? [];
    expect(pin?.element.className).toBe('empire-label ring-pin mine-pin');
    expect(pin?.element.dataset['pick']).toBe('mine:7');
    expect(pin?.element.getAttribute('aria-label')).toBe('Laurion, a Roman mine: details');
    expect(pin?.point).toEqual({ latitude: 37.71, longitude: 24.012 });
    expect(pin?.anchor).toBe(8.5);
    layer.update(null);
    expect(show.mock.lastCall?.[0]).toBeNull();
  });
});
