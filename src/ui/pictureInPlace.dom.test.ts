// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { element } from './dom';
import { largeWidth } from './pictureInPlace';
import { sourceImage } from './sourceImage';

const page = 'https://museum.example/specimen';
const copy = 'https://museum.example/small.jpg';
const large = 'https://museum.example/large.jpg';

/** Told when what is observed changes size, as the browser does. */
let sizes: (() => void)[] = [];

beforeEach(() => {
  sizes = [];
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(changed: () => void) {
        sizes.push(changed);
      }
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
});

afterEach(() => {
  document.body.replaceChildren();
  // A picture left large hears that its story is gone.
  for (const changed of sizes) changed();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** A story in the corner: its name with a button, what is told, a picture, and more. */
function story(teller = 'sky-notes') {
  const image = element('img', { src: copy, alt: 'The skull' });
  const put = element('button', { type: 'button', class: 'thing-put' }, '×');
  const text = element('p', {}, 'What was found.');
  const figure = element(
    'figure',
    {},
    sourceImage(image, { page, credit: 'A. Keeper', large }),
    element('figcaption', {}, 'A. Keeper'),
  );
  const body = element('div', { class: 'heart-body' }, text, figure);
  const name = element('header', { class: 'thing-name' }, put);
  const corner = element('section', { class: teller }, name, body);
  const resized = vi.fn();
  const main = element('main', {}, corner);
  main.addEventListener('science-resize', resized);
  document.body.append(main);
  const find = (selector: string) => corner.querySelector<HTMLElement>(selector);
  return {
    image,
    put,
    text,
    figure,
    body,
    corner,
    resized,
    find,
    preview: () => find('.source-preview'),
    isLarge: () => corner.querySelector('[data-large]') !== null,
    marks: () => document.querySelectorAll('[data-around], [data-kept], [data-large]').length,
  };
}

function escape(at: Element = document.body): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  at.dispatchEvent(event);
  return event;
}

const settled = () => new Promise((done) => setTimeout(done, 0));

describe('a picture in a story', () => {
  it('Given a tap, Then it grows where it is, with its source, its credit and the way back', () => {
    const { corner, body, figure, find, preview, isLarge, resized } = story();
    preview()?.click();
    expect(document.querySelector('dialog')).toBeNull();
    expect(isLarge()).toBe(true);
    // The corner and what is between it and the picture stay; all else in them is set aside.
    expect(corner.hasAttribute('data-around')).toBe(true);
    expect(body.hasAttribute('data-around')).toBe(true);
    expect(figure.hasAttribute('data-kept')).toBe(true);
    expect(preview()?.getAttribute('href')).toBe(page);
    expect(preview()?.getAttribute('aria-label')).toBe('Make smaller: The skull');
    expect(find('figcaption')?.textContent).toBe('A. Keeper');
    const links = [...corner.querySelectorAll('.source-direct')].map((each) => [
      each.textContent,
      each.getAttribute('href'),
    ]);
    expect(links).toEqual([
      ['Image source ↗', page],
      ['Full size ↗', large],
    ]);
    expect(resized).toHaveBeenCalledOnce();
  });

  it.each(['a second tap', 'its button', 'Escape'])(
    'Given %s, Then it is small again and the story is where it was left',
    (way) => {
      const { image, corner, find, preview, isLarge, marks, resized } = story();
      corner.scrollTop = 40;
      preview()?.focus();
      preview()?.click();
      expect(corner.scrollTop).toBe(0);
      if (way === 'a second tap') preview()?.click();
      else if (way === 'its button') find('.source-small')?.click();
      else expect(escape().defaultPrevented).toBe(true);
      expect(isLarge()).toBe(false);
      expect(marks()).toBe(0);
      expect(find('.source-small')).toBeNull();
      expect(corner.querySelectorAll('.source-direct')).toHaveLength(1);
      expect(preview()?.contains(image)).toBe(true);
      expect(preview()?.getAttribute('aria-label')).toBe('Enlarge image: The skull');
      expect(image.hasAttribute('style')).toBe(false);
      expect(corner.scrollTop).toBe(40);
      expect(document.activeElement).toBe(preview());
      expect(resized).toHaveBeenCalledTimes(2);
    },
  );

  it('Given Escape, Then only the picture has the key, and the next one is the story’s', () => {
    const { preview } = story();
    const heard = vi.fn();
    document.addEventListener('keydown', heard);
    preview()?.click();
    escape();
    expect(heard).not.toHaveBeenCalled();
    expect(escape().defaultPrevented).toBe(false);
    expect(heard).toHaveBeenCalledOnce();
    document.removeEventListener('keydown', heard);
  });

  it('Given Escape in a menu elsewhere, or under a dialog, Then the picture stays large', () => {
    const { preview, isLarge } = story();
    preview()?.click();
    const menu = element('button', { type: 'button' });
    document.body.append(menu);
    escape(menu);
    const dialog = element('dialog', { open: '' });
    document.body.append(dialog);
    escape();
    dialog.remove();
    const other = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
    document.body.dispatchEvent(other);
    expect(isLarge()).toBe(true);
  });
});

describe('the larger file', () => {
  it('Given it arrives, Then it takes the place of the displayed copy until the picture is small', async () => {
    const { image, preview, find } = story();
    const asked = vi.spyOn(document, 'createElement');
    preview()?.click();
    const made = asked.mock.results.map(({ value }: { value?: unknown }) => value);
    const file = made.find((each) => each instanceof HTMLImageElement);
    expect(file?.getAttribute('src')).toBe(large);
    expect(file?.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(preview()?.contains(image)).toBe(true);
    file?.dispatchEvent(new Event('load'));
    await vi.waitFor(() => {
      expect(preview()?.querySelector('img')).toBe(file);
    });
    find('.source-small')?.click();
    expect(preview()?.querySelector('img')).toBe(image);
  });

  it('Given the displayed copy is the largest there is, Then nothing more is asked for', () => {
    const { image, preview } = story();
    vi.spyOn(image, 'currentSrc', 'get').mockReturnValue(large);
    const asked = vi.spyOn(document, 'createElement');
    preview()?.click();
    expect(asked).not.toHaveBeenCalledWith('img');
  });

  it('Given it cannot be had, Then the displayed copy stays, and is what opens full size', async () => {
    const { image, preview, corner } = story();
    const asked = vi.spyOn(document, 'createElement');
    preview()?.click();
    const made = asked.mock.results.map(({ value }: { value?: unknown }) => value);
    made.find((each) => each instanceof HTMLImageElement)?.dispatchEvent(new Event('error'));
    await vi.waitFor(() => {
      expect([...corner.querySelectorAll('a')].at(-1)?.getAttribute('href')).toBe(copy);
    });
    expect(preview()?.contains(image)).toBe(true);
  });

  it('Given it arrives once the picture is small again, Then the displayed copy stays', async () => {
    const { image, preview } = story();
    const asked = vi.spyOn(document, 'createElement');
    preview()?.click();
    const made = asked.mock.results.map(({ value }: { value?: unknown }) => value);
    preview()?.click();
    made.find((each) => each instanceof HTMLImageElement)?.dispatchEvent(new Event('load'));
    await settled();
    await settled();
    expect(preview()?.querySelector('img')).toBe(image);
  });
});

describe('a story that changes around it', () => {
  it('Given a press on what the story still shows, Then the picture is small before that is done', () => {
    const { put, figure, preview, isLarge } = story();
    const was: boolean[] = [];
    put.addEventListener('click', () => was.push(isLarge()));
    preview()?.click();
    figure.querySelector('figcaption')?.click();
    expect(isLarge()).toBe(true);
    put.click();
    expect(was).toEqual([false]);
  });

  it('Given another story told in its place, Then nothing of the picture is left', async () => {
    const { corner, preview, marks } = story();
    preview()?.click();
    corner.replaceChildren(element('p', {}, 'Another find.'));
    await vi.waitFor(() => {
      expect(marks()).toBe(0);
    });
    expect(escape().defaultPrevented).toBe(false);
  });

  it('Given the story leaves with the view, Then the picture is small when it comes back', () => {
    const { corner, preview, isLarge } = story();
    preview()?.click();
    for (const changed of sizes) changed();
    expect(isLarge()).toBe(true);
    corner.style.display = 'none';
    for (const changed of sizes) changed();
    expect(isLarge()).toBe(false);
  });
});

describe('its size', () => {
  const room = { width: 560, height: 400 };

  it.each([
    ['one that fits whole and well larger', { width: 800, height: 600 }, 200, 533],
    [
      'a tall one, which would hardly grow whole: as wide as its frame',
      { width: 740, height: 1000 },
      207,
      560,
    ],
    ['a very wide one: no more than four times', { width: 4000, height: 400 }, 400, 1600],
    [
      'one that nearly fills its frame already: larger all the same',
      { width: 560, height: 400 },
      500,
      800,
    ],
  ])('Given %s', (_, natural, from, wide) => {
    expect(Math.round(largeWidth(natural, room, from))).toBe(wide);
  });

  it('Given a tap on a detail, Then what was tapped is in the middle of the frame', () => {
    const { image, preview } = story();
    vi.spyOn(image, 'naturalWidth', 'get').mockReturnValue(1000);
    vi.spyOn(image, 'naturalHeight', 'get').mockReturnValue(500);
    vi.spyOn(image, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 100));
    const frame = preview();
    if (frame === null) throw new Error('no frame');
    vi.spyOn(frame, 'clientWidth', 'get').mockReturnValue(210);
    vi.spyOn(frame, 'scrollWidth', 'get').mockReturnValue(800);
    vi.spyOn(frame, 'clientHeight', 'get').mockReturnValue(400);
    vi.spyOn(frame, 'scrollHeight', 'get').mockReturnValue(400);
    const at = { clientX: 150, clientY: 50, detail: 1, bubbles: true, cancelable: true };
    image.dispatchEvent(new MouseEvent('click', at));
    expect(frame.scrollLeft).toBe(0.75 * 800 - 105);
    expect(image.style.width).toBe('800px');
    // Turned on its side, the phone gives it another frame.
    image.style.width = '';
    window.dispatchEvent(new Event('resize'));
    expect(image.style.width).toBe('800px');
  });

  it.each([
    ['cropped to its frame: it is wider than that already', 'cover', 2000],
    ['whole in its frame, with room beside it', 'contain', 500],
  ])('Given one shown %s, Then it grows from what was drawn of it', (_, objectFit, wide) => {
    const { image, preview } = story();
    image.style.objectFit = objectFit;
    vi.spyOn(image, 'naturalWidth', 'get').mockReturnValue(4000);
    vi.spyOn(image, 'naturalHeight', 'get').mockReturnValue(1000);
    // Drawn 500 px wide to cover this, or 125 to be whole in it: four times that at most.
    vi.spyOn(image, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 125, 125));
    const frame = preview();
    if (frame === null) throw new Error('no frame');
    vi.spyOn(frame, 'clientWidth', 'get').mockReturnValue(150);
    frame.click();
    expect(image.style.width).toBe(`${String(wide)}px`);
  });

  it('Given a story that hangs from its top, Then it grows down from there, and the corner up', () => {
    for (const [teller, translate] of [
      ['life-panel', '0 0px'],
      ['sky-notes', '0 -90px'],
    ] as const) {
      const { corner, preview } = story(teller);
      vi.spyOn(corner, 'getBoundingClientRect')
        .mockReturnValueOnce(new DOMRect(0, 400, 326, 200))
        .mockReturnValue(new DOMRect(0, 290, 600, 400));
      const animate = vi.spyOn(corner, 'animate');
      preview()?.click();
      expect(animate.mock.lastCall?.[0]).toMatchObject([
        { width: '326px', height: '200px', translate },
        { width: '600px', height: '400px', translate: '0 0' },
      ]);
    }
  });

  it('Given a reader who wants less motion, Then it grows at once', () => {
    const { corner, preview } = story();
    vi.spyOn(window, 'matchMedia').mockReturnValue(
      Object.assign(new EventTarget(), { matches: true }) as MediaQueryList,
    );
    const animate = vi.spyOn(corner, 'animate');
    preview()?.click();
    expect(animate).not.toHaveBeenCalled();
  });
});

describe('where it grows', () => {
  it.each(['life-panel', 'life-card'])('Given Life’s %s, Then there too', (teller) => {
    const { preview, isLarge } = story(teller);
    preview()?.click();
    expect(isLarge()).toBe(true);
  });

  it('Given a page over the view, Then the picture opens over that page, as before', () => {
    const { corner, preview, isLarge } = story();
    document.body.append(element('dialog', { open: '' }, corner));
    preview()?.click();
    expect(isLarge()).toBe(false);
    expect(document.querySelector('dialog.source-view')).not.toBeNull();
  });
});
