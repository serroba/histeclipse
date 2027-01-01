import { accountYears, industryYears, nationalYears, societySpan } from '../../data/societyPlaces';
import { WORLD_SPANS } from '../../data/worldYears';
import type { EnergyChapter } from '../../state/slices/energy';
import type { ViewState, GlobeCamera, Layer } from '../../state/viewState';
import type { YearsWindow } from '../../state/yearsWindow';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';

function camera(latitude: number, longitude: number, distance: number): GlobeCamera {
  return { target: { latitude, longitude }, distance };
}

interface Chapter {
  question: string;
  place: string;
  basis: string;
  year: number;
  camera: GlobeCamera;
  span: YearsWindow;
  next: EnergyChapter[];
}

const north = camera(56, 12, 2.2);
const world = camera(52, 15, 4.8);

export const chapters: Record<EnergyChapter, Chapter> = {
  rome: {
    question: 'How much fuel might Rome have used?',
    place: 'Rome',
    year: 100,
    basis: 'Dry wood scenarios · tonnes per year. The study area extends beyond the empire.',
    camera: camera(41.9, 12.5, 3.35),
    span: societySpan(100),
    next: ['industry', 'sweden'],
  },
  industry: {
    question: 'How did industrial energy use differ?',
    place: 'England and Wales · Sweden',
    year: 1850,
    basis: 'Reconstructed inputs including food and feed · W/person.',
    camera: camera(54, 10, 1.94),
    span: industryYears,
    next: ['sweden', 'rome', 'accounts'],
  },
  sweden: {
    question: 'What continues after 1914?',
    place: 'Sweden',
    year: 1915,
    basis: 'Reconstructed inputs · W/person. The series for England and Wales has ended.',
    camera: camera(59.3, 18, 2.1),
    span: industryYears,
    next: ['accounts', 'industry'],
  },
  accounts: {
    question: 'What changes in Sweden’s national balance?',
    place: 'Sweden · United States',
    year: 1970,
    basis:
      'Swedish supply and US primary consumption · W/person. Definitions differ from each other and the reconstructions.',
    camera: camera(58, -40, 4.4),
    span: accountYears,
    next: ['denmark', 'sweden', 'industry'],
  },
  denmark: {
    question: 'How does Denmark compare with Sweden?',
    place: 'Denmark · Sweden',
    year: 2023,
    basis: 'Final use delivered to users · W/person. Conversion losses are excluded.',
    camera: north,
    span: nationalYears,
    next: ['extraction', 'nightLights', 'electricity', 'accounts', 'industry'],
  },
  extraction: {
    question: 'Where were the fuels extracted?',
    place: 'Northern Europe',
    year: 2023,
    basis: 'Coal, oil and gas production · PJ/year. Fuels can be exported.',
    camera: north,
    span: { first: 1900, last: 2025 },
    next: ['denmark', 'nightLights', 'electricity', 'industry'],
  },
  nightLights: {
    question: 'Where can we see light at night?',
    place: 'Northern Europe',
    year: 2023,
    basis: 'Night brightness · 0.1° cells. Lamps and flares cannot measure final use.',
    camera: north,
    span: { first: 1992, last: 2024 },
    next: ['denmark', 'electricity', 'extraction', 'industry'],
  },
  electricity: {
    question: 'How much electricity did the world generate?',
    place: 'World',
    year: 2023,
    basis:
      'Gross electricity generation · TWh/year. Counting its fuel again would double count energy.',
    camera: world,
    span: WORLD_SPANS.electricity,
    next: ['denmark', 'extraction', 'nightLights', 'industry'],
  },
};

export function currentChapter(state: ViewState): EnergyChapter {
  if (state.energyView === 'electricity') return 'electricity';
  if (state.energyView === 'accounts') return 'accounts';
  const year = state.time.date.year;
  if (year < 1800) return 'rome';
  if (year <= 1914) return 'industry';
  if (year < 1970) return 'sweden';
  return year < 1990 ? 'accounts' : 'denmark';
}

export function chapterView(state: ViewState, id: EnergyChapter): ViewState {
  const stop = chapters[id];
  const early = id === 'rome' || id === 'industry' || id === 'sweden';
  const side = id === 'nightLights' || id === 'extraction';
  const layers = new Set<Layer>(side ? [id] : early ? ['empires', 'energy'] : ['energy']);
  return {
    ...state,
    energyChapter: id,
    explore: null,
    selection: null,
    why: null,
    location: null,
    on: null,
    projection: 'globe',
    view: 'free',
    camera: stop.camera,
    layers,
    time: moveToYear(state.time, astronomicalYear(stop.year)),
    yearsWindow: stop.span,
    energyView: id === 'electricity' || id === 'accounts' ? id : 'societies',
    energyBy: 'person',
    energyBasis: 'all',
    energyArea: 'DNK',
    energyPeer: 'SWE',
    ...(id === 'extraction' ? ({ fuel: 'dug', halo: 'co2' } as const) : {}),
  };
}
