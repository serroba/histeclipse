import type { NeighbourPose, StarTrack } from '../../ui/starArrival';
import type { NamedStar } from '../../data/starNames';
import { journey } from './journey';
import type { FigureDepths } from '../../data/figureDepths';
import { planetReports } from '../../data/planetReports';
import type { NearbyStars } from '../../data/nearbyStars';
import { momentJulianDay, type ViewState } from '../../state/viewState';
import { formatDate } from '../../time/format';
import { element } from '../../ui/dom';
import { animationLoop } from '../../util/animationLoop';
import { axis, label, matching, toScale, type System, type Focus } from './catalogue';
import { detailsToggle, facts } from './evidence';
import { systemRuler } from './ruler';
import { createScene } from './scene';
import type { StarSize } from './starSizes';

export interface Viewer {
  departure(): NeighbourPose | undefined;
  render(state: ViewState): void;
  approach(arrive: (fromSpace?: boolean) => void, track?: StarTrack): void;
  dispose(): void;
}

function button(text: string, run: () => void) {
  const b = element('button', { type: 'button' }, text);
  b.addEventListener('click', run);
  return b;
}

function picker(choose: (key: string) => void, names: ReadonlyMap<number, string>) {
  const input = element('input', {
    type: 'search',
    placeholder: 'Find a star or planet…',
    'aria-label': 'Find a star or planet',
  });
  const select = element('select', { 'aria-label': 'Star system' });
  const count = element('span');
  function refresh() {
    const matches = matching(input.value, names);
    count.textContent = String(matches.length) + ' systems';
    select.replaceChildren(
      ...matches.map((s) =>
        element(
          'option',
          { value: String(s.hip) },
          [names.get(s.hip), label(s), String(s.planets.length), planetReports(s.planets).status]
            .filter(Boolean)
            .join(' · '),
        ),
      ),
    );
    select.disabled = matches.length === 0;
    select.prepend(
      element('option', { value: '' }, matches.length ? 'Choose a system' : 'No matches'),
    );
    select.value = '';
  }
  function go() {
    if (select.value) choose(select.value);
  }
  input.addEventListener('input', refresh);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      const results = matching(input.value, names);
      const match =
        results.find(
          (s) =>
            s.name.toLowerCase() === input.value.trim().toLowerCase() ||
            s.planets.some((p) => p.name.toLowerCase() === input.value.trim().toLowerCase()),
        ) ?? results[0];
      if (match) {
        const exact = match.planets.find(
          (p) => p.name.toLowerCase() === input.value.trim().toLowerCase(),
        );
        choose(String(match.hip) + (exact ? '~' + exact.name : ''));
      }
    }
  });
  select.addEventListener('change', go);
  refresh();
  return {
    root: element('div', { class: 'exo-search' }, input, select, count),
    show(s: System) {
      if (input.value) {
        input.value = '';
        refresh();
      }
      select.value = s.planets.length ? String(s.hip) : '';
    },
  };
}

function clock() {
  const speed = element(
    'select',
    { 'aria-label': 'Playback rate' },
    ...[0.1, 1, 10, 100, 365].map((days) =>
      element('option', { value: String(days) }, String(days) + ' d/s'),
    ),
  );
  speed.value = '1';
  const reading = element('output');
  const range = element('input', {
    type: 'range',
    min: '0',
    max: '10000',
    step: '1',
    value: '0',
    'aria-label': 'Explore one orbital period',
  });
  let playing = false,
    offset = 0,
    span = 1;
  const play = button('Play', () => {
    playing = !playing;
    play.textContent = playing ? 'Pause' : 'Play';
  });
  function pause() {
    playing = false;
    play.textContent = 'Play';
  }
  function update() {
    range.value = String(((offset % span) / span) * 10000);
    reading.textContent = '+' + offset.toFixed(2) + ' days';
  }
  range.addEventListener('input', () => {
    offset = (span * Number(range.value)) / 10000;
    reading.textContent = '+' + offset.toFixed(2) + ' days';
  });
  const reset = button('Reset', () => {
    offset = 0;
    update();
  });
  const date = element('span');
  return {
    pause,
    root: element('div', { class: 'exo-clock' }, date, play, speed, range, reading, reset),
    set(s: System, focus: Focus, state: ViewState, changed: boolean) {
      date.textContent = formatDate(state.time);
      span =
        focus !== null && focus !== 'star'
          ? (focus.period ?? 0)
          : Math.max(0, ...s.planets.map((p) => p.period ?? 0));
      if (changed) offset = 0;
      play.disabled = range.disabled = speed.disabled = !span;
      if (!span) {
        span = 1;
        pause();
      }
      update();
    },
    tick(seconds: number) {
      if (playing) {
        offset += Math.min(seconds, 0.2) * Number(speed.value);
        update();
      }
      return offset;
    },
  };
}

function navigation(choose: (id: string) => void) {
  const bar = element('nav', { 'aria-label': 'Planetary system', class: 'exo-planets' });
  return {
    bar,
    show(s: System, focus: Focus) {
      const option = (p: Focus) => {
        const name = p === 'star' ? '★ ' + s.name : (p?.name ?? 'System');
        const b = button(
          p !== null && p !== 'star' && p.disputed ? name + ' · Disputed' : name,
          () => {
            choose(String(s.hip) + (p === 'star' ? '~star' : p ? '~' + p.name : ''));
          },
        );
        b.setAttribute('aria-pressed', String(p === focus));
        return b;
      };
      const restoreFocus =
        bar.contains(document.activeElement) ||
        document.activeElement?.matches('.exo-marker, .exo-host') === true;
      bar.replaceChildren(option(null), option('star'), ...s.planets.map(option));
      const active = bar.querySelector<HTMLButtonElement>('[aria-pressed=true]');
      if (active) {
        if (restoreFocus) active.focus({ preventScroll: true });
        const item = active.getBoundingClientRect();
        const strip = bar.getBoundingClientRect();
        if (item.right > strip.right || item.left < strip.left)
          bar.scrollLeft += item.left - strip.left - (strip.width - item.width) / 2;
      }
    },
  };
}

function pauseForEvidence(panel: HTMLElement, pause: () => void) {
  function read(event: MouseEvent) {
    if (event.target instanceof Element && event.target.closest('a, summary')) pause();
  }
  panel.addEventListener('click', read);
  panel.addEventListener('auxclick', read);
}

function hintFor(system: System, focus: Focus, exact: boolean): string {
  if (focus !== null) return 'Illustrative appearance · Drag to rotate';
  const known = system.planets.every((planet) => axis(planet) !== null);
  const orbits = toScale(system, exact) && known ? 'Linear orbital scale' : 'Compressed orbits';
  return orbits + ' · Enlarged bodies · Drag to rotate';
}

function details(
  page: ReturnType<typeof controls>,
  s: System,
  focus: Focus,
  alias: string | undefined,
  row: NearbyStars['stars'][number],
  displayed: System,
  sizes: readonly StarSize[],
) {
  const { panel, toggle, nav, time } = page;
  const info = facts(s, focus, row, toggle, alias, sizes);
  panel.replaceChildren(info);
  page.look.value = String(s.hip);
  panel.scrollTop = 0;
  nav.show(displayed, focus);
  page.search.show(s);
  nav.bar.hidden = time.root.hidden = !s.planets.length;
}
function controls(
  host: HTMLElement,
  choose: (id: string) => void,
  skyNames: ReadonlyMap<number, string>,
  visiting: boolean,
) {
  const search = picker(choose, skyNames),
    time = clock(),
    nav = navigation(choose);
  const field = element('div', { class: 'exo-field' });
  const panel = element('div', { class: 'exo-panel' });
  // Leave room for the orbit on short phones, keeping the name and detail toggle visible.
  const compact =
    visiting && window.matchMedia('(max-height: 700px) and (max-width: 800px)').matches;
  const toggle = detailsToggle(!compact);
  const linear = element('input', { type: 'checkbox' });
  const hint = element('span');
  const scale = element('label', {}, linear, ' Linear distances');
  const look = button('Look around', () => {
    choose(look.value + '~sky');
  });
  look.className = 'exo-look';
  const description = element('div', { class: 'exo-hint' }, look, scale, hint);
  pauseForEvidence(panel, time.pause);
  host.replaceChildren(search.root, field, panel, nav.bar, description, time.root);
  return { search, time, nav, field, panel, toggle, linear, hint, scale, look };
}

function stage(
  host: HTMLElement,
  field: HTMLElement,
  trip: ReturnType<typeof journey>,
  choose: (key: string | null) => void,
  get: () => { current: System | undefined; focus: Focus },
) {
  const ruler = systemRuler(field, (distance, transition) => {
    scene.go(distance, transition);
  });
  host.append(ruler.node);
  const scene = createScene(
    field,
    trip.points,
    ruler,
    (p) => {
      const { current } = get();
      if (current) choose(String(current.hip) + '~' + (p === 'star' ? p : p.name));
    },
    () => {
      const { current, focus } = get();
      if (!current) return;
      const id = String(current.hip);
      choose(focus !== null && current.planets.length ? id : null);
    },
    trip.landmarks,
  );
  return { ruler, scene };
}

function showSubject(
  page: ReturnType<typeof controls>,
  scene: ReturnType<typeof createScene>,
  current: System,
  focus: Focus,
  outside: string,
) {
  const { linear, scale, hint } = page;
  const exact = linear.checked && !linear.disabled;
  // One orbit is to scale either way: nothing to choose.
  scale.hidden = focus !== null || current.planets.length === 1;
  hint.textContent = hintFor(current, focus, exact);
  scene.show({
    system: current,
    focus,
    linear: exact,
    outside,
  });
}

export function createViewer(
  host: HTMLElement,
  choose: (key: string | null) => void,
  nearby: NearbyStars,
  outside: string,
  named: readonly NamedStar[],
  depths: FigureDepths | null,
): Viewer {
  const visiting = outside === 'Sky' || outside === 'Constellation';
  const trip = journey(host, nearby, named, depths, visiting);
  const { skyNames, display, stars } = trip;
  const page = controls(host, choose, skyNames, visiting);
  const { time, field, panel, linear } = page;
  let current: System | undefined,
    focus: Focus = null,
    jd = 0;
  let looking = false;
  const { scene, ruler } = stage(host, field, trip, choose, () => ({ current, focus }));
  function refresh() {
    if (current && !looking) showSubject(page, scene, display(current), focus, outside);
  }
  linear.addEventListener('change', refresh);
  const loop = animationLoop((seconds) => {
    if (looking) return;
    scene.draw(jd + time.tick(seconds));
  }, 1 / 60);
  loop.start();
  return {
    departure: () => scene.departure(),
    approach(arrive, track) {
      trip.approach(current, arrive, track);
    },
    render(state) {
      const [id, name] = (state.exo ?? '').split('~');
      const s = trip.find(id, name);
      const row = s && stars.stars[s.index];
      if (!s || row?.[2] !== s.parallax) {
        trip.stop();
        panel.textContent = 'No matching host. Choose another star.';
        field.hidden = ruler.node.hidden = true;
        current = undefined;
        return;
      }
      field.hidden = ruler.node.hidden = false;
      const next =
        name === 'star' || name === 'sky'
          ? 'star'
          : (s.planets.find((p) => p.name === name) ?? null);
      jd = momentJulianDay(state.time);
      time.set(s, next, state, s !== current);
      if (s === current && next === focus && looking === (name === 'sky')) return;
      looking = name === 'sky';
      trip.stop();
      current = s;
      focus = next;
      linear.disabled = s.planets.some((p) => axis(p) === null);
      if (looking) {
        time.pause();
        scene.look({ system: display(s), names: trip.landmarks, choose });
        return;
      }
      details(page, s, focus, skyNames.get(s.hip), row, display(s), trip.sizes(s));
      refresh();
    },
    dispose() {
      trip.stop();
      loop.stop();
      scene.dispose();
    },
  };
}
