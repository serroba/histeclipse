import locations from '../data/museumPlaces.json';
import { element } from './dom';
import { sourceLink } from './sourceImage';

interface Place {
  country: string;
  city: string;
  name: string;
  lat: number;
  lon: number;
  url: string;
  codes: string[];
  publishers?: Record<string, string>;
}

export const places: Place[] = [...locations];
places.sort((a, b) => a.city.localeCompare(b.city, 'en'));
export const countries = [...new Set(places.map((p) => p.country))].sort();
export const regions: Readonly<Record<string, readonly string[]>> = {
  Africa: ['Egypt', 'Ethiopia', 'Kenya', 'Malawi', 'South Africa', 'Tanzania'],
  Asia: ['China', 'India', 'Japan', 'Mongolia', 'Singapore', 'Thailand'],
  Europe: [
    'Austria',
    'Belgium',
    'Bulgaria',
    'Finland',
    'Denmark',
    'France',
    'Germany',
    'Italy',
    'Luxembourg',
    'Russia',
    'Sweden',
    'Netherlands',
    'Poland',
    'Portugal',
    'Spain',
    'United Kingdom',
  ],
  'North America': ['Canada', 'Mexico', 'United States'],
  Oceania: ['Australia', 'New Zealand'],
  'South America': ['Argentina', 'Brazil', 'Chile', 'Colombia', 'Peru'],
};
export function inLocation(country: string, selection: string): boolean {
  return (
    selection === '' || country === selection || regions[selection]?.includes(country) === true
  );
}

const byCode = new Map(places.flatMap((p) => p.codes.map((code) => [code, p.country] as const)));
// The Australian Atlas also includes holders without a mapped city.
byCode.set('JCU', 'Australia');
byCode.set('GSNSW', 'Australia');

export function countryOf(code: string): string {
  return byCode.get(code) ?? '';
}

/** Fit the selected cities and the equirectangular basemap to the same 2:1 window. */
function mapWindow(selection: string) {
  const visible = places.filter((p) => inLocation(p.country, selection));
  if (!selection || !visible.length) return { west: -180, north: 90, scale: 1 };
  const xs = visible.map((p) => p.lon);
  const ys = visible.map((p) => p.lat);
  const left = Math.min(...xs),
    right = Math.max(...xs);
  const top = Math.max(...ys),
    bottom = Math.min(...ys);
  const width = Math.min(360, Math.max(26, (right - left) * 1.35, (top - bottom) * 2.7));
  return {
    west: Math.max(-180, Math.min(180 - width, (left + right - width) / 2)),
    north: Math.min(90, Math.max(-90 + width / 2, (top + bottom) / 2 + width / 4)),
    scale: 360 / width,
  };
}

export function museumMap(
  select: (place: Place) => void,
  explore: (query: string) => void,
): { root: HTMLElement; show: (country: string, place?: Place) => void } {
  const map = element('div', { class: 'au-map', role: 'group', 'aria-label': 'Collection cities' });
  const pins = places.map((place) => {
    const button = element(
      'button',
      { type: 'button', title: place.name, 'aria-label': place.city },
      element('span', {}, place.city),
    );
    button.addEventListener('click', () => {
      select(place);
    });
    map.append(button);
    return { place, button };
  });
  const info = element('div', { class: 'au-info' });
  const topics = ['Gobi Desert', 'Patagonia', 'Early hominins', 'Titanosaurs'].map((topic) => {
    const button = element('button', { type: 'button' }, topic);
    button.addEventListener('click', () => {
      explore(topic);
    });
    return button;
  });
  function show(country: string, place?: Place): void {
    const { west, north, scale } = mapWindow(country);
    map.style.backgroundSize = String(scale * 100) + '% auto';
    // CSS background position percentages refer to the space left after sizing.
    map.style.backgroundPosition =
      scale === 1
        ? 'center'
        : String((100 * (west + 180)) / (360 - 360 / scale)) +
          '% ' +
          String((100 * (90 - north)) / (180 - 180 / scale)) +
          '%';
    for (const pin of pins) {
      const x = ((pin.place.lon - west) * scale) / 360;
      const y = ((north - pin.place.lat) * scale) / 180;
      pin.button.style.left = String(x * 100) + '%';
      pin.button.style.top = String(y * 100) + '%';
      pin.button.classList.toggle('label-right', x < 0.5);
      pin.button.hidden = !inLocation(pin.place.country, country);
      pin.button.setAttribute('aria-pressed', String(pin.place === place));
    }
    info.replaceChildren(
      ...(place
        ? [
            sourceLink(place.url, place.name + ' ↗'),
            element('p', {}, place.city + ' · ' + place.country),
          ]
        : ['Dots mark museums and research collections.']),
    );
  }
  return {
    root: element('aside', {}, map, info, element('div', { class: 'au-regions' }, ...topics)),
    show,
  };
}
