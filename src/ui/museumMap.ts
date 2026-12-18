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
    codes: ['GA', 'ANU', 'NMA', 'NDM'],
  },
  {
    city: 'Launceston',
    name: 'Queen Victoria Museum and Art Gallery',
    lat: -41.43,
    lon: 147.14,
    url: 'https://www.qvmag.tas.gov.au/Collections/Natural-sciences',
    codes: ['QVMAG'],
  },
  {
    city: 'Hobart',
    name: 'Tasmanian Museum and Art Gallery',
    lat: -42.88,
    lon: 147.32,
    url: 'https://www.tmag.tas.gov.au/collections/palaeontology-and-geology',
    codes: ['TMAG', 'UTAS'],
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
    codes: ['AODF'],
  },
  {
    city: 'Alice Springs',
    name: 'Megafauna Central',
    lat: -23.7,
    lon: 133.88,
    url: 'https://www.magnt.net.au/megafauna-central',
    codes: ['NTM'],
  },
  {
    city: 'Lightning Ridge',
    name: 'Australian Opal Centre',
    lat: -29.43,
    lon: 147.98,
    url: 'https://www.australianopalcentre.com/',
    codes: ['LRF'],
  },
  {
    city: 'Richmond',
    name: 'Kronosaurus Korner',
    lat: -20.73,
    lon: 143.14,
    url: 'https://www.kronosauruskorner.com.au/',
    codes: ['KK'],
  },
  {
    city: 'Eromanga',
    name: 'Eromanga Natural History Museum',
    lat: -26.67,
    lon: 143.27,
    url: 'https://enhm.com.au/',
    codes: ['EMF'],
  },
  {
    city: 'Canowindra',
    name: 'Age of Fishes Museum',
    lat: -33.56,
    lon: 148.66,
    codes: ['AFM'],
    url: 'https://www.ageoffishes.org.au/',
  },
  {
    city: 'Bathurst',
    name: 'Australian Fossil and Mineral Museum',
    lat: -33.42,
    lon: 149.58,
    codes: ['AFMM'],
    url: 'https://museumsbathurst.com.au/afmm/',
  },
  {
    city: 'Hughenden',
    name: 'Flinders Discovery Centre',
    lat: -20.84,
    lon: 144.2,
    codes: ['FDC'],
    url: 'https://www.visithughenden.com.au/a-journey-through-the-footsteps-of-australian-dinosaurs-the-australian-dinosaur-trail/',
  },
  {
    city: 'Mount Isa',
    name: 'Riversleigh Fossil Centre',
    lat: -20.73,
    lon: 139.49,
    codes: ['RFC'],
    url: 'https://www.outbackatisa.com.au/tours',
  },
  {
    city: 'Hohhot',
    name: 'Long Hao Institute of Geology and Paleontology',
    lat: 40.84,
    lon: 111.75,
    url: 'https://doi.org/10.1371/journal.pone.0022916',
    codes: ['LH'],
  },
  {
    city: 'Beijing',
    name: 'Institute of Vertebrate Paleontology and Paleoanthropology',
    lat: 39.91,
    lon: 116.38,
    url: 'https://english.ivpp.cas.cn/',
    codes: ['IVPP'],
  },
  {
    city: 'Ganzhou',
    name: 'Ganzhou Museum of Natural History',
    lat: 25.83,
    lon: 114.93,
    url: 'https://doi.org/10.1371/journal.pone.0080557',
    codes: ['GMNH'],
  },
  {
    city: 'Zhengzhou',
    name: 'Henan Geological Museum',
    lat: 34.75,
    lon: 113.63,
    url: 'https://doi.org/10.1038/srep11490',
    codes: ['HGM'],
  },
  {
    city: 'Hangzhou',
    name: 'Zhejiang Museum of Natural History',
    lat: 30.27,
    lon: 120.15,
    url: 'https://doi.org/10.7717/peerj.19547',
    codes: ['ZMNH'],
  },
  {
    city: 'Ulaanbaatar',
    name: 'Mongolian Academy of Sciences \u00b7 Palaeontology',
    lat: 47.92,
    lon: 106.92,
    url: 'https://doi.org/10.1371/journal.pone.0293801',
    codes: ['MPC'],
  },
  {
    city: 'New York',
    name: 'American Museum of Natural History',
    lat: 40.78,
    lon: -73.97,
    url: 'https://www.amnh.org/research/paleontology',
    codes: ['AMNH'],
  },
  {
    city: 'London',
    name: 'Natural History Museum',
    lat: 51.5,
    lon: -0.18,
    url: 'https://www.nhm.ac.uk/',
    codes: ['NHMUK'],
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

const australia = (place: Place): boolean => place.lat < 0;
function pins(map: HTMLElement, select: (place: Place) => void) {
  return places.map((place) => {
    const button = element(
      'button',
      {
        type: 'button',
        title: place.name,
        class: offsets[place.city] ?? 'below',
        'aria-label': place.city,
      },
      element('span', {}, place.city),
    );
    const local = australia(place);
    button.style.left =
      String(local ? ((place.lon - 110) * 750) / 360 : ((place.lon + 180) * 100) / 360) + '%';
    button.style.top =
      String(local ? ((-place.lat - 8) * 800) / 310 : ((90 - place.lat) * 100) / 180) + '%';
    button.addEventListener('click', () => {
      select(place);
    });
    map.append(button);
    return { place, button };
  });
}

export function museumMap(
  select: (place: Place) => void,
  gobi: () => void,
): { root: HTMLElement; show: (place?: Place) => void } {
  const map = element('div', { class: 'au-map', role: 'group', 'aria-label': 'Collection cities' });
  const buttons = pins(map, select);
  const info = element('div', { class: 'au-info' });
  const local = element('button', { type: 'button' }, 'Australia');
  const world = element('button', { type: 'button' }, 'World');
  const desert = element('button', { type: 'button' }, 'Gobi Desert');
  const directory = element('div', { class: 'au-directory' });
  function region(au: boolean): void {
    map.classList.toggle('au-world', !au);
    local.setAttribute('aria-pressed', String(au));
    world.setAttribute('aria-pressed', String(!au));
    directory.replaceChildren();
    for (const { place, button } of buttons) {
      button.hidden = australia(place) !== au;
      if (
        !button.hidden &&
        (!au ||
          ['Canowindra', 'Bathurst', 'Hughenden', 'Mount Isa', 'Lightning Ridge'].includes(
            place.city,
          ) ||
          place.city === 'Eromanga' ||
          place.city === 'Richmond')
      ) {
        button.classList.add('compact');
        button.setAttribute('aria-label', place.city + ' on map');
        const choice = element('button', { type: 'button' }, place.city);
        choice.addEventListener('click', () => {
          select(place);
        });
        directory.append(choice);
      }
    }
  }
  local.addEventListener('click', () => {
    region(true);
  });
  world.addEventListener('click', () => {
    region(false);
  });
  desert.addEventListener('click', () => {
    region(false);
    gobi();
  });
  function show(place?: Place): void {
    if (place) region(australia(place));
    buttons.forEach((pin) => {
      pin.button.setAttribute('aria-pressed', String(place === pin.place));
    });
    info.replaceChildren(
      ...(place
        ? [
            sourceLink(place.url, place.name + ' ↗'),
            element(
              'p',
              {},
              'City results may include nearby collections. Each record names its holder.',
            ),
          ]
        : ['Choose a collection city. The dots mark museums, not fossil find sites.']),
    );
  }
  region(true);
  show();
  return {
    root: element(
      'aside',
      {},
      element('div', { class: 'au-regions' }, local, world, desert),
      map,
      directory,
      info,
    ),
    show,
  };
}
