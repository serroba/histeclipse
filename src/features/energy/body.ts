import { reportingAt, reportingPoints } from './reportingPoints';
import { countryBalances } from '../../data/countryBalances';
import { labelPoint } from '../../data/empires';
import { EnergyMetabolismSchema, type EnergyFile } from '../../data/energyMetabolism';
import {
  countryAt,
  countryShapes,
  OUTLINE_YEAR,
  type CountryShape,
} from '../../data/nationalCarbon';
import { loadOnce, reportAll } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { getJson } from '../../util/fetchJson';
import { countryLayer } from '../../globe/countryLayer';
import type { FeatureContext, FeatureInstance } from '../feature';
import { energyHere } from '../energyPlace';
import { type EnergyNeeds } from './needs';
import { formatted, paint } from './model';
import { comparisons } from './comparisons';
import { energyPanel } from './panel';
import { sources } from './societyData';
import { isSociety } from '../../state/slices/energy';
import { energyChapters } from './chapters';
import { societyView } from './societyView';
import { worldView } from './worldView';

type Context = FeatureContext<EnergyNeeds>;

function centreOf(shapes: readonly CountryShape[], code: string) {
  const shape = shapes.find((c) => c.code === code);
  return shape && labelPoint({ name: code, wikipedia: '', rings: shape.rings });
}

function select(context: Context, shapes: readonly CountryShape[], code: string) {
  const centre = centreOf(shapes, code) ?? reportingPoints[code];
  context.change((state) => {
    if (!centre) return { ...state, energyArea: code };
    const camera = {
      ...state.camera,
      target: { latitude: centre.latitude, longitude: centre.longitude },
    };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    context.camera.setCamera(camera, reduce ? 'instant' : 'glide');
    return { ...state, energyArea: code, camera };
  }, 'step');
}

function selected(state: ViewState, shapes: readonly CountryShape[], file: EnergyFile) {
  const code = state.energyArea ?? (state.location && reportingAt(shapes, state.location));
  return code !== null && file.countries[code] ? code : null;
}

function records(context: Context) {
  const data = loadOnce({
    fetch: () =>
      getJson(
        context.fetchJson,
        `${context.base}data/energy-metabolism.json`,
        EnergyMetabolismSchema,
      ),
    what: 'the energy record',
    context,
  });
  const borders = loadOnce({
    fetch: async () => {
      const century = await context.stateBorders.centuryFor(OUTLINE_YEAR);
      if (!century) throw new Error('No 2024 borders');
      return countryShapes(century);
    },
    what: 'the countries’ borders',
    context,
  });
  return { data, borders };
}

function visible(file: EnergyFile | null, year: number) {
  return file !== null && year >= file.first && year <= file.last;
}

function controls(context: Context) {
  const { data, borders } = records(context);
  const layer = context.globe.addLayer(countryLayer('energy'));
  const related = comparisons(context, (code) => {
    const shapes = borders.value() ?? [];
    const centre = centreOf(shapes, code);
    return centre && countryAt(shapes, centre) === code ? centre : null;
  });
  const recordsForGlobe = sources(context, data, borders);
  const chapters = energyChapters(context);
  const societies = societyView(context, recordsForGlobe, chapters.society);
  const panel = context.globe.addLayer(
    energyPanel({
      societies: societies.open,
      compare: related.compare,
      world: () => {
        world.open();
      },
      loadDetail: countryBalances(context.fetchJson),
      go: (year, record) => {
        context.yearsTrack.visit(year, record);
      },
      pick: (code) => {
        select(context, borders.value() ?? [], code);
      },
      switchTo: (energyBy) => {
        context.change((state) => ({ ...state, energyBy }));
      },
    }),
  );
  const world = worldView(context, societies.open, recordsForGlobe, chapters.electricity);
  return { data, borders, layer, related, panel, world, societies, chapters };
}

function modes(state: ViewState) {
  const active = energyHere(state);
  const exploring = active && isSociety(state);
  const on = active && state.energyView === 'countries';
  return { exploring, on, world: active && !exploring && !on };
}
function countryLabel(file: EnergyFile, code: string | null) {
  return code === null ? 'Covered areas' : (file.countries[code]?.name ?? code);
}

export function mountEnergy(context: Context): FeatureInstance {
  const { data, borders, layer, related, panel, world, societies, chapters } = controls(context);
  let on = false;
  let said: string | null = null;
  let tapped: string | null = null;
  let shown = '';
  return {
    show(state) {
      related.show(state);
      const mode = modes(state);
      const { exploring } = mode;
      chapters.show(state, exploring || mode.world);
      societies.show(state, exploring);
      on = mode.on;
      world.show(state, mode.world);
      if (on) {
        data.want();
        borders.want();
      }
      const { energyBy: measure, location } = state;
      const { year } = state.time.date;
      const key = [
        on,
        exploring,
        year,
        measure,
        state.energyArea,
        location?.latitude,
        location?.longitude,
        data.status(),
        borders.status(),
      ].join('/');
      if (key === shown) return;
      shown = key;
      const file = data.value();
      const shapes = borders.value() ?? [];
      context.evenLight.setEvenLight(exploring || visible(on ? file : null, year), 'energy');
      if (!on || !file) {
        panel.update(null);
        layer.update(null);
        said = null;
        tapped = null;
        return;
      }
      const code = selected(state, shapes, file);
      layer.update(paint(file, shapes, year, measure, code));
      const label = countryLabel(file, code);
      said = `${label} · ${String(year)} · ${formatted(file, year, measure, code ?? undefined)}`;
      tapped = code !== null && state.energyArea === null ? said : null;
      panel.update({
        file,
        year,
        measure,
        code,
        line: said,
        mapped: shapes.some((s) => s.code === code),
        borders: borders.status(),
      });
    },
    said: () => societies.said() ?? world.said() ?? said,
    here: () =>
      tapped !== null ? { title: 'Energy metabolism', text: tapped, why: 'energy' } : null,
    load: () => societies.load() ?? world.load() ?? reportAll(on, [data, borders]),
  };
}
