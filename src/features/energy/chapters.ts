import { sideChapter } from '../energyPlace';
import { isSociety, type EnergyChapter } from '../../state/slices/energy';
import { serializeViewState } from '../../state/url';
import type { ViewState } from '../../state/viewState';
import { element as el } from '../../ui/dom';
import { joinGlobePanels, sayOnStrip } from '../../ui/globePanels';
import type { FeatureContext } from '../feature';
import type { EnergyNeeds } from './needs';
import { chapters, chapterView, currentChapter } from './chapterStops';
import { date } from './societyEntry';
import './chapters.css';

type Context = FeatureContext<EnergyNeeds>;
type Go = (id: EnergyChapter | null) => void;

function destination(state: ViewState, id: EnergyChapter, go: Go) {
  const stop = chapters[id];
  const href = '?' + serializeViewState(chapterView(state, id));
  const link = el(
    'a',
    { href },
    el('strong', {}, stop.question),
    el('span', {}, stop.place + ' · ' + date(stop.year)),
    el('small', {}, stop.basis),
  );
  link.onclick = (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0)
      return;
    event.preventDefault();
    go(id);
  };
  return link;
}

function startingPoint(state: ViewState) {
  return state.energyChapter === 'industry' && state.time.date.year === 1850
    ? 'denmark'
    : 'industry';
}

function returnName(origin: ViewState | null, state: ViewState) {
  if (!origin)
    return startingPoint(state) === 'industry'
      ? 'Return to 1850 · England and Wales and Sweden'
      : 'Return to 2023 · Denmark and Sweden';
  const year = origin.time.date.year;
  const side = sideChapter(origin);
  if (side)
    return (
      'Back to ' + date(year) + ' · ' + (side === 'extraction' ? 'Fuel extraction' : 'Night lights')
    );
  if (origin.energyView === 'planet') return 'Back to ' + date(year) + ' · World supply';
  const id = currentChapter(origin);
  const label =
    id === 'denmark'
      ? [origin.energyArea, origin.energyPeer].filter(Boolean).join(' · ') || 'Final use'
      : id === 'rome' && year !== 100
        ? 'Historical evidence'
        : chapters[id].place;
  return 'Back to ' + date(year) + ' · ' + label;
}

function menu(go: Go) {
  const summary = el('summary');
  const list = el('div');
  const details = el(
    'details',
    {},
    summary,
    el(
      'small',
      {},
      'Each record has its own boundaries and units. The lines do not continue between records.',
    ),
    list,
  );
  const back = el('button', { type: 'button' });
  back.onclick = () => {
    go(null);
  };
  const root = el('div', { class: 'energy-chapters' }, back, details);
  let key = '';
  return {
    root,
    show(state: ViewState, id: EnergyChapter, origin: ViewState | null) {
      back.hidden = state.energyChapter === null;
      back.textContent = returnName(origin, state);
      const signature = [id, state.energyDisplay, state.energyChapter].join('/');
      if (key === signature) return;
      key = signature;
      details.open = false;
      summary.textContent =
        id === 'industry' || id === 'sweden'
          ? 'Follow Sweden through time'
          : 'Explore energy chapters';
      const choices = chapters[id].next;
      list.replaceChildren(...choices.map((item) => destination(state, item, go)));
    },
  };
}

export interface Chapters {
  society: HTMLElement;
  electricity: HTMLElement;
  show(state: ViewState, active: boolean): void;
}

// Only the current chapter travels in the URL. Keep the exact departure view locally.
// A copied link still has a dated way back to the common industrial starting point.
export function energyChapters(context: Context): Chapters {
  let origin: ViewState | null = null;
  let focus = false;
  function go(id: EnergyChapter | null) {
    context.change((state) => {
      if (id && !origin) origin = state;
      const next = id
        ? chapterView(state, id)
        : (origin ?? chapterView(state, startingPoint(state)));
      if (!id) origin = null;
      focus = true;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      context.camera.setCamera(next.camera, reduce || !id ? 'instant' : 'glide');
      return next;
    }, 'step');
  }
  const society = menu(go),
    electricity = menu(go),
    side = menu(go);
  const panel = comparisonPanel(context, side.root);
  return {
    society: society.root,
    electricity: electricity.root,
    show(state, active) {
      const extra = sideChapter(state);
      panel.update(extra ? { extra, year: state.time.date.year } : null);
      const power = state.energyView === 'electricity';
      electricity.root.hidden = !power;

      if (!extra && !(active && (isSociety(state) || power))) {
        origin = null;
        return;
      }
      if (state.energyChapter === null) origin = null;
      const id = extra ?? currentChapter(state);
      const current = extra ? side : power ? electricity : society;
      current.show(state, id, origin);
      if (focus) {
        focus = false;
        requestAnimationFrame(() => {
          const section = current.root.closest('section');
          if (section) {
            const chart = section.querySelector<HTMLDetailsElement>('.pair-chart');
            if (chart) chart.open = false;
            section.scrollTop = 0;
            // On phones the list around the panels owns the scroll position.
            section.scrollIntoView({ block: 'start' });
            const title = section.querySelector<HTMLElement>(':scope > strong');
            if (title) {
              title.tabIndex = -1;
              title.focus({ preventScroll: true });
            }
          }
        });
      }
    },
  };
}

function comparisonPanel(context: Context, root: HTMLElement) {
  const note = el('div', { class: 'energy-caption' });
  const heading = el('strong');
  const panel = el(
    'section',
    { class: 'energy-return', hidden: '', 'aria-label': 'Energy chapter' },
    heading,
    note,
    root,
  );

  return context.globe.addLayer<{ extra: 'extraction' | 'nightLights'; year: number } | null>(
    (host) => {
      joinGlobePanels(host.container, panel, 0);
      return {
        update(view) {
          panel.hidden = !view;
          if (!view) {
            sayOnStrip(panel, null);
            return;
          }
          const title = view.extra === 'extraction' ? 'Fuel extraction' : 'Night lights';
          heading.textContent = title + ' · ' + date(view.year);
          note.textContent = chapters[view.extra].basis;
          sayOnStrip(panel, heading.textContent);
        },
      };
    },
  );
}
