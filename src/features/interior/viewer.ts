import { citedParagraph, citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { INTERIOR_VIEWS, type InteriorView } from '../../state/slices/sheets';
import { depths, km, RADIUS, SHELLS } from './model';
import { createScene, type InteriorScene } from './scene';

export interface Viewer {
  show(view: InteriorView): void;
  key(key: string): void;
  dispose(): void;
}

/** The true-scale crust can be thinner than a pixel. Enlarge the outermost 24.4 km separately. */
function crustDetail() {
  const { top, base } = SHELLS.crust;
  const ocean = element('span', { class: 'inside-ocean' });
  ocean.style.width = String((100 * (RADIUS - top)) / (RADIUS - base)) + '%';
  const inset = element(
    'div',
    { class: 'inside-inset' },
    element(
      'div',
      {},
      'Ocean · ' + km(RADIUS - top) + ' km',
      element('span', {}, 'Crust · ' + km(top - base) + ' km'),
    ),
    element('div', { class: 'inside-profile', 'aria-hidden': 'true' }, ocean),
    'Enlarged section of the model’s outer edge',
  );
  inset.style.setProperty('--overview', SHELLS.crust.colour);
  inset.style.setProperty('--sample', SHELLS.crust.closeColour);
  inset.style.setProperty('--hot', SHELLS.crust.heatColour);
  return inset;
}

function layerTools(name: string, scene: InteriorScene) {
  const close = control('Close-up', 'Zoom to ' + name.toLowerCase(), scene.closeUp);
  const expose = element(
    'button',
    { type: 'button', title: 'Remove the layers above this one', 'aria-pressed': 'false' },
    'Expose',
  );
  expose.addEventListener('click', () => {
    const active = expose.getAttribute('aria-pressed') !== 'true';
    scene.expose(active);
    expose.setAttribute('aria-pressed', String(active));
    expose.textContent = active ? 'Restore' : 'Expose';
    expose.title = active ? 'Restore all layers' : 'Remove the layers above this one';
  });
  return [close, expose];
}

function explanation(id: InteriorView, scene?: InteriorScene) {
  if (id === 'whole') {
    return [
      element('h3', {}, 'From the surface to the centre'),
      citedParagraph(
        'Zoom in towards the core or out to the surface. Select a layer for a close-up. Use Expose to lift away the layers above it.',
      ),
      element('div', { class: 'inside-heat' }, ...citedText(SHELLS['inner-core'].temperature)),
      citedParagraph(
        'Heat colours illustrate the rise in temperature with depth. Switch to Materials to compare the textures under neutral light.',
      ),
    ];
  }
  const { name, material, top, base, about, appearance, temperature } = SHELLS[id];
  return [
    element(
      'div',
      { class: 'inside-heading' },
      element('h3', {}, name),
      ...(scene ? layerTools(name, scene) : []),
    ),
    element(
      'span',
      { class: 'inside-stat' },
      material,
      ' · ',
      km(top - base),
      id === 'inner-core' ? ' km radius' : ' km thick',
    ),
    element('div', { class: 'inside-heat' }, ...citedText(temperature)),
    element('div', { class: 'inside-material' }, citedParagraph(appearance)),
    citedParagraph(about),
    ...(id === 'crust' ? [crustDetail()] : []),
  ];
}

function sources() {
  return element(
    'details',
    { class: 'inside-sources' },
    element('summary', {}, 'How we know & sources'),
    citedParagraph(
      'Heat colours are illustrative. Each temperature estimate applies at the stated depth or boundary. The [KTB borehole estimate](gfzKtbTemperature) is local to Germany. [Katsura’s mantle model](katsura2022Mantle) follows an adiabat, a profile for material moving without exchanging heat.',
    ),
    citedParagraph(
      '[Fischer’s review](fischer2016Core) gives a range at the inner core boundary that depends on alloy composition. The estimate at the top of the core assumes an adiabatic outer core. We subtract 273.15 from kelvin values and round to give °C.',
    ),
    citedParagraph(
      'Earthquake waves change speed as they cross boundaries. The [Preliminary Reference Earth Model](dziewonskiAnderson1981) combines seismic observations into a global average. Depths here are 6,371 km minus each radius in Table I.',
    ),
    citedParagraph(
      'PREM puts 3 km of ocean above the crust. This view groups the transition zone with the upper mantle down to the model’s 670 km boundary. Local thicknesses vary. [USGS](kiousTilling1996)',
    ),
    citedParagraph(
      'The cutaway keeps the radii in proportion. [NASA Blue Marble](blueMarble) covers the surface. Zooming in reveals enlarged material textures under simulated light. The scale bar measures the globe. Grain sizes, colours and reflections are illustrative.',
    ),
    citedParagraph(
      'The first two textures draw on [granite](npsGranite) and [peridotite](smithsonianPeridotite) specimens. Deeper views interpret [mineral experiments](fei2023Bridgmanite), [flow in the outer core](usgsCoreFlow) and [models of crystal alignment](frost2021Core).',
    ),
    citedParagraph(
      'In [PREM](dziewonskiAnderson1981) the shear wave speed falls to zero in the outer core. [Tkalčić & Phạm](tkalcicPham2018) report evidence for shear waves in the inner core.',
    ),
  );
}

function panel(choose: (view: InteriorView) => void) {
  const options = INTERIOR_VIEWS.map((id) => {
    const button = element(
      'button',
      { type: 'button', 'data-shell': id },
      element('span', { class: 'inside-dot', 'aria-hidden': 'true' }),
      element('span', {}, id === 'whole' ? 'Whole Earth' : SHELLS[id].name),
      element(
        'span',
        { class: 'inside-depth' },
        id === 'whole' ? '0–' + km(RADIUS) + ' km' : depths(id),
      ),
    );
    button.style.setProperty('--overview', id === 'whole' ? '#87b3fc' : SHELLS[id].colour);
    if (id !== 'whole') {
      button.style.setProperty('--sample', SHELLS[id].closeColour);
      button.style.setProperty('--hot', SHELLS[id].heatColour);
    }
    button.addEventListener('click', () => {
      choose(id);
    });
    return { button, id };
  });
  const detail = element('section', {
    class: 'inside-detail',
    'aria-live': 'polite',
    'aria-atomic': 'true',
  });
  const root = element(
    'div',
    { class: 'inside-panel' },
    element('h2', {}, 'Inside Earth'),
    element(
      'div',
      { class: 'inside-caption' },
      'Depth below the surface',
      element('span', {}, ...citedText('[PREM](dziewonskiAnderson1981)')),
    ),
    element(
      'nav',
      { 'aria-label': 'Earth’s interior layers' },
      ...options.map(({ button }) => button),
    ),
    detail,
    sources(),
  );
  return {
    root,
    show(view: InteriorView, scene?: InteriorScene) {
      for (const { button, id } of options)
        button.setAttribute('aria-pressed', String(id === view));
      detail.replaceChildren(...explanation(view, scene));
    },
  };
}

function control(label: string, title: string, run: () => void) {
  const button = element('button', { type: 'button', title, 'aria-label': title }, label);
  button.addEventListener('click', run);
  return button;
}

function lighting(
  palette: HTMLElement,
  host: HTMLElement,
  legend: HTMLElement,
  scene: InteriorScene,
) {
  const heat = control('Heat', 'Heat', () => {
    set(true);
  });
  const neutral = control('Materials', 'Materials', () => {
    set(false);
  });
  function set(enabled: boolean) {
    scene.heat(enabled);
    host.toggleAttribute('data-heat', enabled);
    heat.setAttribute('aria-pressed', String(enabled));
    neutral.setAttribute('aria-pressed', String(!enabled));
    legend.textContent = enabled
      ? 'Textures enlarged · Illustrative heat'
      : 'Textures enlarged · Neutral light';
  }
  palette.replaceChildren(heat, neutral);
  set(true);
}

export function createViewer(
  host: HTMLElement,
  palette: HTMLElement,
  base: string,
  choose: (id: InteriorView | null) => void,
): Viewer {
  let scene: InteriorScene | undefined;
  let selected: InteriorView = 'whole';
  function select(id: InteriorView | null) {
    if (id !== selected) choose(id);
    else if (id === 'whole') scene?.reset();
    else scene?.closeUp();
  }
  const list = panel(select);
  const plot = element('div', { class: 'inside-globe' });
  const scale = element('div', { class: 'inside-scale' });
  const figure = element('div', { class: 'inside-figure' }, plot);
  host.replaceChildren(figure, list.root);
  try {
    const legend = element('div', { class: 'inside-magnified', hidden: '' });
    scene = createScene(plot, scale, base, select, (amount) => {
      legend.toggleAttribute('hidden', amount === 0);
      host.style.setProperty('--material-mix', String(Math.round(amount * 100)) + '%');
    });
    lighting(palette, host, legend, scene);
    plot.prepend(legend);
    figure.append(
      element(
        'div',
        { class: 'inside-tools' },
        scale,
        element('span', {}, 'Drag to rotate · Right-drag to pan · Scroll or pinch through layers'),
        element(
          'div',
          {},
          control('−', 'Zoom out', () => scene?.zoom(0.8)),
          control('+', 'Zoom in', () => scene?.zoom(1.25)),
          control('Reset view', 'Reset view', () => scene?.reset()),
        ),
      ),
    );
  } catch {
    plot.textContent = '3D needs WebGL. You can still explore each layer and its evidence.';
  }
  return {
    key(key) {
      if (key === '+' || key === '=') scene?.zoom(1.25);
      else if (key === '-') scene?.zoom(0.8);
    },
    show(view) {
      selected = view;
      list.show(view, scene);
      scene?.show(view);
    },
    dispose() {
      scene?.dispose();
    },
  };
}
