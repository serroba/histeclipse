/** What Webb saw of an early galaxy: its picture with whose it is, and the studies of it. */

import type { WebbGalaxy } from '../data/webbGalaxies';
import { SOURCES } from '../sources/registry';
import { photo } from './exposure';

export function webbPicture(item: WebbGalaxy): HTMLElement {
  return photo({
    ...item,
    archive: 'ESA/Webb',
    file: 'webb/' + item.image + '.jpg',
    page: SOURCES.esaWebbPictures.url + item.image + '/',
  });
}

/** Its redshift and who measured it, as cited text: where the picture is labelled otherwise, why. */
export function webbStudy(item: WebbGalaxy): string {
  return item.id === 'jades-gs-z13-1-la'
    ? 'The chart labels the line at z = 13.05. The map uses 13.01 from [Witstok et al.](witstok2025Lya). A [later preprint](heintz2026Dla) suggests 12.80.'
    : 'Redshift ' + String(item.redshift) + ' · ' + item.study;
}
