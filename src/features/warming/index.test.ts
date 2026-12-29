// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import ensoFile from '../../../public/data/enso/index.json';
import paths from '../../../public/data/warming-series.json';
import records from '../../../public/data/temperature-records/index.json';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { Capability, FeatureContext } from '../feature';
import { warmingFeature } from '.';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'warming', true) };
const inYear = (year: number, state = on): ViewState => ({
  ...state,
  time: moveToYear(state.time, astronomicalYear(year)),
});
const JD = 2451545;

function fakeContext(options: { readonly failing?: 'records' | 'enso' } = {}) {
  const lane = document.createElement('div');
  const refresh = vi.fn();
  const notify = vi.fn();
  const request = vi.fn();
  const context = {
    base: '/',
    fetchJson: (url: string) => {
      request(url);
      if (url.endsWith('warming-series.json'))
        return Promise.resolve(new Response(JSON.stringify(paths)));
      const which = url.includes('enso') ? 'enso' : 'records';
      return options.failing === which
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(new Response(JSON.stringify(which === 'enso' ? ensoFile : records)));
    },
    yearsTrack: {
      add: (strip: HTMLElement) => {
        lane.append(strip);
      },
      shown: (state: ViewState) => state.yearsWindow ?? { first: 1850, last: 2025 },
    },
    notify,
    refresh,
  } as unknown as FeatureContext<Capability>;
  const strip = (): HTMLElement => {
    const root = lane.querySelector<HTMLElement>('.records-strip');
    if (root === null) throw new Error('no strip');
    return root;
  };
  return { context, strip, refresh, notify, request };
}

describe('temperature records as a feature', () => {
  it('Given the layer off, Then no strip and nothing said', () => {
    const { context, strip } = fakeContext();
    const shown = warmingFeature.mount(context, context);
    shown.show?.(inYear(2020, off), JD);
    expect(strip().hidden).toBe(true);
    expect(shown.said?.()).toBeNull();
  });

  it('Given it on, Then it loads once and shows each year, the same year costing nothing, and rests in deep time', async () => {
    const { context, strip, refresh } = fakeContext();
    const shown = warmingFeature.mount(context, context);
    shown.show?.(inYear(2020), JD);
    expect(shown.said?.()).toBe('Loading the temperature records…');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    shown.show?.(inYear(2020), JD);
    expect(strip().querySelector('.records-key .is-era5')?.textContent).toBe('ERA5 (Copernicus)');
    expect(shown.said?.()).toMatch(/^2020, °C above 1850–1900:.* In 2020: RONI, /);
    expect(strip().querySelector('.records-enso')?.textContent).toMatch(/^In 2020/);
    const drawn = strip().querySelector('.records-chart');
    shown.show?.(inYear(2020), JD);
    expect(strip().querySelector('.records-chart')).toBe(drawn);
    // The slider's years change: the curves go with them.
    shown.show?.({ ...inYear(2020), yearsWindow: { first: 1950, last: 2025 } }, JD);
    expect(strip().querySelector('.records-chart')).not.toBe(drawn);
    shown.show?.({ ...on, ma: 1 }, JD);
    expect(strip().hidden).toBe(true);
  });

  it('draws the five paths after the annual records and updates the selected path and comparison without moving the year', async () => {
    const { context, strip, refresh, request } = fakeContext();
    const feature = warmingFeature.mount(context, context);
    const show = (year: number, state = on) => {
      feature.show?.({ ...inYear(year, state), yearsWindow: { first: 1732, last: 2100 } }, JD);
    };
    feature.show?.(inYear(2020), JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(2);
    });
    feature.show?.(inYear(2020), JD);
    expect(request).not.toHaveBeenCalledWith('/data/warming-series.json');
    show(2027);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(3);
    });
    show(2027);
    const reading = () => strip().querySelector('.curve-value')?.textContent;
    expect(reading()).toBe('+1.41 °C · projected');
    expect(strip().querySelectorAll('.records-path')).toHaveLength(5);
    expect(strip().querySelectorAll('.records-projection-band')).toHaveLength(1);
    expect(strip().querySelector('.records-point')).not.toBeNull();
    expect(feature.said?.()).toContain('20-year mean');
    show(2075);
    expect(reading()).toContain('+2.44 °C');
    expect(feature.said?.()).toContain('1.95–3.10 °C');
    show(2075, { ...on, climate: { ...on.climate, scenario: 'SSP5-8.5', compare: 'SSP1-2.6' } });
    expect(reading()).toContain('+3.53 °C / +1.80 °C');
    expect(strip().querySelector('.records-path.is-picked')?.getAttribute('data-path')).toBe(
      'SSP5-8.5',
    );
    expect(strip().querySelectorAll('.records-projection-band')).toHaveLength(2);
    show(2025);
    expect(reading()).toBe('1.29 to 1.47 °C');
    expect(strip().querySelector('.records-point')).toBeNull();
    show(2100);
    expect(reading()).toMatch(/end in 2099/);
    expect(strip().querySelector('.records-point')).toBeNull();
    expect(request).toHaveBeenCalledTimes(3);
  });

  it('Given the records do not load, Then its chip says so, time playing does not fetch them again, and Try again does (#762)', async () => {
    const { context, notify } = fakeContext({ failing: 'records' });
    const shown = warmingFeature.mount(context, context);
    shown.show?.(inYear(2020), JD);
    expect(shown.load?.()).toEqual({ state: 'loading' });
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the temperature records: offline');
    });
    shown.show?.(inYear(2021), JD);
    shown.show?.(inYear(2022), JD);
    expect(shown.said?.()).toBe('Could not load the temperature records.');
    const said = (): number =>
      notify.mock.calls.filter(
        ([message]) => message === 'Could not load the temperature records: offline',
      ).length;
    expect(said()).toBe(1);
    const failed = shown.load?.();
    if (failed?.state !== 'failed') throw new Error('expected a failed load');
    failed.retry();
    await vi.waitFor(() => {
      expect(said()).toBe(2);
    });
  });

  it('Given the indices do not load, Then it says so once and shows the records without them', async () => {
    const { context, notify, strip, refresh } = fakeContext({ failing: 'enso' });
    const shown = warmingFeature.mount(context, context);
    shown.show?.(inYear(1998), JD);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledOnce();
      expect(notify).toHaveBeenCalledWith('Could not load the El Niño indices: offline');
    });
    shown.show?.(inYear(1998), JD);
    shown.show?.(inYear(1999), JD);
    expect(notify).toHaveBeenCalledOnce();
    expect(strip().querySelectorAll('.records-line')).toHaveLength(6);
    expect(strip().querySelector<HTMLElement>('.records-enso')?.hidden).toBe(true);
    expect(strip().querySelectorAll('.enso-row')).toHaveLength(0);
  });
});
