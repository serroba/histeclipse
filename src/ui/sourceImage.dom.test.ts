// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest';
import { element } from './dom';
import { sourceImage } from './sourceImage';

afterEach(() => {
  document.body.replaceChildren();
});

const page = 'https://commons.wikimedia.org/wiki/File:Kulindadromeus_elements.jpg';
const original = 'https://upload.wikimedia.org/wikipedia/commons/8/85/Kulindadromeus_elements.jpg';
const thumb =
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Kulindadromeus_elements.jpg/960px-Kulindadromeus_elements.jpg';

function mount(src: string, href = page) {
  const image = element('img', { src, alt: 'Museum display' });
  const content = sourceImage(image, { page: href, credit: 'Kumiko' });
  document.body.append(content);
  return image;
}

it('links to the exact file page and requests the Commons original only when opened', () => {
  const image = mount(thumb);
  expect(image.closest('a')?.href).toBe(page);
  expect(document.querySelector('.source-direct')?.getAttribute('href')).toBe(page);
  expect(document.querySelector('dialog')).toBeNull();
  image.click();
  const modal = document.querySelector('dialog');
  expect(modal?.open).toBe(true);
  expect(modal?.querySelector('img')?.src).toBe(original);
  expect(modal?.querySelector('img')?.closest('a')?.href).toBe(page);
  expect(modal?.textContent).toContain('Kumiko');
  modal?.querySelector('button')?.click();
  expect(modal?.open).toBe(false);
});

it('keeps the museum link available when GBIF cannot serve the large copy or thumbnail', () => {
  const url = 'https://api.gbif.org/v1/image/cache/480x/occurrence/123/media/abc';
  const museum = 'https://collections.peabody.yale.edu/search/Record/YPM-1';
  mount(url, museum).click();
  const large = document.querySelector('dialog img');
  expect(large?.getAttribute('src')).toBe(url.replace('480x', '1200x'));
  large?.dispatchEvent(new Event('error'));
  expect(large?.getAttribute('src')).toBe(url);
  large?.dispatchEvent(new Event('error'));
  expect(document.querySelector('dialog img')).toBeNull();
  expect(document.querySelector('dialog header a')?.getAttribute('href')).toBe(museum);
});

it('allows modified clicks to open the source directly', () => {
  const link = mount(thumb).closest('a');
  const click = new MouseEvent('click', { ctrlKey: true, cancelable: true });
  link?.addEventListener('click', (event) => {
    expect(event.defaultPrevented).toBe(false);
    event.preventDefault();
  });
  link?.dispatchEvent(click);
  expect(document.querySelector('dialog')).toBeNull();
});
