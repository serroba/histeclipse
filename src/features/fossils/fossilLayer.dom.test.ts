// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import type { LayerHost, SurfacePin } from '../../globe/layerHost';
import { fossilLayer } from './fossilLayer';

function globe() {
  const app = document.createElement('div');
  const container = document.createElement('div');
  app.append(container);
  let frame: () => void = vi.fn();
  const show = vi.fn<(pins: readonly SurfacePin[] | null) => void>();
  const layer = fossilLayer({
    container,
    pickable: vi.fn(),
    surfaceLabels: () => ({ show }),
    afterRender: (callback: () => void) => {
      frame = callback;
    },
  } as unknown as LayerHost);
  return {
    app,
    container,
    layer,
    show,
    render: () => {
      frame();
    },
  };
}

const cell = { group: 'dinosaurs', latitude: 30, longitude: 15, count: 4, genera: [] } as const;

it('measures only the latest interval on landing and keeps its pick targets', () => {
  const { app, container, layer, show, render } = globe();
  layer.update([cell]);
  layer.update([cell]);
  app.toggleAttribute('data-fossil-flight', true);
  layer.update([]);
  render();
  layer.update([{ ...cell, count: 9 }]);
  render();
  expect(show).toHaveBeenCalledOnce();
  app.toggleAttribute('data-fossil-flight', false);
  render();
  render();
  expect(show).toHaveBeenCalledTimes(2);
  expect(container.dataset['fossils']).toBe('1');
  const button = show.mock.calls.at(-1)?.[0]?.[0]?.element;
  expect(button?.textContent).toBe('9');
  expect(button?.dataset['pick']).toBe('fossil:dinosaurs:30:15');
  expect(button?.style.width).toBe('25px');
});

it('drops a pending interval when fossils are turned off under the tree', () => {
  const { app, container, layer, show, render } = globe();
  app.toggleAttribute('data-fossil-flight', true);
  layer.update([cell]);
  layer.update(null);
  app.toggleAttribute('data-fossil-flight', false);
  render();
  expect(show).toHaveBeenCalledExactlyOnceWith(null);
  expect(container.dataset['fossils']).toBe('off');
});
