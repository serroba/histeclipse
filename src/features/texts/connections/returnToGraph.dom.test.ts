// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { visitFromGraph } from './returnToGraph';

afterEach(() => {
  document.body.replaceChildren();
  history.replaceState(null, '');
  vi.restoreAllMocks();
});

function setup() {
  const date = document.createElement('div');
  date.className = 'hud-when';
  const graph = document.createElement('dialog');
  const side = document.createElement('section');
  const source = document.createElement('button');
  side.append(source);
  graph.append(side);
  document.body.append(date, graph);
  graph.showModal();
  const resume = () => {
    graph.showModal();
  };
  const back = () => document.querySelector<HTMLButtonElement>('.cx-return');
  return { graph, side, source, resume, back };
}

it('resumes directly when the same view did not add a history entry', () => {
  const { graph, side, source, resume, back } = setup();
  const go = vi.spyOn(history, 'back');
  history.replaceState({ existing: 1 }, '');
  const trip = visitFromGraph(graph, source, side, 'Earth', vi.fn(), resume);
  expect(graph.open).toBe(false);
  expect(history.state).toEqual({ existing: 1 });
  expect(back()?.textContent).toContain('Earth');
  back()?.click();
  expect(go).not.toHaveBeenCalled();
  expect(trip.signal.aborted).toBe(true);
  expect(graph.open).toBe(true);
  expect(document.activeElement).toBe(source);
  expect(back()).toBeNull();
});

it('follows the selected stop through Back and Forward until the graph is replaced', () => {
  const { graph, side, source, resume, back } = setup();
  const go = vi.spyOn(history, 'back').mockImplementation(vi.fn());
  let origin: unknown;
  const visit = () => {
    origin = history.state;
    history.pushState({ scene: true }, '');
  };
  const trip = visitFromGraph(graph, source, side, '3 / 5 · Mass extinctions', visit, resume);
  const destination: unknown = history.state;
  const pop = (state: unknown) => {
    history.replaceState(state, '');
    window.dispatchEvent(new PopStateEvent('popstate', { state }));
  };
  back()?.click();
  expect(go).toHaveBeenCalledOnce();
  pop(origin);
  expect(back()).toBeNull();
  expect(document.activeElement).toBe(source);
  pop(destination);
  expect(graph.open).toBe(false);
  expect(back()?.textContent).toContain('3 / 5');
  source.remove();
  pop(origin);
  expect(trip.signal.aborted).toBe(true);
  expect(back()).toBeNull();
});

it('keeps a single return control accessible inside the open evidence dialog', async () => {
  const { graph, side, source, resume, back } = setup();
  const sheet = document.createElement('dialog');
  sheet.className = 'why-dialog';
  const header = document.createElement('header');
  header.className = 'famous-header';
  sheet.append(header);
  document.body.append(sheet);
  const trip = visitFromGraph(
    graph,
    source,
    side,
    'Earth',
    () => {
      sheet.showModal();
    },
    resume,
  );
  expect(header.nextElementSibling).toBe(back());
  sheet.close();
  await vi.waitFor(() => {
    expect(back()?.previousElementSibling?.className).toBe('hud-when');
  });
  trip.abort();
  sheet.showModal();
  expect(back()).toBeNull();
});
