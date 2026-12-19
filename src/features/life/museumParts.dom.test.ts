// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import type { LifeMuseums, MuseumSpecimen } from '../../data/lifeMuseums';
import museumsFile from '../../../public/data/life-stories/museums.json';
import { museumName, museumPhotos } from '../../ui/museumParts';

const specimen = (over: Partial<MuseumSpecimen> = {}): MuseumSpecimen => ({
  photo: 'https://api.gbif.org/v1/image/cache/480x/occurrence/1/media/abc',
  of: 'Smilodon fatalis',
  holder: 'Yale University Peabody Museum',
  catalogue: 'YPM VPPU 011533',
  by: 'Marilyn Fox',
  licence: 'CC0 1.0',
  licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  record: 'https://www.gbif.org/occurrence/1',
  ...over,
});

const museums = (names: LifeMuseums['names']): LifeMuseums => ({
  schemaVersion: 1,
  sources: ['gbif'],
  credit: 'GBIF',
  licence: 'Each photo under its own licence',
  accessed: '2026-12-13',
  changes: 'Nothing is copied',
  names,
});

describe('a kind’s fossils in museums (#1664)', () => {
  it('shows each photo with what it is, the museum holding it, and its credit', () => {
    const section = museumPhotos(
      museums({
        Smilodon: [
          specimen(),
          specimen({
            record: 'https://www.gbif.org/occurrence/2',
            of: 'Smilodon',
            holder: 'Natural History Museum (London)',
            catalogue: null,
            by: 'Natural History Museum (London)',
            licence: 'CC BY 4.0',
          }),
        ],
      }),
      'Smilodon',
    );
    expect(section?.getAttribute('aria-label')).toBe('Fossils of Smilodon in museums');
    const figures = [...(section?.querySelectorAll('figure.life-museum') ?? [])];
    expect(figures).toHaveLength(2);
    const [first, second] = figures;
    const image = first?.querySelector('img');
    expect(image?.getAttribute('src')).toBe(specimen().photo);
    expect(image?.getAttribute('alt')).toBe(
      'A fossil of Smilodon fatalis held at Yale University Peabody Museum, YPM VPPU 011533',
    );
    expect(image?.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(first?.querySelector('a.source-preview')?.getAttribute('href')).toBe(
      'https://www.gbif.org/occurrence/1',
    );
    expect(first?.querySelector('.life-museum-held')?.textContent).toBe(
      'Yale University Peabody Museum, YPM VPPU 011533',
    );
    expect(first?.querySelector('.life-museum-credit')?.textContent).toBe('Marilyn Fox, CC0 1.0');
    // Without a catalogue number, the museum alone; by the museum itself, the licence alone.
    expect(second?.querySelector('.life-museum-held')?.textContent).toBe(
      'Natural History Museum (London)',
    );
    expect(second?.querySelector('.life-museum-credit')?.textContent).toBe('CC BY 4.0');
    expect(section?.querySelector('.life-note a')?.getAttribute('href')).toBe(
      'https://www.gbif.org',
    );
  });

  it('opens the specimen’s page at its museum, says where the museum is and links its home', () => {
    const section = museumPhotos(
      {
        ...museums({
          Smilodon: [
            specimen({ source: 'https://collections.peabody.yale.edu/search/Record/YPM-1' }),
            specimen({ holder: 'Field Museum', catalogue: null }),
          ],
        }),
        museums: {
          'Yale University Peabody Museum': {
            city: 'New Haven',
            country: 'US',
            homepage: 'https://peabody.yale.edu/',
          },
          'Field Museum': { city: null, country: null, homepage: null },
        },
      },
      'Smilodon',
    );
    const [yale, field] = [...(section?.querySelectorAll('figure.life-museum') ?? [])];
    expect(yale?.querySelector('a.source-preview')?.getAttribute('href')).toBe(
      'https://collections.peabody.yale.edu/search/Record/YPM-1',
    );
    expect(yale?.querySelector('a.source-direct')?.textContent).toBe('Specimen ↗');
    expect(yale?.querySelector('.life-museum-held a')?.getAttribute('href')).toBe(
      'https://peabody.yale.edu/',
    );
    expect(yale?.querySelector('.life-museum-place')?.textContent).toBe('New Haven, United States');
    expect(yale?.querySelector('a.life-museum-record')?.getAttribute('href')).toBe(
      'https://www.gbif.org/occurrence/1',
    );
    // Without a page, a home or a place: the GBIF record, the name alone, no place line.
    expect(field?.querySelector('a.source-direct')?.textContent).toBe('GBIF record ↗');
    expect(field?.querySelector('.life-museum-held a')).toBeNull();
    expect(field?.querySelector('.life-museum-place')).toBeNull();
    expect(field?.querySelector('.life-museum-record')).toBeNull();
  });

  it('says a museum by its plain name, still finding its place by GBIF’s (#1833)', () => {
    const gbif = "MNHN - Museum national d'Histoire naturelle";
    const section = museumPhotos(
      {
        ...museums({
          Smilodon: [
            specimen({
              holder: gbif,
              catalogue: 'MNHN.F.1',
              source: 'https://coldb.mnhn.fr/catalognumber/mnhn/f/1',
            }),
          ],
        }),
        museums: { [gbif]: { city: 'Paris', country: 'FR', homepage: 'https://www.mnhn.fr' } },
      },
      'Smilodon',
    );
    const figure = section?.querySelector('figure.life-museum');
    expect(figure?.querySelector('.life-museum-held')?.textContent).toBe(
      'Muséum national d’Histoire naturelle, MNHN.F.1',
    );
    expect(figure?.querySelector('.life-museum-held a')?.getAttribute('href')).toBe(
      'https://www.mnhn.fr',
    );
    expect(figure?.querySelector('.life-museum-place')?.textContent).toBe('Paris, France');
    expect(figure?.querySelector('a.source-direct')?.textContent).toBe('Specimen ↗');
    expect(figure?.querySelector('img')?.getAttribute('alt')).toBe(
      'A fossil of Smilodon fatalis held at Muséum national d’Histoire naturelle, MNHN.F.1',
    );
  });

  it('names no museum in the file with an acronym before it or a code after it (#1833)', () => {
    const holders = Object.keys(museumsFile.museums);
    expect(holders.length).toBeGreaterThan(0);
    for (const holder of holders) {
      const said = museumName(holder);
      expect(said, holder).not.toMatch(/^[A-Z]{2,} - /);
      expect(said, holder).not.toMatch(/\([A-Z]{2,}\)$/);
      expect(said, holder).not.toMatch(/^The /);
    }
  });

  it('puts finds from the selected region first without changing the shared order (#1777)', () => {
    const photos = [
      specimen({ catalogue: 'A' }),
      specimen({ catalogue: 'B', foundRegion: 'Europe' }),
      specimen({ catalogue: 'C', foundRegion: 'South America', foundCountry: 'BR' }),
    ];
    const file = museums({ Smilodon: photos });
    const first = (region: string) =>
      museumPhotos(file, 'Smilodon', region)?.querySelector('figure')?.textContent;
    expect(first('South America')).toContain('Found in Brazil');
    expect(first('Europe')).toContain('Found in Europe');
    expect(first('Asia')).toContain('Peabody Museum, A');
    expect(museumPhotos(file, 'Smilodon', 'Europe')?.textContent).toContain(
      'Specimens from Europe appear first.',
    );
    expect(museumPhotos(file, 'Smilodon', 'Asia')?.textContent).not.toContain('appear first');
    expect(photos.map((photo) => photo.catalogue)).toEqual(['A', 'B', 'C']);
  });

  it('is nothing for a kind no museum has published a photo of, or without the file', () => {
    expect(museumPhotos(museums({ Smilodon: [specimen()] }), 'Lynx')).toBeNull();
    expect(museumPhotos(null, 'Smilodon')).toBeNull();
  });
});
