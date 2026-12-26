// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { CURVES, STORIES } from '../../state/layerCatalog';
import { futuresOpened } from '../../state/yearsAhead';
import { createCurvesMenu } from '../../ui/curvesMenu';
import { aheadOpener } from './layerRows';
import { createLayersPanel } from './layersPanel';

const nothing = () => undefined;

describe('the Layers panel opened from elsewhere (#752)', () => {
  it('Given it opened from the dock’s Add, Then closing it gives the focus back there', () => {
    const panel = createLayersPanel(nothing, nothing, nothing);
    const add = document.createElement('button');
    document.body.append(panel.button, panel.dialog, add);
    panel.open(add);
    expect(panel.dialog.open).toBe(true);
    expect(panel.button.getAttribute('aria-expanded')).toBe('true');
    panel.dialog.querySelector<HTMLButtonElement>('button')?.focus();
    panel.dialog.close();
    panel.dialog.dispatchEvent(new Event('close'));
    expect(document.activeElement).toBe(add);
    expect(panel.button.getAttribute('aria-expanded')).toBe('false');
    // Opened from Layers again, it goes back to Layers.
    panel.button.click();
    panel.dialog.querySelector<HTMLButtonElement>('button')?.focus();
    panel.button.click();
    panel.dialog.dispatchEvent(new Event('close'));
    expect(document.activeElement).toBe(panel.button);
    panel.button.remove();
    panel.dialog.remove();
    add.remove();
  });

  it('Given the reader went on elsewhere, Then closing it leaves the focus where it is', () => {
    const panel = createLayersPanel(nothing, nothing, nothing);
    const add = document.createElement('button');
    const elsewhere = document.createElement('input');
    document.body.append(panel.button, panel.dialog, add, elsewhere);
    panel.open(add);
    elsewhere.focus();
    panel.dialog.close();
    panel.dialog.dispatchEvent(new Event('close'));
    expect(document.activeElement).toBe(elsewhere);
    for (const each of [panel.button, panel.dialog, add, elsewhere]) each.remove();
  });
});

describe('the Layers panel and an event’s clock (#1700)', () => {
  it('Given the panel opens, Then the page is marked so the clock gives way, until it closes', () => {
    const panel = createLayersPanel(nothing, nothing, nothing);
    document.body.append(panel.button, panel.dialog);
    panel.button.click();
    expect(document.documentElement.dataset['layersOpen']).toBe('');
    panel.dialog.close();
    panel.dialog.dispatchEvent(new Event('close'));
    expect(document.documentElement.dataset['layersOpen']).toBeUndefined();
    panel.button.remove();
    panel.dialog.remove();
  });
});

describe('a row with nothing here says what its chip says (#751)', () => {
  it('Given ozone on in 1977, a gap in its record, Then its row is greyed, says so, and goes to 1979', () => {
    const panel = createLayersPanel(nothing, nothing, nothing);
    const went: string[] = [];
    panel.render({
      layers: new Set(['ozone']),
      borders: 'cliopatria',
      year: 1977,
      present: 2026,
      span: 'years',
      visible: true,
      absent: new Map([
        [
          'ozone',
          {
            why: 'none in 1977 CE',
            step: { label: 'Go to 1979 CE', run: () => went.push('1979') },
          },
        ],
      ]),
    });
    const note = panel.dialog.querySelector('[data-testid="layer-note-ozone"]');
    expect(note?.textContent).toBe('Nothing here: none in 1977 CE.');
    const item = note?.closest('.layer-item');
    expect(item?.classList.contains('is-elsewhere')).toBe(true);
    const go = item?.querySelector<HTMLButtonElement>('.layer-action');
    expect(go?.hidden).toBe(false);
    expect(go?.textContent).toBe('Go to 1979 CE');
    go?.click();
    expect(went).toEqual(['1979']);
  });
});

describe('the way to the stories of life (#2246)', () => {
  const setup = () => {
    const stories = vi.fn();
    const panel = createLayersPanel(nothing, nothing, nothing, undefined, stories);
    document.body.replaceChildren(panel.button, panel.dialog);
    panel.button.click();
    const door = panel.dialog.querySelector<HTMLButtonElement>('.layer-stories');
    const box = panel.dialog.querySelector<HTMLInputElement>('.layers-filter');
    if (door === null || box === null) throw new Error('no way to the stories');
    const type = (text: string): void => {
      box.value = text;
      box.dispatchEvent(new Event('input'));
    };
    const shown = (): string[] =>
      [...panel.dialog.querySelectorAll<HTMLElement>('.layer-item')]
        .filter((item) => item.hidden !== true)
        .map((item) => item.querySelector('.layer-name')?.textContent ?? '');
    return { stories, panel, door, type, shown };
  };

  it('offers the maps of life and one way to its stories, none of them a row', () => {
    const { door, shown } = setup();
    expect(door.closest('fieldset')?.querySelector('legend')?.textContent).toBe('Life');
    expect(shown()).toContain('Fossils');
    for (const { label } of STORIES) expect(shown()).not.toContain(label);
  });

  it('Given a story’s name typed, Then the way to the stories is what is found', () => {
    const { door, type, shown } = setup();
    for (const { label } of STORIES) {
      type(label);
      expect(door.hidden, label).toBe(false);
    }
    expect(shown()).toEqual([]);
    type('ozone');
    expect(door.hidden).toBe(true);
    expect(door.closest('fieldset')?.hidden).toBe(true);
  });

  it('Given it is tapped, Then Layers closes before the stories open', () => {
    const { stories, panel, door } = setup();
    stories.mockImplementation(() => {
      expect(panel.dialog.open).toBe(false);
    });
    door.click();
    expect(stories).toHaveBeenCalledOnce();
  });
});

describe('the way to the curves through time (#2245)', () => {
  it('Given a curve’s name typed, Then the way to Curves is found in Climate; tapped, Layers closes and the bar’s list opens', () => {
    const panel = createLayersPanel(nothing, nothing, nothing);
    const menu = createCurvesMenu(nothing, () => document.createElement('button'));
    menu.render('years', new Set());
    const bar = document.createElement('div');
    bar.className = 'holocene-bar';
    bar.append(menu.root);
    document.body.replaceChildren(panel.button, panel.dialog, bar);
    panel.button.click();
    const door = [...panel.dialog.querySelectorAll<HTMLButtonElement>('.layer-stories')].find(
      (each) => each.textContent.includes('Curves through time'),
    );
    const box = panel.dialog.querySelector<HTMLInputElement>('.layers-filter');
    if (door === undefined || box === null) throw new Error('no way to the curves');
    expect(door.closest('fieldset')?.querySelector('legend')?.textContent).toBe('Climate');
    // And by what explains one, offered on its strip.
    for (const label of [...CURVES.map((curve) => curve.label), 'Carbon-14 made in the sky']) {
      box.value = label;
      box.dispatchEvent(new Event('input'));
      expect(door.hidden, label).toBe(false);
    }
    door.click();
    expect(panel.dialog.open).toBe(false);
    expect(menu.root.querySelector<HTMLElement>('.curves-list')?.hidden).toBe(false);
  });
});

describe('the signpost to Climate futures (#2286)', () => {
  it('Given a search for the future, Then a way there and no switch: it names the year, and Layers closes', () => {
    const context = { step: vi.fn(), store: { set: vi.fn() } };
    const open = aheadOpener(context);
    const panel = createLayersPanel(nothing, nothing, nothing, undefined, undefined, open);
    document.body.replaceChildren(panel.button, panel.dialog);
    panel.button.click();
    const door = [...panel.dialog.querySelectorAll<HTMLButtonElement>('.layer-stories')].find(
      (each) => each.textContent.includes('Climate futures'),
    );
    const box = panel.dialog.querySelector<HTMLInputElement>('.layers-filter');
    if (door === undefined || box === null) throw new Error('no signpost');
    const names = [...panel.dialog.querySelectorAll('.layer-name')].map((each) => each.textContent);
    expect(names).not.toContain('Climate futures');
    for (const word of ['futures', 'climate', 'emissions']) {
      box.value = word;
      box.dispatchEvent(new Event('input'));
      expect(door.hidden, word).toBe(false);
    }
    const view = { layers: new Set<never>(), borders: 'cliopatria', present: 2100 } as const;
    panel.render({ ...view, year: 1950, span: 'years', visible: true });
    expect(door.textContent).toContain('Go to 2050');
    panel.render({ ...view, year: 2070, span: 'years', visible: true });
    expect(door.textContent).toContain('Open for 2070');
    panel.render({ ...view, year: 2070, span: 'ice', visible: true });
    expect(door.textContent).toContain('Go to 2050');
    door.click();
    // A step of its own, then the years ahead with the panel open.
    expect(context.step).toHaveBeenCalledOnce();
    expect(context.store.set).toHaveBeenCalledExactlyOnceWith(futuresOpened);
    expect(panel.dialog.open).toBe(false);
  });
});
