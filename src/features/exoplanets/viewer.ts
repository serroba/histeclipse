import type { NamedStar } from '../../data/starNames';
import { flight } from './flight';
import { planetReports } from '../../data/planetReports';
import { starPoints, type NearbyStars } from '../../data/nearbyStars';
import { starColor } from '../../sky/starColor';
import { momentJulianDay, type ViewState } from '../../state/viewState';
import { formatDate } from '../../time/format';
import { element } from '../../ui/dom';
import { animationLoop } from '../../util/animationLoop';
import { axis, label, matching, systems, toScale, type System, type Focus } from './catalogue';
import { detailsToggle, facts } from './evidence';
import { systemRuler } from './ruler';
import { createScene } from './scene';

export interface Viewer {
  render(state: ViewState): void;
  approach(arrive: (fromSpace?: boolean) => void): void;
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

/** Keep a stable object for the 3D model and the archive name for the evidence. */
function namedHosts(names: ReadonlyMap<number, string>) {
  const named = new Map<System, System>();
  for (const system of systems) {
    const name = names.get(system.hip);
    if (name !== undefined) named.set(system, { ...system, name });
  }
  return (system: System) => named.get(system) ?? system;
}

function journey(host: HTMLElement, stars: NearbyStars, named: readonly NamedStar[]) {
  const skyNames = new Map(named.map((star) => [star.hip, star.name]));
  const landmarks = new Map(named.map((star) => [star.index, star.name]));
  const points = starPoints(stars, starColor);
  const destinations = new Map(systems.map((s) => [s.hip, s]));
  for (const { hip, index, name } of named) {
    const row = stars.stars[index];
    if (row && !destinations.has(hip))
      destinations.set(hip, { hip, index, name, parallax: row[2], planets: [] });
  }
  const display = namedHosts(skyNames);
  let closeFlight: (() => void) | undefined;
  function showSun(s: System) {
    closeFlight = flight(host, points, landmarks, display(s));
  }

  function stop() {
    closeFlight?.();
    closeFlight = undefined;
  }
  return {
    skyNames,
    points,
    display,
    showSun,
    stop,
    find(id: string | undefined, name: string | undefined) {
      const s = destinations.get(Number(id));
      if (s && (s.planets.length || name === 'star')) return s;
      return undefined;
    },
    approach(current: System | undefined, focus: Focus, arrive: (space?: boolean) => void) {
      if (!current || focus !== 'star') {
        arrive();
        return;
      }
      closeFlight = flight(host, points, landmarks, display(current), () => {
        arrive(true);
      });
    },
  };
}

function details(
  page: ReturnType<typeof controls>,
  s: System,
  focus: Focus,
  alias: string | undefined,
  showSun: (s: System) => void,
  row: NearbyStars['stars'][number],
) {
  const { panel, toggle, nav, time } = page;
  const info = facts(s, focus, row, toggle, alias);
  if (focus === 'star')
    info.querySelector('.exo-evidence')?.prepend(
      button('Find the Sun', () => {
        time.pause();
        showSun(s);
      }),
    );
  panel.replaceChildren(info);
  nav.bar.hidden = time.root.hidden = !s.planets.length;
}
function controls(
  host: HTMLElement,
  choose: (id: string) => void,
  skyNames: ReadonlyMap<number, string>,
) {
  const search = picker(choose, skyNames),
    time = clock(),
    nav = navigation(choose);
  const field = element('div', { class: 'exo-field' });
  const panel = element('div', { class: 'exo-panel' });
  const toggle = detailsToggle();
  const linear = element('input', { type: 'checkbox' });
  const hint = element('span');
  const scale = element('label', {}, linear, ' Linear distances');
  const description = element('div', { class: 'exo-hint' }, scale, hint);
  pauseForEvidence(panel, time.pause);
  host.replaceChildren(search.root, field, panel, nav.bar, description, time.root);
  return { search, time, nav, field, panel, toggle, linear, hint, scale };
}

export function createViewer(
  host: HTMLElement,
  choose: (key: string | null) => void,
  stars: NearbyStars,
  outside: string,
  named: readonly NamedStar[],
): Viewer {
  const trip = journey(host, stars, named);
  const { skyNames, points, display } = trip;
  const page = controls(host, choose, skyNames);
  const { search, time, nav, field, panel, linear, hint, scale } = page;
  const ruler = systemRuler(field, (distance, transition) => {
    scene.go(distance, transition);
  });
  host.append(ruler.node);
  let current: System | undefined,
    focus: Focus = null,
    jd = 0;
  const scene = createScene(
    field,
    points,
    ruler,
    (p) => {
      if (current) choose(String(current.hip) + '~' + (p === 'star' ? p : p.name));
    },
    () => {
      if (current) choose(focus !== null && current.planets.length ? String(current.hip) : null);
    },
  );
  function refresh() {
    if (!current) return;
    const exact = linear.checked && !linear.disabled;
    // One orbit is to scale either way: nothing to choose.
    scale.hidden = focus !== null || current.planets.length === 1;
    hint.textContent = hintFor(current, focus, exact);
    scene.show({ system: display(current), focus, linear: exact, outside });
  }
  linear.addEventListener('change', refresh);
  const loop = animationLoop((seconds) => {
    scene.draw(jd + time.tick(seconds));
  }, 1 / 60);
  loop.start();
  return {
    approach(arrive) {
      trip.approach(current, focus, arrive);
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
      const next = name === 'star' ? 'star' : (s.planets.find((p) => p.name === name) ?? null);
      jd = momentJulianDay(state.time);
      time.set(s, next, state, s !== current);
      if (s === current && next === focus) return;
      trip.stop();
      current = s;
      focus = next;
      linear.disabled = s.planets.some((p) => axis(p) === null);
      details(page, s, focus, skyNames.get(s.hip), trip.showSun, row);
      panel.scrollTop = 0;
      nav.show(display(s), focus);
      search.show(s);
      refresh();
    },
    dispose() {
      trip.stop();
      loop.stop();
      scene.dispose();
    },
  };
}
