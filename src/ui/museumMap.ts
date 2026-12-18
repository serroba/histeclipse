import { element } from './dom';
import { sourceLink } from './sourceImage';

interface Place {
  city: string;
  name: string;
  lat: number;
  lon: number;
  url: string;
  codes: string[];
}

export const places: Place[] = [
  {
    city: 'Melbourne',
    name: 'Museums Victoria',
    lat: -37.8,
    lon: 145,
    url: 'https://collections.museumsvictoria.com.au/',
    codes: ['NMV', 'MELU'],
  },
  {
    city: 'Sydney',
    name: 'Australian Museum',
    lat: -33.87,
    lon: 151.21,
    url: 'https://australian.museum/learn/collections/natural-science/palaeontology/',
    codes: ['AM', 'UNSW'],
  },
  {
    city: 'Perth',
    name: 'Western Australian Museum',
    lat: -31.95,
    lon: 115.86,
    url: 'https://museum.wa.gov.au/research/collections/earth-and-planetary-sciences/fossil-collection/index/index.html',
    codes: ['WAM'],
  },
  {
    city: 'Darwin',
    name: 'Museum and Art Gallery of the Northern Territory',
    lat: -12.46,
    lon: 130.84,
    url: 'https://www.magnt.net.au/natural-sciences',
    codes: ['MAGNT'],
  },
  {
    city: 'Adelaide',
    name: 'South Australian Museum',
    lat: -34.93,
    lon: 138.6,
    url: 'https://www.samuseum.sa.gov.au/collection/palaeontology',
    codes: ['SAMA', 'FU', 'SADME'],
  },
  {
    city: 'Canberra',
    name: 'Geoscience Australia',
    lat: -35.3,
    lon: 149.13,
    url: 'https://www.ga.gov.au/data-pubs/nmfc',
    codes: ['GA', 'ANU'],
  },
  {
    city: 'Launceston',
    name: 'Queen Victoria Museum and Art Gallery',
    lat: -41.43,
    lon: 147.14,
    url: 'https://collections.ala.org.au/public/show/co239',
    codes: ['QVMAG'],
  },
  {
    city: 'Hobart',
    name: 'Tasmanian Museum and Art Gallery',
    lat: -42.88,
    lon: 147.32,
    url: 'https://www.tmag.tas.gov.au/collections/palaeontology-and-geology',
    codes: ['UTAS'],
  },
  {
    city: 'Brisbane',
    name: 'Queensland Museum',
    lat: -27.47,
    lon: 153.03,
    url: 'https://www.museum.qld.gov.au/learn-and-discover/queenslands-ancient-past',
    codes: ['QM', 'GSQ'],
  },
  {
    city: 'Winton',
    name: 'Australian Age of Dinosaurs',
    lat: -22.39,
    lon: 143.04,
    url: 'https://australianageofdinosaurs.com/visit',
    codes: [],
  },
  {
    city: 'Alice Springs',
    name: 'Megafauna Central',
    lat: -23.7,
    lon: 133.88,
    url: 'https://www.magnt.net.au/megafauna-central',
    codes: [],
  },
];

// Offset labels on the crowded southeast coast, leaving dots at the city centres.
const offsets: Readonly<Record<string, string>> = {
  Sydney: 'right',
  Brisbane: 'right',
  Canberra: 'left',
  Melbourne: 'left',
  Adelaide: 'above',
  Launceston: 'left',
  Hobart: 'right',
};

export function museumMap(select: (place: Place) => void): {
  root: HTMLElement;
  show: (place?: Place) => void;
} {
  const map = element('div', { class: 'au-map', role: 'group', 'aria-label': 'Collection cities' });
  const buttons = places.map((place) => {
    const button = element(
      'button',
      { type: 'button', title: place.name, class: offsets[place.city] ?? 'below' },
      element('span', {}, place.city),
    );
    button.style.left = String(((place.lon - 110) * 750) / 360) + '%';
    button.style.top = String(((-place.lat - 8) * 800) / 310) + '%';
    button.addEventListener('click', () => {
      select(place);
    });
    map.append(button);
    return button;
  });
  const info = element('div', { class: 'au-info' });
  function show(place?: Place): void {
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(places[i] === place));
    });
    info.replaceChildren(
      ...(place
        ? [
            sourceLink(place.url, place.name + ' ↗'),
            element(
              'p',
              {},
              place.codes.length
                ? 'City results may include other nearby collections. Each record names its holder.'
                : 'Explore this collection on the museum website.',
            ),
          ]
        : [
            'Choose a city to explore its collections. Dots mark museum cities, not fossil find sites.',
          ]),
    );
  }
  show();
  return { root: element('aside', {}, map, info), show };
}
