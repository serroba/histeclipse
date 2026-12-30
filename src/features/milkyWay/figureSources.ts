import type { GaiaStars } from '../../data/gaiaStars';
import { element } from '../../ui/dom';

type Mode = 'Model' | 'Gaia' | 'Both';
export interface FigureSource {
  mode: Mode;
  sample: GaiaStars | null;
}

/** Keep the current background until a verified replacement is ready. */
export function figureSources(
  load: () => Promise<GaiaStars | null>,
  draw: () => void,
): { source: FigureSource; status: HTMLElement; choices: HTMLElement; dispose: () => void } {
  const source: FigureSource = { mode: 'Model', sample: null };
  let desired: Mode = 'Model';
  let loading = false;
  let failed = false;
  let closed = false;
  const status = element('span', { class: 'figure-source-status', role: 'status' });
  const choices = element('div', {
    class: 'figure-sources',
    role: 'group',
    'aria-label': 'Milky Way background',
  });
  const buttons = (['Model', 'Gaia', 'Both'] as const).map((mode) => {
    const button = element('button', { type: 'button' }, mode);
    button.addEventListener('click', () => {
      choose(mode);
    });
    choices.append(button);
    return { button, mode };
  });
  function update() {
    for (const { button, mode } of buttons)
      button.setAttribute('aria-pressed', String(mode === source.mode));
    const text = failed
      ? 'Gaia unavailable · Select Gaia to retry'
      : loading && desired !== 'Model'
        ? 'Loading Gaia · Model still selected'
        : source.mode === 'Model'
          ? 'Modelled galaxy · Hipparcos up close'
          : source.mode === 'Gaia'
            ? 'Gaia sample · Within 10,000 ly of the Sun'
            : 'Mint Gaia · 10,000 ly';
    status.textContent = text;
    if (source.mode === 'Both') status.append(element('span', {}, '  /  Blue & gold model'));
    status.classList.toggle('has-gaia', source.mode !== 'Model');
  }
  function choose(mode: Mode) {
    desired = mode;
    failed = false;
    if (mode === 'Model' || source.sample) {
      source.mode = mode;
      draw();
    } else if (!loading) {
      loading = true;
      void load().then((sample) => {
        if (closed) return;
        loading = false;
        source.sample = sample;
        failed = !sample && desired !== 'Model';
        if (sample && desired !== 'Model') {
          source.mode = desired;
          draw();
        }
        update();
      });
    }
    update();
  }
  update();
  return {
    source,
    status,
    choices,
    dispose() {
      closed = true;
    },
  };
}
