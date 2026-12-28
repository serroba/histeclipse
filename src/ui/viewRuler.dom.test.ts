// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { evenTrack } from './railScale';
import { viewRuler, type RulerView } from './viewRuler';

const near = { distance: 10, label: 'Star', title: 'The star' };
const far = { distance: 1000, label: 'Planets', title: 'Its planets' };
const view: RulerView = {
  scale: evenTrack(1, 10_000, [near, far]),
  kilometres: (distance) => distance * 1000,
  from: 'from the star',
  meaning: (km) => `${String(km)} steps`,
};

function build() {
  const go = vi.fn<(distance: number, transition: 'glide' | 'instant') => void>();
  const field = document.createElement('div');
  const ruler = viewRuler(view, field, go);
  document.body.replaceChildren(field, ruler.node);
  const find = (selector: string) => {
    const found = ruler.node.querySelector<HTMLElement>(selector);
    if (found === null) throw new Error(selector);
    return found;
  };
  return { go, ruler, find };
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn() }));
});

describe('the ruler of a view with a camera of its own', () => {
  it('says how far off the camera is, and what that means on a tap', () => {
    const { ruler, find } = build();
    ruler.say(1000);
    expect(find('.zoom-reading').textContent).toBe('1,000,000 km');
    expect(find('.zoom-reading').title).toContain('1000000 steps');
    expect(find('.zoom-slider').getAttribute('aria-valuetext')).toBe('1,000,000 km from the star');
    expect(find('[aria-pressed="true"]').textContent).toBe('Planets');
  });

  it('glides to a stop and by a tenth of the ruler, and follows the slider at once', () => {
    const { ruler, find, go } = build();
    ruler.say(1000);
    find('.zoom-stop').click();
    expect(go).toHaveBeenLastCalledWith(10, 'glide');
    find('[aria-label="Zoom in"]').click();
    expect(go.mock.lastCall?.[0]).toBeCloseTo(1000 / 10 ** 0.4, 6);
    find('[aria-label="Zoom out"]').click();
    expect(go.mock.lastCall?.[0]).toBeCloseTo(1000 * 10 ** 0.4, 6);
    const slider = find('.zoom-slider');
    if (!(slider instanceof HTMLInputElement)) throw new Error('no slider');
    slider.value = '1000';
    slider.dispatchEvent(new Event('input'));
    expect(go).toHaveBeenLastCalledWith(expect.closeTo(10_000, 6), 'instant');
  });

  it('measures something else when the camera goes to it', () => {
    const { ruler, find } = build();
    ruler.say(1000);
    ruler.measure({
      scale: evenTrack(1, 1000, [{ ...near, label: 'Planet' }]),
      kilometres: (distance) => distance * 149_597_870.7,
      from: 'from the planet',
    });
    ruler.say(1000);
    expect(find('.zoom-stop').textContent).toBe('Planet');
    expect(find('.zoom-reading').textContent).toBe('1,000 AU');
    expect(find('.zoom-reading').title).toContain('from the Earth to the Sun');
  });
});
