import { destination } from './societyEntry';
import type { EnergyFile } from '../../data/energyMetabolism';
import type { LayerFactory } from '../../globe/layerHost';
import type { EnergyMeasure } from '../../state/slices/energy';
import { element } from '../../ui/dom';
import { joinGlobePanels, sayOnStrip } from '../../ui/globePanels';
import { compareChoices, type Compare } from './comparisons';
import { createHistory } from './history';
import { coverage, fixedGroup, formatted, MISSING, steps } from './model';
import './panel.css';

interface Actions {
  compare: Compare;
  world(): void;
  societies: () => void;
  go(year: number, record: EnergyFile): void;
  pick(code: string): void;
  switchTo(measure: EnergyMeasure): void;
  loadDetail?: (area: string) => Promise<unknown>;
}
interface View {
  file: EnergyFile;
  year: number;
  measure: EnergyMeasure;
  line: string;
  code: string | null;
  mapped: boolean;
  borders: string;
}

function legend(actions: Actions) {
  const switches = element('div', {
    class: 'energy-measures',
    role: 'group',
    'aria-label': 'Colour countries by final energy use',
  });
  const buttons = (['person', 'total', 'power'] as const).map((id) => {
    const button = element(
      'button',
      { type: 'button' },
      id === 'person' ? 'Watts per person' : id === 'power' ? 'Power (GW)' : 'Total (TJ)',
    );
    button.addEventListener('click', () => {
      actions.switchTo(id);
    });
    switches.append(button);
    return { id, button };
  });
  const scale = element('ol', {
    class: 'energy-scale',
    'aria-label': 'Lower bound of each colour',
  });
  const gap = element('span', { class: 'energy-missing' });
  gap.style.backgroundColor = MISSING;
  let last: EnergyMeasure | undefined;
  return {
    root: element(
      'div',
      {},
      switches,
      scale,
      element('div', { class: 'energy-caption' }, gap, ' No figure · 2024 outlines'),
    ),
    show(measure: EnergyMeasure) {
      if (measure === last) return;
      last = measure;
      for (const { id, button } of buttons)
        button.setAttribute('aria-pressed', String(id === measure));
      scale.replaceChildren(
        ...steps(measure).map(({ colour, label, from }) => {
          const tick = element('li', { 'aria-label': `From ${from.toLocaleString('en')}` }, label);
          tick.style.borderColor = colour;
          return tick;
        }),
      );
    },
  };
}

function choices(actions: Actions) {
  const pair = element(
    'a',
    { class: 'energy-pair', target: '_blank', rel: 'noopener' },
    'Compare two societies ↗',
  );

  const list = element('select', { 'aria-label': 'Energy reporting area' });
  list.addEventListener('change', () => {
    actions.pick(list.value);
  });
  let current: EnergyFile | undefined;
  return {
    list,
    pair,
    show({ file, code, year, measure }: View, outside: boolean) {
      pair.href =
        './compare/?' +
        new URLSearchParams({
          a: code ?? 'DNK',
          year: String(year),
          metric: measure === 'person' ? 'person' : 'power',
          ...(outside ? { view: year >= 1965 || year === 1800 ? 'world' : 'history' } : {}),
        }).toString();

      if (file !== current) {
        current = file;
        const areas = Object.entries(file.countries).sort(([, a], [, b]) =>
          a.name.localeCompare(b.name, 'en'),
        );
        list.replaceChildren(
          element('option', { value: 'all' }, 'Tap or choose a country'),
          ...areas.map(([value, row]) => element('option', { value }, row.name)),
        );
      }
      list.value = code ?? 'all';
    },
  };
}

function evidence() {
  return element(
    'details',
    { class: 'energy-source' },
    element('summary', {}, 'Coverage and source notes'),
    element(
      'p',
      {},
      'The combined figure covers only areas with matching population figures that year. The group changes over time. Industry and transport count alongside homes. A national average cannot locate demand within a country.',
    ),
    element(
      'p',
      {},
      'Reporting areas can differ from the 2024 outlines. Choose small territories from the list. Totals are in terajoules (TJ). Power in gigawatts (GW) averages that energy over the year. For mixed or fiscal calendars we use a mean year of 365.2425 days. World supply is measured before conversion, so these rates cannot give national shares of that total.',
    ),
    element(
      'p',
      {},
      'UNdata marked its 30 December 2026 XML export as a test message. Its figures and estimate flags match the same service’s CSV export. Some 2023 figures differ from the printed UN Energy Balances.',
    ),
    element(
      'a',
      { href: './data/#energy-metabolism', target: '_blank', rel: 'noopener' },
      'UNdata and World Bank sources',
    ),
  );
}

function comparison() {
  const reading = element('strong');
  const basis = element('div');
  const root = element(
    'details',
    { class: 'energy-source energy-comparison' },
    element('summary', {}, 'Coverage varies · Compare the same areas'),
    reading,
    basis,
    'Only areas with energy and population in every year and no source or boundary notes.',
  );
  let current: EnergyFile | undefined;
  let group: EnergyFile | null = null;
  return {
    root,
    show(file: EnergyFile, year: number, measure: EnergyMeasure) {
      if (file !== current) {
        current = file;
        group = fixedGroup(file);
      }
      root.hidden = group === null || year < file.first || year > file.last;
      if (!group || root.hidden) return;
      const start =
        file.first === year
          ? ''
          : `${String(file.first)} · ${formatted(group, file.first, measure)} → `;
      reading.textContent = `${start}${String(year)} · ${formatted(group, year, measure)}`;
      basis.textContent = coverage(group, year);
    },
  };
}

function mapStatus(view: View) {
  if (view.borders === 'failed') return 'Outlines unavailable. Choose a country from the list.';
  if (view.borders !== 'loaded') return 'Loading outlines…';
  if (view.code !== null && !view.mapped) return 'This area has no separate outline on the map.';
  return '';
}

export function societyEntry(open: () => void): HTMLButtonElement {
  const button = element(
    'button',
    { type: 'button', class: 'energy-globe-entry' },
    'Compare on the 3D globe',
  );
  button.onclick = open;
  return button;
}
function worldEntry(actions: Actions) {
  const world = element(
    'button',
    { type: 'button', class: 'energy-world-entry' },
    'World supply · Estimates from 1800',
  );
  world.addEventListener('click', () => {
    actions.world();
  });

  return world;
}

function showEndpoint(
  jump: HTMLButtonElement,
  year: number,
  file: EnergyFile,
  outside: boolean,
  go: (year: number) => void,
) {
  jump.hidden = !outside;
  if (outside) {
    const nearest = year < file.first ? file.first : file.last;
    jump.textContent = 'No record this year · Go to ' + String(nearest);
    jump.onclick = () => {
      go(nearest);
    };
  }
}

export function energyPanel(actions: Actions): LayerFactory<View | null> {
  return (host) => {
    const title = element('strong', { class: 'energy-title' });
    const key = legend(actions);
    const picker = choices(actions);
    const summary = element('div', { class: 'energy-summary' });
    const count = element('div', { class: 'energy-caption' });
    const fixed = comparison();
    const status = element('div', { role: 'status' });
    const jump = element('button', { type: 'button' });
    let current: View | null = null;
    const go = (year: number) => {
      if (current) actions.go(year, current.file);
    };
    const related = compareChoices(actions.compare);
    const history = createHistory(go, actions.loadDetail);
    const entry = societyEntry(actions.societies);
    const panel = element(
      'section',
      {
        class: 'energy-panel',
        'aria-label': 'Energy metabolism',
        'data-testid': 'energy-panel',
        hidden: '',
      },
      title,
      jump,
      entry,
      worldEntry(actions),
      key.root,
      summary,
      count,
      fixed.root,
      picker.list,
      picker.pair,
      status,
      history.element,
      related.root,
      evidence(),
    );
    joinGlobePanels(host.container, panel, 3);
    return {
      update(view) {
        panel.hidden = !view;
        sayOnStrip(panel, view?.line ?? null);
        const changed = current?.code !== view?.code;
        current = view;
        if (!view) {
          history.hide();
          return;
        }
        const { file, year, measure, code } = view;
        entry.textContent = destination(year, 'countries').label;
        const outside = year < file.first || year > file.last;
        title.textContent = `Final energy · ${String(year)}`;
        showEndpoint(jump, year, file, outside, go);
        key.show(measure);
        key.root.hidden = outside;
        summary.hidden = outside;
        count.hidden = outside;
        summary.textContent = 'Covered areas · ' + formatted(file, year, measure);
        count.textContent = coverage(file, year);
        fixed.show(file, year, measure);
        picker.show(view, outside);
        status.textContent = mapStatus(view);
        related.show(file, code, year);
        if (code === null) history.hide();
        else history.show(file, code, year, measure);
        // In the short desktop column the chart can sit entirely below the fold.
        if (changed && panel.scrollHeight > panel.clientHeight) {
          panel.scrollTop = code === null || outside ? 0 : picker.list.offsetTop - 6;
        }
      },
    };
  };
}
