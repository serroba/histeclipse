import { element } from '../../ui/dom';
import type { StoryPlay } from '../../ui/transport';
import { ORBIT_START, COALESCENCE } from './journey';
import { mergerChapter, KILONOVA_MS, kilonovaDays } from './kilonova';
import { FIRST_HOUR_MS, PATHS, tracking, nucleusAt, insideEjecta } from './nucleosynthesis';
import type { StageControls } from './waveStage';

function glowCaption(ms: number) {
  if (ms < COALESCENCE) return 'The final 12 milliseconds, slowed 375×.';
  if (ms < 0) return 'The debris will glow as a kilonova.';
  if (insideEjecta(ms)) {
    if (ms < 3000) return 'Three nuclei · Time scales vary';
    if (ms >= FIRST_HOUR_MS - 3000) return 'Back to the cloud · The first hour';
    const index = Math.round(tracking(ms));
    return `Example ${String(index + 1)} of 3 · ${PATHS[index]?.scale ?? ''}`;
  }
  const days = kilonovaDays(Math.min(KILONOVA_MS.glow, ms - FIRST_HOUR_MS));
  if (days < 0.2) return 'Radioactive decay heats the debris left by the merger.';
  if (days < 1.5) return 'Blue light escapes first from the fast polar plumes.';
  if (days < 5) return 'The blue light fades as the cloud expands.';
  return 'Heavy elements delay the slower wind’s red glow.';
}

type MakeButton = (name: string, click: () => void) => HTMLButtonElement;

function reactionKey(button: MakeButton, visit: (time: number) => void) {
  const choices = PATHS.map((path) =>
    button(path.to, () => {
      visit(path.start);
    }),
  );
  const links = element(
    'div',
    { class: 'element-choices', role: 'group', 'aria-label': 'How elements form', hidden: '' },
    ...choices,
  );
  const neutrons = element('span', { class: 'neutron-count' });
  const protons = element('span', { class: 'proton-count' });
  const key = element('div', { class: 'nucleus-key', hidden: '' }, neutrons, protons);
  const title = element('strong');
  return {
    key,
    links,
    title,
    render(ms: number) {
      const inside = ms >= 3000 && ms < FIRST_HOUR_MS - 3000;
      if (links.hidden === inside) links.hidden = !inside;
      if (key.hidden === inside) key.hidden = !inside;
      const state = nucleusAt(ms);
      const heading = inside ? `${state.name}-${String(state.mass)}` : 'AT 2017gfo · NGC 4993';
      if (title.textContent === heading) return;
      title.textContent = heading;
      choices.forEach((choice, index) => {
        choice.setAttribute('aria-pressed', String(Math.round(tracking(ms)) === index));
      });
      neutrons.textContent = `${String(state.neutrons)} neutrons`;
      protons.textContent = `${String(state.protons)} protons`;
    },
  };
}

export function glowClock(
  controls: StageControls,
  chapter: () => string | undefined,
  play: StoryPlay,
  button: MakeButton,
): {
  root: HTMLElement;
  overlay: HTMLElement;
  caption: HTMLElement;
  slider: HTMLInputElement;
  render(ms: number): void;
} {
  const end = FIRST_HOUR_MS + KILONOVA_MS.glow;
  const visit = (ms: number) => {
    const playing = play.playing;
    controls.seek(ms);
    if (playing) controls.onPlay(true);
  };
  const reaction = reactionKey(button, visit);
  let returnTo = FIRST_HOUR_MS;
  let within = false;
  const jump = button('See elements', () => {
    visit(within ? returnTo : play.playing ? 0 : PATHS[0].start);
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
  const overlay = element('div', { hidden: '' }, caption, reaction.links);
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
    overlay,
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
      const label = within ? 'Back to cloud' : 'See elements';
      if (jump.textContent !== label) jump.textContent = label;
      if (value !== slider.valueAsNumber) slider.valueAsNumber = value;
      const text = glowCaption(ms);
      if (line.textContent !== text) line.textContent = text;
    },
  };
}
