// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { layOutPage, type PageParts } from './pageLayout';

/** A part standing for the real one, named so the test can find where it went. */
const part = (name: string): HTMLElement => {
  const node = document.createElement('span');
  node.dataset['part'] = name;
  return node;
};

function parts(): PageParts {
  return {
    under: [part('globe')],
    header: {
      home: './',
      tools: [part('explore')],
      moreTools: [part('fullView')],
      date: part('date'),
      time: part('time'),
      context: part('context'),
      detail: part('detail'),
      welcome: part('welcome'),
      actions: [part('chips')],
      viewSwitch: part('viewSwitch'),
      skyControls: [],
      bodySwitches: [],
      skyCaptions: [],
      recordsBanner: part('records'),
      sources: part('sources'),
      textsHere: part('textsHere'),
      evidence: part('evidence'),
    },
    between: [part('notices')],
    bottom: {
      eclipseCard: part('eclipseCard'),
      eclipseScrubber: part('scrubber'),
      holocene: [part('years')],
      deepBar: part('deepBar'),
    },
    over: [part('dialog')],
  };
}

const named = (root: ParentNode, name: string) => root.querySelector(`[data-part="${name}"]`);

describe('laying out the page', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
    document.body.replaceChildren();
  });

  it('Then the header, the bottom bar and the layers between and over them go in order', () => {
    const root = document.createElement('div');
    const layout = layOutPage(root, parts());
    const order = [...root.children].map((child) =>
      child instanceof HTMLElement ? (child.dataset['part'] ?? child.className) : '',
    );
    // The tour first, so the first Tab reaches it (#1593); then the page's own.
    expect(order.slice(0, 3)).toEqual(['tour-ring', 'tour', 'visually-hidden']);
    expect(order.slice(3, 8)).toEqual(['globe', 'hud', 'notices', 'bottom', 'dialog']);
    expect(named(layout.hud.querySelector('.hud-tools') ?? root, 'explore')).not.toBeNull();
    expect(named(layout.hudActions, 'chips')).not.toBeNull();
    expect(named(layout.bottom.querySelector('.holocene-bar') ?? root, 'years')).not.toBeNull();
    const clock = document.createElement('section');
    const note = document.createElement('p');
    layout.add(clock, 'timeline');
    layout.add(note);
    expect(clock.parentNode).toBe(layout.bottom);
    expect(note.parentNode).toBe(root);
    // A layer's key goes in the years' bar, over the track where there is one (#2212).
    const [first, second] = [document.createElement('div'), document.createElement('div')];
    const bar = layout.bottom.querySelector('.holocene-bar');
    layout.add(first, 'years');
    expect(bar?.lastChild).toBe(first);
    first.className = 'history-track';
    layout.add(second, 'years');
    expect(first.previousSibling).toBe(second);
  });

  it('Then the first visit tour is on the page, to be taken again from beside Sources', () => {
    const root = document.createElement('div');
    const layout = layOutPage(root, parts());
    expect(root.querySelector('[data-testid="tour"]')).not.toBeNull();
    const more = layout.hud.querySelector('.hud-more');
    expect(more?.querySelector('.tour-replay')?.textContent).toBe('Show me around');
  });

  it('Given a bare first visit, Then the tour starts once the page has drawn', () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) => {
      frames.push(frame);
      return frames.length;
    });
    const root = document.createElement('div');
    document.body.append(root);
    layOutPage(root, parts());
    // The years bar has a size, as laid out; the stubs elsewhere have none and are passed over.
    const bar = root.querySelector('.holocene-bar');
    const scale = document.createElement('div');
    scale.className = 'time-scale';
    scale.getBoundingClientRect = () => new DOMRect(0, 0, 400, 30);
    bar?.append(scale);
    frames.shift()?.(0);
    frames.shift()?.(0);
    expect(root.querySelector<HTMLElement>('[data-testid="tour"]')?.hidden).toBe(false);
    vi.restoreAllMocks();
  });
  it('Given a page still loading, Then the tour waits for it to load before starting', () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) => {
      frames.push(frame);
      return frames.length;
    });
    const root = document.createElement('div');
    document.body.append(root);
    layOutPage(root, parts());
    expect(frames).toEqual([]);
    window.dispatchEvent(new Event('load'));
    expect(frames).toHaveLength(1);
    vi.restoreAllMocks();
  });
});
