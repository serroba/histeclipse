/**
 * The corner of the universe's story: what was observed of each chapter, named as the story
 * reaches it, and the sources under it. Both open in place, over nothing but the scene's edge.
 */

import { element } from '../../ui/dom';
import { observations, type Destinations, type Observation } from './chapterObservations';
import { closeStep } from '../../ui/closeStep';
import { sources } from './journeyEvidence';
import type { Chapter, JourneyMoment } from './journeyTime';
// It looks and lies as the corner does where things in space are told of.
import '../../ui/told/corner.css';
import '../../ui/told/story.css';
import '../../ui/told/told.css';
import '../../ui/told/things.css';
import './journeyCorner.css';

/** What is open in the corner. */
export type Reading = 'observed' | 'sources';

export interface Corner {
  readonly root: HTMLElement;
  readonly reading: () => Reading | null;
  /** The story is at `m`. */
  show(m: JourneyMoment): void;
  /** Opens one in place of the other, or puts both away. */
  read(what: Reading | null): void;
}

function parts() {
  const title = element('h3');
  const when = element('p', { class: 'cosmic-seen' });
  const put = element('button', { type: 'button', class: 'thing-put' });
  const header = element(
    'header',
    { class: 'thing-name' },
    element('div', {}, element('span', { class: 'cosmic-kicker' }, 'Observed'), title),
    put,
  );
  const observed = element('div', { class: 'heart-body cosmic-observed-body' });
  const summary = element('summary', {}, 'Sources and credits');
  const credits = element('div', { class: 'cosmic-sources' });
  const more = element('details', { class: 'told-more' }, summary, credits);
  const story = element('section', { class: 'heart-story' }, header, when, observed, more);
  const root = element(
    'section',
    { class: 'sky-notes cosmic-notes', 'aria-label': 'Observed in this chapter' },
    story,
  );
  return { root, story, title, when, put, header, observed, summary, credits, more };
}

/** `ask` is told what the reader wants open: it holds the clock, then calls `read`. */
export function journeyCorner(targets: Destinations, ask: (what: Reading | null) => void): Corner {
  const { root, story, title, when, put, header, observed, summary, credits, more } = parts();
  let reading: Reading | null = null;
  let observation: Observation | undefined;
  let chapter: Chapter | undefined;
  let moment: JourneyMoment | undefined;
  let unwatch: (() => void) | undefined;

  function name(): void {
    const open = reading === 'observed';
    put.textContent = open ? '–' : '+';
    put.setAttribute('aria-expanded', String(open));
    put.setAttribute('aria-label', open ? 'Put away' : 'About ' + (title.textContent || 'it'));
  }

  function tell(): void {
    observed.replaceChildren(
      ...(reading === 'observed' && observation ? [observation.tell()] : []),
    );
    credits.replaceChildren(...(reading === 'sources' && moment ? [sources(moment)] : []));
    more.open = reading === 'sources';
    root.scrollTop = 0;
  }

  // The whole of the name's row opens it, and its button does by bubbling.
  header.addEventListener('click', () => {
    ask(reading === 'observed' ? null : 'observed');
  });
  summary.addEventListener('click', (event) => {
    event.preventDefault();
    ask(reading === 'sources' ? null : 'sources');
  });
  // The arrow keys scroll it, or move in its pictures.
  root.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });

  return {
    root,
    reading: () => reading,
    show(m) {
      const named = moment?.name;
      moment = m;
      if (m.chapter !== chapter) {
        chapter = m.chapter;
        observation = observations(chapter, targets);
        title.textContent = observation.name;
        when.textContent = observation.when;
        story.setAttribute('aria-label', observation.name);
        name();
        if (reading === 'observed') tell();
      }
      // Each stage of the opening has sources of its own.
      if (m.name !== named && reading === 'sources') tell();
    },
    read(what) {
      if (what === reading) return;
      reading = what;
      if (what === null) {
        delete root.dataset['opened'];
        unwatch?.();
        unwatch = undefined;
      } else {
        root.dataset['opened'] = what;
        unwatch ??= closeStep(() => {
          ask(null);
        });
      }
      name();
      tell();
    },
  };
}
