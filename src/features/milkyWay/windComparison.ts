/** Smethurst et al. (2021). Keep the visitor's view behind the comparison until
 * they choose to go out to one of the galaxies. */
import type { Matrix3 } from '../../astro/matrix';
import { R0_KPC } from '../../astro/milkyWay';
import { WIND_IDS, WINDS, type WindId } from '../../data/galaxyWinds';
import type { LayerFactory } from '../../globe/layerHost';
import { GALAXY_VIEW } from '../../state/slices/display';
import { withLayer } from '../../state/viewState';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { famousKey, famousTarget, windGalaxy } from './famousObjects';
import { targetCamera } from './galaxyViews';
import type { SpaceContext } from './outerLayer';
import { lightYears } from './galaxyMap';
import { windMap } from './windMap';
import './windComparison.css';

type Choose = (id: WindId | null) => void;

function options(choose: Choose) {
  const longest = Math.max(...WIND_IDS.map((id) => WINDS[id].reachKpc));
  const rows = WIND_IDS.map((id) => {
    const { name, reachKpc } = WINDS[id];
    const bar = element('span', { class: 'wind-bar', 'aria-hidden': 'true' });
    bar.style.width = `${String((100 * reachKpc) / longest)}%`;
    const button = element(
      'button',
      { type: 'button', class: 'wind-row' },
      name,
      element('span', { class: 'wind-track' }, bar),
      `${lightYears(reachKpc)} ly`,
    );
    button.onclick = () => {
      choose(id);
    };
    return { id, button };
  });
  return {
    group: element(
      'div',
      {
        class: 'wind-choices',
        role: 'group',
        'aria-label': 'Select a galaxy by wind reach in light-years',
      },
      ...rows.map(({ button }) => button),
    ),
    show(selected: WindId) {
      for (const row of rows) row.button.setAttribute('aria-pressed', String(row.id === selected));
    },
  };
}

function detail() {
  const reach = element('strong');
  const speed = element('strong');
  const fraction = element('p');
  const visit = element('button', { type: 'button', class: 'wind-visit' });
  const panel = element(
    'div',
    { class: 'wind-detail' },
    element(
      'div',
      { 'aria-live': 'polite', 'aria-atomic': 'true' },
      element(
        'div',
        { class: 'wind-values' },
        element('div', {}, 'Projected reach', reach),
        element('div', {}, 'Top speed', speed),
      ),
      fraction,
    ),
    visit,
  );
  return {
    panel,
    visit,
    show(id: WindId) {
      const wind = WINDS[id];
      reach.textContent = `${String(wind.reachKpc)} ± ${String(wind.reachErrorKpc)} kpc`;
      speed.textContent = `${wind.speedKmS.toLocaleString('en')} ± ${String(wind.speedErrorKmS)} km/s`;
      const percent = Math.round((100 * wind.reachKpc) / R0_KPC);
      fraction.textContent = `${wind.name}’s wind reaches about ${String(percent)}% of the distance from our Galactic centre to the Sun.`;
      visit.textContent = `Find ${wind.name} in 3D  →`;
    },
  };
}

function comparison(choose: Choose, visit: () => void) {
  const map = windMap();
  const choices = options(choose);
  const metrics = detail();
  metrics.visit.onclick = visit;
  const close = element(
    'button',
    { type: 'button', class: 'wind-close', 'aria-label': 'Close black hole winds' },
    '×',
  );
  const dialog = element(
    'dialog',
    { class: 'wind-comparison', 'aria-labelledby': 'wind-title' },
    element('header', {}, element('h2', { id: 'wind-title' }, 'Black hole winds'), close),
    element(
      'p',
      { class: 'wind-intro' },
      element('strong', {}, 'Dr Becky Smethurst'),
      ' and her team used Keck to trace gas rushing away from the black holes at the centres of four other spiral galaxies. How far would those winds reach across our own?',
    ),
    element(
      'div',
      { class: 'wind-body' },
      element(
        'figure',
        {},
        element('h3', {}, 'Milky Way for scale'),
        map.figure,
        element(
          'figcaption',
          {},
          'The circle marks the measured distance. The band shows its uncertainty. Keck could not resolve the wind’s shape.',
        ),
      ),
      element(
        'section',
        {},
        element('h3', {}, 'Wind reach in light-years'),
        choices.group,
        metrics.panel,
      ),
    ),
    element(
      'footer',
      {},
      element(
        'p',
        {},
        'Light from oxygen revealed the moving gas. Comparing their measurements with simulations, the team found that spiral arms and bars could supply enough gas to power these winds without a major merger.',
      ),
      ...citedText(
        '[Smethurst et al. 2021, Tables 1 and 2](smethurst2021) · Milky Way scale from [Reid et al. 2019](reid2019)',
      ),
    ),
  );
  close.onclick = () => {
    choose(null);
  };
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    choose(null);
  });
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  document.body.append(dialog);
  return {
    show(id: WindId) {
      map.show(WINDS[id]);
      choices.show(id);
      metrics.show(id);
      if (!dialog.open) dialog.showModal();
    },
    close() {
      dialog.close();
      dialog.remove();
    },
  };
}

interface Input {
  readonly selected: WindId | null;
  readonly turned: Matrix3;
}

export function windComparison(context: SpaceContext): LayerFactory<Input> {
  return (host) => {
    let current: Input | undefined;
    let sheet: ReturnType<typeof comparison> | undefined;
    function choose(outflow: WindId | null) {
      context.change((state) => ({ ...state, outflow }));
    }
    function visit() {
      if (!current?.selected) return;
      const item = windGalaxy(current.selected);
      const camera = targetCamera(host.container.clientWidth, famousTarget(item), current.turned);
      context.change((s) => ({
        ...s,
        ...GALAXY_VIEW,
        camera,
        cosmos: famousKey(item),
        outflow: null,
        ageGyr: null,
        cosmicScale: 'physical',
        layers: withLayer(s.layers, 'milkyWay', false),
      }));
      context.camera.setCamera(camera);
    }
    return {
      update(input) {
        const previous = current?.selected;
        current = input;
        if (previous === input.selected) return;
        if (input.selected === null) {
          sheet?.close();
          sheet = undefined;
        } else {
          sheet ??= comparison(choose, visit);
          sheet.show(input.selected);
        }
      },
      dispose() {
        sheet?.close();
      },
    };
  };
}
