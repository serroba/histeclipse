import { element } from '../../ui/dom';
import { createTransport } from '../../ui/transport';
import { GALAXY_SHARE, ORBIT_START, SOLAR_SHARE, journeyMs, journeyParts } from './journey';
import type { StageControls } from './waveStage';
import type { WaveEvent } from './events';

function action(label: string, run: () => void) {
  const button = element('button', { type: 'button', class: 'wave-control' }, label);
  button.onclick = run;
  return button;
}

/** The same transport as deep time. Stops on the route leave the camera free. */
export function flightControls(controls: StageControls): {
  root: HTMLElement;
  visits: HTMLElement;
  reverse: HTMLButtonElement;
  render(playing: boolean, ms?: number): void;
  show(event: WaveEvent): void;
  describe(text: string): void;
} {
  const transport = createTransport(
    {
      play: { className: 'wave-control' },
      slider: { min: String(ORBIT_START), step: '10', 'aria-label': 'Wave journey' },
      over: true,
    },
    {
      onPlay: controls.onPlay,
      onSlide: controls.seek,
    },
  );
  const stops = element('div', { class: 'flight-stops' });
  const timeline = element('div', { class: 'flight-timeline' }, transport.play, transport.slider);
  const root = element('div', { class: 'flight-controls', hidden: '' }, timeline, stops);
  transport.join(root);
  const visits = element('div', { class: 'flight-visits' });
  let atSource = false;
  const reverse = action('Trace back to origin', () => {
    if (atSource) {
      const playing = transport.playing;
      controls.seek(0);
      controls.onPlay(playing);
    } else controls.trace();
  });
  reverse.classList.add('wave-reverse');
  return {
    root,
    visits,
    reverse,
    render(playing: boolean, ms?: number) {
      transport.render(playing, ms);
      if (ms === undefined) return;
      const opening = ms < 0;
      if (atSource === opening) return;
      atSource = opening;
      reverse.textContent = opening ? 'Follow wave now' : 'Trace back to origin';
    },
    show(event: WaveEvent) {
      const { journey: trip } = event;
      const { travel } = journeyParts(trip);
      transport.slider.max = String(journeyMs(trip));
      const stop = (name: string, share: number) =>
        action(name, () => {
          controls.seek(travel * share, 'glide');
        });
      stops.replaceChildren(
        action(trip.source?.galaxy ?? 'Origin', () => {
          controls.seek(ORBIT_START, 'glide');
        }),
        stop('Milky Way', GALAXY_SHARE),
        stop('Solar System', SOLAR_SHARE),
        stop('Earth', 1),
      );
      visits.replaceChildren(
        action(trip.source ? 'Merger · 130 Ma' : 'Merger · 1.3 Ga', () => {
          controls.visit(trip.lightYears / 1e6);
        }),
        action('Chicxulub · 66 Ma', () => {
          controls.visit(66);
        }),
        action('Early humans · 315 ka', () => {
          controls.visit(0.315);
        }),
      );
    },
    describe(text: string) {
      if (transport.slider.getAttribute('aria-valuetext') !== text)
        transport.slider.setAttribute('aria-valuetext', text);
    },
  };
}
