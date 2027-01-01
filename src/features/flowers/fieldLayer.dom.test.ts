// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { flowerFieldLayer } from './fieldLayer';

function globe() {
  const app = document.createElement('div');
  const container = document.createElement('div');
  app.append(container);
  let frame: () => void = vi.fn();
  const show = vi.fn<(pins: readonly SurfacePin[] | null) => void>();
  const layer = flowerFieldLayer({
    container,
    pickable: vi.fn(),
    surfaceLabels: () => ({ show }),
    afterRender: (callback: () => void) => {
      frame = callback;
    },
  } as unknown as LayerHost);
  return {
    container,
    layer,
    show,
    render: () => {
      frame();
    },
  };
}

const cell = {
  group: 'flowering-plants',
  latitude: 32.5,
  longitude: -7.5,
  count: 4,
  genera: [],
} as const;

it('draws a flowering-plant cell as flower:field, and says how many are shown', () => {
  const { container, layer, show } = globe();
  layer.update([cell]);
  expect(container.dataset['flowerField']).toBe('1');
  const button = show.mock.calls.at(-1)?.[0]?.[0]?.element;
  expect(button?.textContent).toBe('4');
  expect(button?.dataset['pick']).toBe('flower:field:32.5:-7.5');
  expect(button?.className).toContain('is-flowering-plants');
  layer.update(null);
  expect(container.dataset['flowerField']).toBe('off');
});
