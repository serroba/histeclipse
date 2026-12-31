/** The country that led to another Earth layer stays beside it (#2573). */
import type { EnergyFile } from '../../data/energyMetabolism';
import type { LayerFactory } from '../../globe/layerHost';
import { layerTurned, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { element } from '../../ui/dom';
import { joinGlobePanels, sayOnStrip } from '../../ui/globePanels';
import type { FeatureContext } from '../feature';
import { formatted } from './model';
import type { EnergyNeeds } from './needs';

const evidence = {
  nightLights: {
    name: 'Night lights',
    first: 1992,
    last: 2024,
    note: 'Annual light in 0.1° cells from 65°S to at most 75°N. Lamps, gas flares and sensor changes affect brightness, so it cannot tell us energy use.',
  },
  extraction: {
    name: 'Fuel extraction',
    first: 1900,
    last: 2025,
    note: 'Each light marks a country’s annual coal, oil and gas production in PJ. This primary energy can be exported or lost in conversion before it reaches users.',
  },
  empires: {
    name: 'States and empires',
    first: 1990,
    last: 2024,
    note: 'The borders follow the clock. Energy follows the selected reporting area on 2024 outlines. An earlier state may cover different land and people.',
  },
  carbonBudget: {
    name: 'Territorial CO₂',
    first: 1850,
    last: 2024,
    note: 'The carbon budget maps annual national emissions from fossil fuels and land use on 2024 outlines. Emissions also depend on which fuels are used.',
  },
};

type Topic = keyof typeof evidence;
export type Compare = (topic: Topic, file: EnergyFile, code: string) => void;

export function compareChoices(compare: Compare): {
  root: HTMLDetailsElement;
  show: (file: EnergyFile, code: string | null, year: number) => void;
} {
  const gap = element('div');
  const root = element(
    'details',
    { class: 'energy-compare' },
    element('summary', {}, 'Compare on Earth'),
    gap,
  );
  const buttons = (['nightLights', 'extraction', 'carbonBudget', 'empires'] as const).map(
    (topic) => {
      const button = element('button', { type: 'button' });
      root.append(button);
      return { button, topic };
    },
  );
  return {
    root,
    show(file: EnergyFile, code: string | null, year: number) {
      root.hidden = code === null || year < file.first || year > file.last;
      if (code === null) return;
      gap.textContent =
        year < evidence.nightLights.first
          ? 'The first night map is from 1992. You can return to ' + String(year) + '.'
          : '';
      for (const { button, topic } of buttons) {
        const { name, first } = evidence[topic];
        button.textContent = year < first ? `Go to ${String(first)} · ${name}` : name;
        button.onclick = () => {
          compare(topic, file, code);
        };
      }
    },
  };
}

interface Visit {
  before: ViewState;
  topic: Topic;
  code: string;
  file: EnergyFile;
}

function backPanel(back: () => void): LayerFactory<{ visit: Visit; year: number } | null> {
  return (host) => {
    const title = element('strong');
    const note = element('div');
    const button = element('button', { type: 'button' });
    button.addEventListener('click', back);
    const panel = element(
      'section',
      { class: 'energy-return', 'aria-label': 'Energy comparison', hidden: '' },
      title,
      note,
      button,
    );
    joinGlobePanels(host.container, panel, 0);
    let shown: number | null = null;
    return {
      update(view) {
        if (view?.year === shown) return;
        const entering = shown === null;
        shown = view?.year ?? null;
        panel.hidden = view === null;
        if (!view) {
          sayOnStrip(panel, null);
          return;
        }
        const {
          year,
          visit: { before, topic, code, file },
        } = view;
        const country = file.countries[code]?.name ?? code;
        const item = evidence[topic];
        const when =
          year < item.first || year > item.last
            ? `Record · ${String(item.first)}–${String(item.last)}`
            : String(year);
        const line = `${country} · ${String(year)} · ${formatted(file, year, before.energyBy, code)}`;
        title.textContent = 'Final energy · ' + line;
        note.textContent = `${item.name} · ${when}. ${item.note}`;
        button.textContent = `Back to ${country} · ${String(before.time.date.year)}`;
        sayOnStrip(panel, line);
        if (entering) button.focus();
      },
    };
  };
}

export function comparisons(
  context: FeatureContext<EnergyNeeds>,
  locate: (code: string) => ViewState['location'],
): {
  compare: Compare;
  show: (state: ViewState) => void;
} {
  let active: Visit | null = null;
  const panel = context.globe.addLayer(
    backPanel(() => {
      const before = active?.before;
      if (!before) return;
      context.camera.setCamera(before.camera, 'instant');
      context.change(() => before, 'step');
    }),
  );
  const compare: Compare = (topic, file, code) => {
    context.change((state) => {
      active = { before: state, topic, file, code };
      const year = Math.max(state.time.date.year, evidence[topic].first);
      const next = layerTurned(layerTurned(state, 'energy', false), topic, true);
      return {
        ...next,
        energyArea: code,
        time: moveToYear(state.time, astronomicalYear(year)),
        selection: null,
        ...(topic === 'extraction' ? ({ fuel: 'dug', halo: 'co2' } as const) : {}),
        ...(topic === 'carbonBudget' || topic === 'empires'
          ? ({
              ...(topic === 'carbonBudget' ? ({ carbonBy: 'emitted' } as const) : {}),
              location: state.energyArea === null ? state.location : locate(code),
            } as const)
          : {}),
      };
    }, 'step');
  };
  return {
    compare,
    show(state: ViewState) {
      if (!active) return;
      if (
        state.layers.has('energy') ||
        !state.layers.has(active.topic) ||
        state.mode !== 'globe' ||
        state.focus !== 'earth' ||
        state.ma !== null
      )
        active = null;
      panel.update(active ? { visit: active, year: state.time.date.year } : null);
    },
  };
}
