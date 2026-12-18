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
}

export const places: Place[] = [
  {
    country: 'Australia',
    city: 'Melbourne',
    name: 'Museums Victoria',
    lat: -37.8,
    lon: 145,
    url: 'https://collections.museumsvictoria.com.au/',
    codes: ['NMV', 'MELU'],
  },
  {
    country: 'Australia',
    city: 'Sydney',
    name: 'Australian Museum',
    lat: -33.87,
    lon: 151.21,
    url: 'https://australian.museum/learn/collections/natural-science/palaeontology/',
    codes: ['AM', 'UNSW'],
  },
  {
    country: 'Australia',
    city: 'Perth',
    name: 'Western Australian Museum',
    lat: -31.95,
    lon: 115.86,
    url: 'https://museum.wa.gov.au/research/collections/earth-and-planetary-sciences/fossil-collection/index/index.html',
    codes: ['WAM'],
  },
  {
    country: 'Australia',
    city: 'Darwin',
    name: 'Museum and Art Gallery of the Northern Territory',
    lat: -12.46,
    lon: 130.84,
    url: 'https://www.magnt.net.au/natural-sciences',
    codes: ['MAGNT'],
  },
  {
    country: 'Australia',
    city: 'Adelaide',
    name: 'South Australian Museum',
    lat: -34.93,
    lon: 138.6,
    url: 'https://www.samuseum.sa.gov.au/collection/palaeontology',
    codes: ['SAMA', 'FU', 'SADME'],
  },
  {
    country: 'Australia',
    city: 'Canberra',
    name: 'Geoscience Australia',
    lat: -35.3,
    lon: 149.13,
    url: 'https://www.ga.gov.au/data-pubs/nmfc',
    codes: ['GA', 'ANU', 'NMA', 'NDM'],
  },
  {
    country: 'Australia',
    city: 'Launceston',
    name: 'Queen Victoria Museum and Art Gallery',
    lat: -41.43,
    lon: 147.14,
    url: 'https://www.qvmag.tas.gov.au/Collections/Natural-sciences',
    codes: ['QVMAG'],
  },
  {
    country: 'Australia',
    city: 'Hobart',
    name: 'Tasmanian Museum and Art Gallery',
    lat: -42.88,
    lon: 147.32,
    url: 'https://www.tmag.tas.gov.au/collections/palaeontology-and-geology',
    codes: ['TMAG', 'UTAS'],
  },
  {
    country: 'Australia',
    city: 'Brisbane',
    name: 'Queensland Museum',
    lat: -27.47,
    lon: 153.03,
    url: 'https://www.museum.qld.gov.au/learn-and-discover/queenslands-ancient-past',
    codes: ['QM', 'GSQ'],
  },
  {
    country: 'Australia',
    city: 'Winton',
    name: 'Australian Age of Dinosaurs',
    lat: -22.39,
    lon: 143.04,
    url: 'https://australianageofdinosaurs.com/visit',
    codes: ['AODF'],
  },
  {
    country: 'Australia',
    city: 'Alice Springs',
    name: 'Megafauna Central',
    lat: -23.7,
    lon: 133.88,
    url: 'https://www.magnt.net.au/megafauna-central',
    codes: ['NTM'],
  },
  {
    country: 'Australia',
    city: 'Lightning Ridge',
    name: 'Australian Opal Centre',
    lat: -29.43,
    lon: 147.98,
    url: 'https://www.australianopalcentre.com/',
    codes: ['LRF'],
  },
  {
    country: 'Australia',
    city: 'Richmond',
    name: 'Kronosaurus Korner',
    lat: -20.73,
    lon: 143.14,
    url: 'https://www.kronosauruskorner.com.au/',
    codes: ['KK'],
  },
  {
    country: 'Australia',
    city: 'Eromanga',
    name: 'Eromanga Natural History Museum',
    lat: -26.67,
    lon: 143.27,
    url: 'https://enhm.com.au/',
    codes: ['EMF'],
  },
  {
    country: 'Australia',
    city: 'Canowindra',
    name: 'Age of Fishes Museum',
    lat: -33.56,
    lon: 148.66,
    codes: ['AFM'],
    url: 'https://www.ageoffishes.org.au/',
  },
  {
    country: 'Australia',
    city: 'Bathurst',
    name: 'Australian Fossil and Mineral Museum',
    lat: -33.42,
    lon: 149.58,
    codes: ['AFMM'],
    url: 'https://museumsbathurst.com.au/afmm/',
  },
  {
    country: 'Australia',
    city: 'Hughenden',
    name: 'Flinders Discovery Centre',
    lat: -20.84,
    lon: 144.2,
    codes: ['FDC'],
    url: 'https://www.visithughenden.com.au/a-journey-through-the-footsteps-of-australian-dinosaurs-the-australian-dinosaur-trail/',
  },
  {
    country: 'Australia',
    city: 'Mount Isa',
    name: 'Riversleigh Fossil Centre',
    lat: -20.73,
    lon: 139.49,
    codes: ['RFC'],
    url: 'https://www.outbackatisa.com.au/tours',
  },
  {
    country: 'China',
    city: 'Hohhot',
    name: 'Long Hao Institute of Geology and Paleontology',
    lat: 40.84,
    lon: 111.75,
    url: 'https://doi.org/10.1371/journal.pone.0022916',
    codes: ['LH'],
  },
  {
    country: 'China',
    city: 'Beijing',
    name: 'Institute of Vertebrate Paleontology and Paleoanthropology',
    lat: 39.91,
    lon: 116.38,
    url: 'https://english.ivpp.cas.cn/',
    codes: ['IVPP'],
  },
  {
    country: 'China',
    city: 'Ganzhou',
    name: 'Ganzhou Museum of Natural History',
    lat: 25.83,
    lon: 114.93,
    url: 'https://doi.org/10.1371/journal.pone.0080557',
    codes: ['GMNH'],
  },
  {
    country: 'China',
    city: 'Zhengzhou',
    name: 'Henan Geological Museum',
    lat: 34.75,
    lon: 113.63,
    url: 'https://doi.org/10.1038/srep11490',
    codes: ['HGM'],
  },
  {
    country: 'China',
    city: 'Hangzhou',
    name: 'Zhejiang Museum of Natural History',
    lat: 30.27,
    lon: 120.15,
    url: 'https://doi.org/10.7717/peerj.19547',
    codes: ['ZMNH'],
  },
  {
    country: 'Mongolia',
    city: 'Ulaanbaatar',
    name: 'Mongolian Academy of Sciences \u00b7 Palaeontology',
    lat: 47.92,
    lon: 106.92,
    url: 'https://doi.org/10.1371/journal.pone.0293801',
    codes: ['MPC'],
  },
  {
    country: 'United States',
    city: 'New York',
    name: 'American Museum of Natural History',
    lat: 40.78,
    lon: -73.97,
    url: 'https://www.amnh.org/research/paleontology',
    codes: ['AMNH'],
  },
  {
    country: 'United Kingdom',
    city: 'London',
    name: 'Natural History Museum',
    lat: 51.5,
    lon: -0.18,
    url: 'https://www.nhm.ac.uk/',
    codes: ['NHMUK'],
  },
  {
    country: 'Argentina',
    city: 'Trelew',
    lat: -43.25,
    lon: -65.31,
    name: 'Museo Paleontológico Egidio Feruglio',
    codes: ['MEF'],
    url: 'https://mef.org.ar/',
  },
  {
    country: 'Argentina',
    city: 'Plaza Huincul',
    lat: -38.93,
    lon: -69.2,
    name: 'Museo Municipal Carmen Funes',
    codes: ['MCF'],
    url: 'https://turismo.neuquen.gob.ar/descubri-dinosaurios-playas-chacras-y-vinos-muy-cerca-de-neuquen/',
  },
  {
    country: 'Argentina',
    city: 'La Plata',
    lat: -34.91,
    lon: -57.94,
    name: 'Museo de La Plata',
    codes: ['MLP'],
    url: 'https://www.museo.fcnym.unlp.edu.ar/tiempoymateria',
  },
  {
    country: 'Argentina',
    city: 'Lago Barreales',
    lat: -38.45,
    lon: -68.74,
    name: 'Centro Paleontológico Lago Barreales',
    codes: ['CEPALB'],
    url: 'https://turismo.neuquen.gob.ar/descubri-dinosaurios-playas-chacras-y-vinos-muy-cerca-de-neuquen/',
  },
  {
    country: 'Chile',
    city: 'Santiago',
    lat: -33.44,
    lon: -70.68,
    name: 'Museo Nacional de Historia Natural de Chile',
    codes: ['MNHNCL'],
    url: 'https://www.mnhn.gob.cl/',
  },
  {
    country: 'Chile',
    city: 'Punta Arenas',
    lat: -53.16,
    lon: -70.91,
    name: 'Colección Paleontológica Antártica y Patagónica · INACH',
    codes: ['CPAP'],
    url: 'https://www.inach.cl/expedicion-antartica/bases-chilenas-en-antartica-2/laboratorios-antarticos-embajador-jorge-berguno/',
  },
  {
    country: 'Chile',
    city: 'Copiapó',
    lat: -27.37,
    lon: -70.33,
    name: 'Museo Regional de Atacama',
    codes: ['MRA'],
    url: 'https://www.museodeatacama.gob.cl/exposicion-permanente-0',
  },
];

places.sort((a, b) => a.city.localeCompare(b.city, 'en'));
export const countries = [...new Set(places.map((p) => p.country))].sort();
const byCode = new Map(places.flatMap((p) => p.codes.map((code) => [code, p.country] as const)));
// The Australian Atlas also includes holders without a mapped city.
byCode.set('JCU', 'Australia');
byCode.set('GSNSW', 'Australia');

export function countryOf(code: string): string {
  return byCode.get(code) ?? '';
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
    button.style.left = String(((place.lon + 180) * 100) / 360) + '%';
    button.style.top = String(((90 - place.lat) * 100) / 180) + '%';
    button.addEventListener('click', () => {
      select(place);
    });
    map.append(button);
    return { place, button };
  });
  const info = element('div', { class: 'au-info' });
  const topics = ['Gobi Desert', 'Patagonia', 'Titanosaurs'].map((topic) => {
    const button = element('button', { type: 'button' }, topic);
    button.addEventListener('click', () => {
      explore(topic);
    });
    return button;
  });
  function show(country: string, place?: Place): void {
    for (const pin of pins) {
      pin.button.hidden = country !== '' && country !== pin.place.country;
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
