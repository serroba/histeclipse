import {
  hasHistoricalAccount,
  inSpan,
  nationalYears,
  periods,
  societySpan,
  stops,
} from '../data/societyPlaces';
import { layerTurned, type ViewState } from '../state/viewState';
import { astronomicalYear, formatYear } from '../time/year';
import { moveToYear } from '../time/yearInput';

export function energyHere(state: ViewState): boolean {
  return (
    state.layers.has('energy') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth'
  );
}

export function sideChapter(state: ViewState): 'nightLights' | 'extraction' | null {
  const id = state.energyChapter;
  if (
    (id === 'extraction' || id === 'nightLights') &&
    state.layers.has(id) &&
    !state.layers.has('energy') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth'
  )
    return id;
  return null;
}

function covers(start: number, year: number) {
  if (start === 1850) return year >= 1800 && year <= 1914;
  if (start === 1915) return year >= 1915 && year < 1970;
  if (start === 1949 || start === 1970) return year >= 1970;
  return start <= year && year <= (periods.get(start) ?? start);
}

function record(year: number) {
  if (year >= 1970) return 'US and Swedish accounts';
  if (year >= 1915) return 'Sweden’s reconstructed inputs';
  if (year >= 1800) return 'England and Wales · Sweden';
  return (
    (stops.find((s) => s.year === year) ?? stops.find((s) => covers(s.year, year)))?.name ??
    'Historical evidence'
  );
}

export function energyAction(year: number): string {
  if (inSpan(year, nationalYears)) return 'Explore energy use · 2024 outlines · ' + String(year);
  const name = hasHistoricalAccount(year) ? record(year) : 'World energy and historical accounts';
  return 'Energy · ' + name + ' · ' + formatYear(astronomicalYear(year));
}

// Stay at the pin. It locates a reporting area, never a measurement at the point.
export function energyAtPlace(state: ViewState, year: number): ViewState {
  const modern = inSpan(year, nationalYears);
  const historical = hasHistoricalAccount(year);
  const next = layerTurned(modern ? layerTurned(state, 'empires', false) : state, 'energy', true);
  const time =
    year === state.time.date.year ? state.time : moveToYear(state.time, astronomicalYear(year));
  return {
    ...next,
    time,
    selection: null,
    explore: null,
    energyChapter: null,
    why: null,
    energyArea: null,
    energyBy: 'power',
    energyView: modern
      ? 'countries'
      : historical
        ? year >= 1970
          ? 'accounts'
          : 'societies'
        : 'world',
    projection: historical ? 'globe' : state.projection,
    yearsWindow: modern ? nationalYears : historical ? societySpan(year) : state.yearsWindow,
  };
}

export function energyQuestion(
  state: ViewState,
): { label: string; explain: string; year: number } | null {
  const { location, layers } = state;
  if (!location || layers.has('energy') || layers.has('futures')) return null;
  const year = state.time.date.year;
  if (year >= nationalYears.first) {
    const target = Math.min(year, nationalYears.last);
    return {
      year: target,
      label: 'How much energy did this area use?',
      explain: 'Keep pin · Check national final use in ' + String(target) + ' on 2024 outlines',
    };
  }
  if (!hasHistoricalAccount(year)) return null;
  // Offer the evidence near its locator without inferring any historical borders.
  const nearby = stops.some((s) => {
    return (
      covers(s.year, year) &&
      Math.abs(s.point.latitude - location.latitude) < 8 &&
      Math.abs(s.point.longitude - location.longitude) < 16
    );
  });
  return nearby
    ? {
        year,
        label: 'What energy evidence survives near here?',
        explain: 'Keep pin · ' + energyAction(year),
      }
    : null;
}
