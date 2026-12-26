// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { afterEach, expect, it } from 'vitest';
import { cardPicture } from '../../ui/markerCard';
import { nearbyPicture, nearbyPictureLicence } from './nearbyPictures';

afterEach(() => {
  document.body.replaceChildren();
});

it.each(['m31', 'm33', 'lmc', 'smc', 'm87', 'm51', 'm104', 'ngc7320'])(
  'keeps both sizes of %s local and credits its exact telescope page',
  (id) => {
    const image = nearbyPicture(id);
    if (image?.large === undefined) throw new Error('Missing galaxy image');
    expect(image.page).toMatch(
      /^https:\/\/(www\.eso\.org\/public|esahubble\.org|esawebb\.org)\/images\/[a-z0-9]+\/$/,
    );
    expect(image.credit).toContain('CC BY 4.0');
    expect(nearbyPictureLicence.href).toBe('https://creativecommons.org/licenses/by/4.0/');
    for (const path of [image.src, image.large]) {
      expect(path.startsWith(import.meta.env.BASE_URL + 'pictures/')).toBe(true);
      const file = readFileSync('public/' + path.slice(import.meta.env.BASE_URL.length));
      expect(file.toString('ascii', 8, 12)).toBe('WEBP');
    }
    document.body.append(...cardPicture(image));
    const thumb = document.querySelector('img');
    expect(thumb?.getAttribute('src')).toBe(image.src);
    expect(thumb?.closest('a')?.href).toBe(image.page);
    expect(document.querySelector('figcaption')?.textContent).toBe(image.credit);
    expect(document.querySelector('dialog')).toBeNull();
    thumb?.click();
    const large = document.querySelector('dialog img');
    expect(large?.getAttribute('src')).toBe(image.large);
    expect(large?.closest('a')?.href).toBe(image.page);
    expect(document.querySelector('dialog')?.textContent).toContain(image.credit);
  },
);

it('leaves galaxies without a verified image unillustrated', () => {
  expect(nearbyPicture('unknown')).toBeUndefined();
});
