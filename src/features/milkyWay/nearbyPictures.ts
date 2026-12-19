/**
 * Official screen JPEGs from cdn.esahubble.org/archives/images/screen/ and
 * cdn.eso.org/images/screen/, retrieved 2026-12-20. The local copies retain the full
 * frame. Encode with cwebp -q 76 -resize 300 0 for previews and -q 74 -resize W 0
 * for details (M31 1280, M33 920, M87 1100, the Magellanic Clouds 760).
 * M51 and M104 reuse the existing telescope catalogue's square previews and mosaics.
 */
import { SOURCES } from '../../sources/registry';
import type { CardImage } from '../../data/pictures';

export const nearbyPictureLicence = {
  label: 'Licence ↗',
  href: 'https://creativecommons.org/licenses/by/4.0/',
};

interface Observation {
  key: string;
  alt: string;
  credit: string;
  reuse?: boolean;
}

const images = new Map<string, Observation>([
  [
    'm31',
    {
      key: 'heic2501a',
      alt: 'Hubble mosaic of Andromeda. Dark dust lanes curve around the golden core of the tilted disc.',
      credit: 'NASA, ESA, B. Williams (University of Washington)',
    },
  ],
  [
    'm33',
    {
      key: 'heic1901a',
      alt: 'Hubble view of Triangulum’s central region. Blue star clusters trace the inner spiral arms.',
      credit:
        'NASA, ESA, and M. Durbin, J. Dalcanton, and B. F. Williams (University of Washington)',
    },
  ],
  [
    'm87',
    {
      key: 'heic2411b',
      alt: 'A blue jet streams from the bright centre of M87 towards the upper right in this Hubble image.',
      credit:
        'NASA, ESA, A. Lessing (Stanford University), E. Baltz (Stanford University), M. Shara (AMNH), J. DePasquale (STScI)',
    },
  ],
  [
    'lmc',
    {
      key: 'eso1914a',
      alt: 'VISTA infrared view of the Large Magellanic Cloud. A bright bar of stars crosses the diffuse disc.',
      credit: 'ESO/VMC Survey',
    },
  ],
  [
    'smc',
    {
      key: 'eso1714a',
      alt: 'VISTA infrared view of the Small Magellanic Cloud with the globular cluster 47 Tucanae to its right.',
      credit: 'ESO/VISTA VMC',
    },
  ],
  [
    'm51',
    {
      key: 'heic0506a',
      alt: 'Hubble view of the Whirlpool Galaxy and its companion at the end of a spiral arm.',
      credit: 'NASA, ESA, S. Beckwith (STScI), and The Hubble Heritage Team (STScI/AURA)',
      reuse: true,
    },
  ],
  [
    'm104',
    {
      key: 'opo0328a',
      alt: 'Hubble mosaic of the Sombrero Galaxy. A dark band of dust rims the bright bulge.',
      credit: 'NASA/ESA and The Hubble Heritage Team (STScI/AURA)',
      reuse: true,
    },
  ],
]);

/** The photo is a view from Earth, independent of the schematic 3D marker. */
export function nearbyPicture(id: string): CardImage | undefined {
  const item = images.get(id);
  if (!item) return undefined;
  const { key, alt, credit, reuse } = item;
  const base =
    import.meta.env.BASE_URL + 'pictures/' + (reuse === true ? 'hubble' : 'galaxies') + '/' + key;
  const source = key.startsWith('eso') ? SOURCES.esoPictures.url : SOURCES.esaHubblePictures.url;
  const change = reuse === true ? 'Preview cropped, image resized' : 'Resized';
  return {
    src: base + '-thumb.webp',
    large: base + '.webp',
    alt,
    credit: credit + ' · CC BY 4.0 · ' + change,
    page: source + key + '/',
  };
}
