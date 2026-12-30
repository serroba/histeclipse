/**
 * The stage under the wave (#829, #831, #833, #990): what is shown, where the wave is, how far the
 * drawing is from the truth, and the controls, for whichever wave is told (`events.ts`). The story's chapters, picked here or stepped
 * through (the arrow keys step too): its source, its journey, space and its ring of masses, and
 * LIGO Livingston with what both detectors measured plotted beneath. The sound is offered,
 * never played unasked, and says how it was changed to be heard.
 *
 * DOM glue; the part (`index.ts`) says what each control does.
 */

import { dragSheet } from '../../ui/mobileSheet';
import { ORBIT_START, COALESCENCE } from './journey';
import { atMerger, mergerChapter, KILONOVA_MS, kilonovaDays } from './kilonova';
import { FIRST_HOUR_MS, DECAY, nucleusAt, insideEjecta } from './nucleosynthesis';
import { flightControls } from './flightControls';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { createStoryPlay, type StoryPlay } from '../../ui/transport';
import type { WaveEvent } from './events';
import { WAVE_CHAPTERS, type WaveChapter } from '../../state/slices/display';

const CHAPTER_NAMES: Readonly<Record<WaveChapter, string>> = {
  source: 'The source',
  journey: 'The journey',
  space: 'Space',
  detector: 'At Livingston',
  kilonova: 'The kilonova',
};

export interface StageControls {
  readonly seek: (ms: number, motion?: 'glide') => void;
  readonly visit: (ma: number) => void;
  readonly trace: () => void;
  readonly onPlay: (playing: boolean) => void;
  readonly toggleJourney: () => void;
  readonly restart: () => void;
  readonly close: () => void;
  readonly about: () => void;
  /** Open the wave's second card, if it has one. */
  readonly more: () => void;
  readonly chapter: (chapter: WaveChapter) => void;
  /** Step to the chapter before or after the one shown. */
  readonly step: (direction: -1 | 1) => void;
  readonly hear: () => void;
}

export interface WaveStage {
  readonly root: HTMLElement;
  readonly journeyButton: HTMLButtonElement;
  readonly moment: HTMLElement;
  readonly play: StoryPlay;
  collapse(): void;
  readonly glow: ReturnType<typeof glowClock>;
  readonly flight: ReturnType<typeof flightControls>;
  /** Show what goes with a chapter: its words, its button pressed, the plot with the detector. */
  showChapter(chapter: WaveChapter): void;
  /** Put the plot of what was measured in its place, once it has loaded; null for none. */
  setPlot(plot: HTMLElement | null): void;
  /** Tell the story of `event`: its title, its chapters, its words. */
  setEvent(event: WaveEvent): void;
}

function button(label: string, run: () => void): HTMLButtonElement {
  const made = element('button', { type: 'button', class: 'wave-control' }, label);
  made.addEventListener('click', run);
  return made;
}

/** What the stage says that is the wave's own: its title, scale, sound and cards' buttons. */
function eventWords(
  about: () => void,
  more: () => void,
): {
  readonly title: HTMLElement;
  readonly scale: HTMLElement;
  readonly soundNote: HTMLElement;
  readonly aboutButton: HTMLButtonElement;
  readonly moreButton: HTMLButtonElement;
  readonly tell: (event: WaveEvent) => void;
} {
  const words = {
    title: element('h2', { class: 'wave-title' }),
    scale: element('p', { class: 'wave-scale', 'data-testid': 'wave-scale' }),
    soundNote: element('p', { class: 'wave-sound-note' }),
    aboutButton: button('About', about),
    moreButton: Object.assign(button('', more), { hidden: true }),
    tell: (event: WaveEvent): void => {
      words.title.textContent = event.title;
      words.aboutButton.textContent = `About ${event.name}`;
      words.moreButton.textContent = event.more?.label ?? '';
      words.moreButton.hidden = true;
    },
  };
  return words;
}

/** A button for each chapter, in the story's order. */
function chapterButtons(
  choose: (chapter: WaveChapter) => void,
): readonly { readonly chapter: WaveChapter; readonly made: HTMLButtonElement }[] {
  return WAVE_CHAPTERS.map((chapter) => {
    const made = button(CHAPTER_NAMES[chapter], () => {
      choose(chapter);
    });
    made.classList.add('wave-chapter');
    return { chapter, made };
  });
}

function chapterTabs(chapters: ReturnType<typeof chapterButtons>) {
  return element(
    'div',
    { class: 'wave-chapters', role: 'group', 'aria-label': 'What to show' },
    ...chapters.map(({ made }) => made),
  );
}

function playbackRow(
  controls: StageControls,
  play: StoryPlay,
  words: ReturnType<typeof eventWords>,
  why: HTMLElement,
): HTMLElement {
  const { aboutButton, moreButton } = words;
  const back = button('Back', () => {
    controls.step(-1);
  });
  back.classList.add('wave-back');
  return element(
    'div',
    { class: 'wave-controls' },
    back,
    play.button,
    button('Next', () => {
      controls.step(1);
    }),
    button('Start again', controls.restart),
    button('Hear it', controls.hear),
    aboutButton,
    moreButton,
    why,
    button('Close', controls.close),
  );
}

function detailsButton(stage: () => HTMLElement) {
  const expand = button('Earth history & evidence', () => {
    const open = stage().classList.toggle('expanded');
    expand.textContent = open ? 'Hide details' : 'Earth history & evidence';
    expand.setAttribute('aria-expanded', String(open));
  });
  expand.setAttribute('aria-expanded', 'false');
  expand.classList.add('wave-expand');

  return expand;
}
function stageKeys(
  root: HTMLElement,
  expand: HTMLElement,
  play: StoryPlay,
  controls: StageControls,
) {
  dragSheet({
    root,
    handle: expand,
    heights: () => ({ map: 210, half: 260, full: window.innerHeight * 0.68 }),
    position: () => (root.classList.contains('expanded') ? 'full' : 'half'),
    settle(where) {
      delete root.dataset['sheet'];
      root.style.removeProperty('height');
      if (root.classList.contains('expanded') !== (where === 'full')) expand.click();
    },
  });
  play.join(play.button, (direction) => {
    controls.step(direction);
  });
  document.addEventListener('keydown', (event) => {
    if (root.hasAttribute('hidden') || event.defaultPrevented || event.key !== 'Escape') return;
    event.preventDefault();
    controls.close();
  });
}

function glowCaption(ms: number) {
  if (ms < COALESCENCE) return 'The final 12 milliseconds, slowed 375×.';
  if (ms < 0) return 'The debris will glow as a kilonova.';
  if (insideEjecta(ms)) {
    if (ms < 2500) return 'Zooming in · Before the first hour';
    if (ms >= 13_500) return 'Returning to the cloud · Time speeds up';
    if (ms >= DECAY) return 'An electron and an antineutrino escape.';
    return 'One possible path · Time slowed';
  }
  const days = kilonovaDays(Math.min(KILONOVA_MS.glow, ms - FIRST_HOUR_MS));
  if (days < 0.2) return 'Radioactive decay heats the debris left by the merger.';
  if (days < 1.5) return 'Blue light escapes first from the fast polar plumes.';
  if (days < 5) return 'The blue light fades as the cloud expands.';
  return 'Heavy elements delay the slower wind’s red glow.';
}

function reactionKey() {
  const neutrons = element('span', { class: 'neutron-count' });
  const protons = element('span', { class: 'proton-count' });
  const key = element('div', { class: 'nucleus-key', hidden: '' }, neutrons, protons);
  const title = element('strong');
  return {
    key,
    title,
    render(ms: number) {
      const inside = ms >= 2500 && ms < 13_500;
      if (key.hidden === inside) key.hidden = !inside;
      const state = nucleusAt(ms);
      const heading = inside
        ? `${state.name}-${String(state.mass)} · Example`
        : 'AT 2017gfo · NGC 4993';
      if (title.textContent === heading) return;
      title.textContent = heading;
      neutrons.textContent = `${String(state.neutrons)} neutrons`;
      protons.textContent = `${String(state.protons)} protons`;
    },
  };
}

function glowClock(controls: StageControls, chapter: () => string | undefined, play: StoryPlay) {
  const end = FIRST_HOUR_MS + KILONOVA_MS.glow;
  const reaction = reactionKey();
  let returnTo = FIRST_HOUR_MS;
  let within = false;
  const jump = button('See nucleus', () => {
    const playing = play.playing;
    controls.seek(within ? returnTo : playing ? 0 : 3500);
    if (playing) controls.onPlay(true);
  });
  jump.classList.add('nucleus-jump');
  const line = element('span');
  const caption = element(
    'div',
    { class: 'glow-caption', hidden: '' },
    jump,
    reaction.title,
    line,
    reaction.key,
  );
  const slider = element('input', {
    type: 'range',
    min: String(ORBIT_START),
    max: String(end),
    step: '50',
    value: '0',
    'aria-label': 'Merger and kilonova',
  });
  slider.addEventListener('input', () => {
    controls.seek(slider.valueAsNumber);
  });
  const root = element(
    'div',
    { class: 'glow-clock', hidden: '' },
    element('span', {}, 'Orbit'),
    slider,
    element('span', {}, '28 days'),
  );
  return {
    root,
    slider,
    caption,
    render(ms: number) {
      const phase = mergerChapter(ms);
      if (chapter() !== phase) controls.chapter(phase);
      const value = Math.min(Math.round(ms / 50) * 50, end);
      if (!insideEjecta(ms)) returnTo = Math.max(ms, FIRST_HOUR_MS);
      within = insideEjecta(ms);
      reaction.render(ms);
      if (jump.hidden !== ms < 0) jump.hidden = ms < 0;
      const label = within ? 'Back to cloud' : 'See nucleus';
      if (jump.textContent !== label) jump.textContent = label;
      if (value !== slider.valueAsNumber) slider.valueAsNumber = value;
      const text = glowCaption(ms);
      if (line.textContent !== text) line.textContent = text;
    },
  };
}

function chapterNotes(
  shown: WaveChapter,
  told: WaveEvent | null,
  root: HTMLElement,
  scale: HTMLElement,
  soundNote: HTMLElement,
) {
  const note = told?.sound.note ?? '';
  const joined = told !== null && atMerger(told.bodies, shown);
  root.classList.toggle('merger-story', joined);
  const back = root.querySelector('.wave-back');
  if (back) back.textContent = shown === 'journey' && told?.id === 'gw170817' ? 'Kilonova' : 'Back';
  soundNote.textContent = joined
    ? shown === 'source'
      ? 'Model · Ripples enlarged · Chirp slowed 10×'
      : 'Model · Expansion compressed · Chirp slowed 10×'
    : `“Hear it” plays the chirp ${note.charAt(0).toLowerCase()}${note.slice(1)}`;
  scale.textContent =
    shown === 'journey'
      ? 'The gold arcs illustrate the wave. The clock changes pace with distance. At Earth the grid shows the stretch magnified 4 × 10²⁰ times and slowed 100×.'
      : (told?.scaleNote ?? '');
  scale.hidden = joined;
}

export function createWaveStage(why: HTMLElement, controls: StageControls): WaveStage {
  const moment = element('p', { class: 'wave-moment', 'data-testid': 'wave-moment' });
  const journeyButton = button('See Earth', controls.toggleJourney);
  const about = element('p', { class: 'wave-about' });
  const plotSlot = element('div', { class: 'wave-plot', hidden: '' });
  const play = createStoryPlay('wave-control', (playing) => {
    play.set(playing);
    controls.onPlay(playing);
  });
  const flight = flightControls(controls);
  const glow = glowClock(controls, () => root.dataset['chapter'], play);
  const chapters = chapterButtons(controls.chapter);
  const words = eventWords(controls.about, controls.more);
  const { title, scale, soundNote, moreButton, tell } = words;
  let told: WaveEvent | null = null;
  const expand = detailsButton(() => root);
  const row = playbackRow(controls, play, words, why);
  const root = element(
    'section',
    { class: 'wave-stage', 'aria-label': 'A gravitational wave passing', hidden: '' },
    title,
    chapterTabs(chapters),
    flight.root,
    flight.reverse,
    plotSlot,
    element('div', { class: 'wave-position' }, moment, journeyButton),
    glow.root,
    expand,
    flight.visits,
    about,
    scale,
    row,
    soundNote,
  );
  stageKeys(root, expand, play, controls);
  return {
    root,
    moment,
    journeyButton,
    play,
    flight,
    glow,
    collapse() {
      if (root.classList.contains('expanded')) expand.click();
    },
    showChapter(shown) {
      if (root.classList.contains('expanded')) expand.click();
      const joined = told !== null && atMerger(told.bodies, shown);
      glow.caption.hidden = glow.root.hidden = !joined;
      flight.root.hidden = shown !== 'journey';
      flight.reverse.hidden = shown !== 'detector' && shown !== 'journey';
      flight.visits.hidden = shown !== 'journey';
      expand.hidden = shown !== 'journey';
      flight.render(play.playing, 0);
      about.replaceChildren(...citedText(told?.about[shown] ?? ''));
      for (const { chapter, made } of chapters) {
        made.setAttribute('aria-pressed', String(chapter === shown));
      }
      plotSlot.hidden = shown !== 'detector' || plotSlot.childElementCount === 0;
      moreButton.hidden = told?.more?.chapter !== shown;
      journeyButton.hidden = shown !== 'journey';
      chapterNotes(shown, told, root, scale, soundNote);
      root.dataset['chapter'] = shown;
    },
    setPlot(plot) {
      plotSlot.replaceChildren(...(plot === null ? [] : [plot]));
      plotSlot.hidden = root.dataset['chapter'] !== 'detector' || plot === null;
    },
    setEvent(event) {
      told = event;
      tell(event);
      flight.show(event);
      root.dataset['wave'] = event.id;
      for (const { chapter, made } of chapters) made.hidden = !event.chapters.includes(chapter);
    },
  };
}
