/**
 * Official screen JPEGs from cdn.esahubble.org/archives/images/screen/ and
 * cdn.eso.org/images/screen/, retrieved 2026-12-20. The local copies retain the full
 * frame. Encode with cwebp -q 76 -resize 300 0 for previews and -q 74 -resize W 0
 * for details (M31 1280, M33 920, M87 1100, the Magellanic Clouds 760).
 * M51 and M104 reuse the existing telescope catalogue's square previews and mosaics.
 * M82, M83, M101, M106 and the Antennae were retrieved 2026-12-26 and encoded in the same way
 * (W 1280).
 * NGC 7320 is cut from the site's own copy of Webb's picture of Stephan's Quintet
 * (`pictures/famous/stephans-quintet.webp`, x 236–820, y 430–890), and placed by that picture's
 * sky coordinates (`famousPictures.ts`).
 *
 * Where each lies on the sky (`sky`, #2037) is read from the AVM metadata at the start of its
 * source file (`avm:Spatial.*`, read 2026-12-21; the method and the values are on #2037): the
 * middle of the whole frame each copy keeps, its width and height in arcseconds, and the
 * position angle of its top, east of north. Checked by marking each galaxy's RC3 place through
 * it on its picture: on the core of M31, M51 and M104, on M33's nucleus, and 6″ from M87's, as
 * far as RC3's own place for it is; and on the cores of M82, M83, M101, M106 and NGC 4038. The Magellanic Clouds are not placed: they lie inside the
 * Milky Way's own view, where the scene beyond the Galaxy is not drawn.
 */
import { SOURCES } from '../../sources/registry';
import type { CardImage } from '../../data/pictures';
import type { PictureSky } from './famousPictureSources';

export const nearbyPictureLicence = {
  label: 'Licence ↗',
  href: 'https://creativecommons.org/licenses/by/4.0/',
};

interface Observation {
  key: string;
  alt: string;
  credit: string;
  reuse?: boolean;
  /** Cut from this larger picture of ESA/Webb's. */
  webb?: string;
  sky?: PictureSky;
}

const images = new Map<string, Observation>([
  [
    'm31',
    {
      key: 'heic2501a',
      sky: { ra: 10.93246, dec: 41.38582, width: 8435.9, height: 1972.7, up: 125.02 },
      alt: 'Hubble mosaic of Andromeda. Dark dust lanes curve around the golden core of the tilted disc.',
      credit: 'NASA, ESA, B. Williams (University of Washington)',
    },
  ],
  [
    'm33',
    {
      key: 'heic1901a',
      sky: { ra: 23.49192, dec: 30.67169, width: 1210.9, height: 681.5, up: 105.3 },
      alt: 'Hubble view of Triangulum’s central region. Blue star clusters trace the inner spiral arms.',
      credit:
        'NASA, ESA, and M. Durbin, J. Dalcanton, and B. F. Williams (University of Washington)',
    },
  ],
  [
    'm87',
    {
      key: 'heic2411b',
      sky: { ra: 187.70526, dec: 12.39113, width: 93, height: 74.4, up: -0.08 },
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
      sky: { ra: 202.46806, dec: 47.21317, width: 573.7, height: 398.1, up: 91.91 },
      alt: 'Hubble view of the Whirlpool Galaxy and its companion at the end of a spiral arm.',
      credit: 'NASA, ESA, S. Beckwith (STScI), and The Hubble Heritage Team (STScI/AURA)',
      reuse: true,
    },
  ],
  [
    'm104',
    {
      key: 'opo0328a',
      sky: { ra: 189.99704, dec: -11.62275, width: 574.3, height: 321.9, up: 5.02 },
      alt: 'Hubble mosaic of the Sombrero Galaxy. A dark band of dust rims the bright bulge.',
      credit: 'NASA/ESA and The Hubble Heritage Team (STScI/AURA)',
      reuse: true,
    },
  ],
  [
    'm82',
    {
      key: 'heic0604a',
      sky: { ra: 148.97918, dec: 69.68171, width: 474.7, height: 370.1, up: -50.1 },
      alt: 'Hubble view of the Cigar Galaxy. Red plumes of gas stream out above and below its bright, dusty disc.',
      credit:
        'NASA, ESA and the Hubble Heritage Team (STScI/AURA). Acknowledgment: J. Gallagher (University of Wisconsin), M. Mountain (STScI) and P. Puxley (NSF)',
    },
  ],
  [
    'm83',
    {
      key: 'heic1403a',
      sky: { ra: 204.25155, dec: -29.86318, width: 451.5, height: 293.7, up: 84.68 },
      alt: 'Hubble view of the Southern Pinwheel. Pink clouds and blue star clusters line its winding arms.',
      credit:
        'NASA, ESA, and the Hubble Heritage Team (STScI/AURA). Acknowledgement: William Blair (Johns Hopkins University)',
    },
  ],
  [
    'm101',
    {
      key: 'heic0602a',
      sky: { ra: 210.7987, dec: 54.35053, width: 791.9, height: 619.1, up: 3.54 },
      alt: 'Hubble mosaic of the Pinwheel Galaxy, seen face-on. Blue knots of young stars dot its wide, open arms.',
      credit:
        'European Space Agency & NASA. Acknowledgements: Project Investigators for the original Hubble data: K.D. Kuntz (GSFC), F. Bresolin (University of Hawaii), J. Trauger (JPL), J. Mould (NOAO), and Y.-H. Chu (University of Illinois, Urbana). Image processing: Davide De Martin (ESA/Hubble). CFHT image: Canada-France-Hawaii Telescope/J.-C. Cuillandre/Coelum. NOAO image: George Jacoby, Bruce Bohannan, Mark Hanna/NOAO/AURA/NSF',
    },
  ],
  [
    'm106',
    {
      key: 'heic1302a',
      sky: { ra: 184.73693, dec: 47.30114, width: 395.7, height: 309.0, up: 34.39 },
      alt: 'Hubble and ground-based view of M106. Two extra arms of red gas rise across its tilted disc of stars.',
      credit:
        'NASA, ESA, the Hubble Heritage Team (STScI/AURA), and R. Gendler (for the Hubble Heritage Team). Acknowledgment: J. GaBany',
    },
  ],
  [
    'ngc4038',
    {
      key: 'heic0615a',
      sky: { ra: 180.47032, dec: -18.88048, width: 196.4, height: 194.8, up: 30.62 },
      alt: 'Hubble view of the Antennae: the cores of two colliding galaxies, joined by dust and pink clouds of new stars.',
      credit:
        'NASA, ESA, and the Hubble Heritage Team (STScI/AURA)-ESA/Hubble Collaboration. Acknowledgement: B. Whitmore (Space Telescope Science Institute) and James Long (ESA/Hubble)',
    },
  ],
  [
    'ngc7320',
    {
      key: 'weic2208a-ngc7320',
      webb: 'weic2208a',
      sky: { ra: 339.01531, dec: 33.94796, width: 138.8, height: 109.3, up: 62.02 },
      alt: 'Webb view of NGC 7320, a tilted spiral so near that some of its stars show one by one, with glowing orange dust between them.',
      credit: 'NASA, ESA, CSA, and STScI',
    },
  ],
]);

/** Where a nearby galaxy's picture lies on the sky, where its file says (#2037). */
export function nearbyPictureSky(id: string): PictureSky | undefined {
  return images.get(id)?.sky;
}

/** The photo is a view from Earth, independent of the schematic 3D marker. */
export function nearbyPicture(id: string): CardImage | undefined {
  const item = images.get(id);
  if (!item) return undefined;
  const { key, alt, credit, reuse, webb } = item;
  const base =
    import.meta.env.BASE_URL + 'pictures/' + (reuse === true ? 'hubble' : 'galaxies') + '/' + key;
  const source = key.startsWith('eso') ? SOURCES.esoPictures.url : SOURCES.esaHubblePictures.url;
  const resized = reuse === true ? 'Preview cropped, image resized' : 'Resized';
  const change = webb === undefined ? resized : 'Cropped and resized';
  return {
    src: base + '-thumb.webp',
    large: base + '.webp',
    alt,
    credit: credit + ' · CC BY 4.0 · ' + change,
    page: webb === undefined ? source + key + '/' : `${SOURCES.esaWebbPictures.url}${webb}/`,
  };
}
