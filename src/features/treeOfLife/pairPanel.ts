import { periodAt, periodShort } from '../../deepTime/periods';
import { ancestry, type LineageGroup } from '../../data/lineages';
import { element } from '../../ui/dom';
import { citedParagraph } from '../../ui/citedText';
import { elementAt } from '../../util/arrays';
import { roundMa, type LineagesView } from '../../state/viewState';
import type { Loaded, Moment } from './lineagesTree';
import { bins, relatives, sharedGroup, subject, type Pair, type Subject } from './organismPair';
import { pairMap } from './pairMap';
import './pairPanel.css';

import { branch, button } from './pairBranch';
function evidence(pair: Pair) {
  const paths = pair.map((s) => ancestry(s.data.lineages, s.node.index));
  const bat = paths.some((path) => path.some((n) => n.name === 'Chiroptera'));
  const bird = pair.some((s) => s.node.name === 'Archaeopteryx');
  const box = element(
    'div',
    { class: 'pair-evidence' },
    element('strong', {}, 'Shared group · ' + sharedGroup(pair)),
    element(
      'p',
      {},
      'This is a taxonomic group. Its name gives no date for the last common ancestor. The map shows reconstructed fossil sites from the Paleobiology Database.',
    ),
  );
  if (bat && bird)
    box.append(
      element('strong', {}, 'One forelimb, two origins of flight'),
      citedParagraph(
        'Birds and bats inherited the same basic forelimb from their [amniote ancestors](ford2020). Each lineage evolved [powered flight independently](dudley2007). In Archaeopteryx, [wing bones](voeten2018) point to short bursts of flapping with feathered wings. In bats, [elongated fingers](sears2006) support a skin membrane.',
      ),
    );
  else if (paths.every((path) => path.some((n) => n.name === 'Chiroptera')))
    box.append(
      citedParagraph(
        'Both are bats. Their [elongated fingers](sears2006) support the wing membrane. The map records fossil sites and cannot tell us how each species flew.',
      ),
    );
  if (pair.some((s) => s.node.name === 'Icaronycteris'))
    box.append(
      citedParagraph(
        'In Wyoming, a [52-million-year-old Icaronycteris gunnelli skeleton](rietbergen2023) preserves long wing fingers. The map groups finds for the whole genus in 5 Myr intervals.',
      ),
    );
  return box;
}

function rails(old: number, young: number, left: number[], right: number[]) {
  const tracks = element('div', { class: 'pair-tracks' });
  const position = (v: number) => String((100 * (old - v)) / (old - young || 1)) + '%';
  for (const values of [left, right]) {
    const track = element('div');
    for (const value of values) {
      const marker = element('i');
      marker.style.left = position(value);
      track.append(marker);
    }
    tracks.append(track);
  }
  const cursor = element('span');
  tracks.append(cursor);
  return { tracks, cursor, position };
}
function timeline(pair: Pair, age: number, jump: (ma: number, scrub?: boolean) => void) {
  const [a, b] = pair;
  const left = bins(a),
    right = bins(b);
  const shared = left.filter((v) => right.includes(v));
  const dates = [...new Set([...left, ...right, age])];
  const old = Math.max(...dates),
    young = Math.min(...dates);
  const range = element('input', {
    type: 'range',
    min: String(-old),
    max: String(-young),
    step: 'any',
    'aria-label': 'Comparison age in millions of years',
  });
  const output = element('strong');
  range.disabled = old === young;
  const { tracks, cursor, position } = rails(old, young, left, right);
  const options = [...new Set([...left, ...right])].sort((x, y) => y - x);
  const list = element(
    'div',
    { class: 'pair-dates' },
    ...options.map((v) =>
      button(
        String(v) + ' Ma ' + (left.includes(v) ? '●' : '') + (right.includes(v) ? '■' : ''),
        () => {
          jump(v);
        },
      ),
    ),
  );
  range.oninput = () => {
    jump(roundMa(-Number(range.value)), true);
  };
  for (const [i, control] of Array.from(list.children).entries()) {
    const date = elementAt(options, i);
    control.setAttribute(
      'aria-description',
      [left.includes(date) ? a.node.name : '', right.includes(date) ? b.node.name : '']
        .filter(Boolean)
        .join(' and '),
    );
  }
  const root = element(
    'div',
    { class: 'pair-time' },
    output,
    tracks,
    range,
    list,
    element(
      'p',
      {},
      shared.length
        ? String(shared.length) +
            (shared.length === 1 ? ' shared 5 Myr interval.' : ' shared 5 Myr intervals.') +
            ' Sharing an interval alone cannot establish that these animals met.'
        : 'No shared 5 Myr intervals in these records. Gaps may reflect missing fossils. Choose a date to visit either record.',
    ),
  );
  return {
    root,
    update(ma: number) {
      output.textContent = ma === 0 ? 'Present day' : String(ma) + ' million years ago';
      const period = periodAt(ma);
      if (period) output.textContent += ' · ' + periodShort(period);
      range.setAttribute('aria-valuetext', output.textContent);
      cursor.style.left = position(ma);
      range.value = String(-ma);
      for (const [i, control] of Array.from(list.children).entries())
        control.setAttribute(
          'aria-pressed',
          String(elementAt(options, i) === Math.round(ma / 5) * 5),
        );
    },
  };
}

type Prepare = (group: LineageGroup) => Promise<Loaded>;
async function example(flight: boolean, prepare: Prepare): Promise<Pair> {
  const mammals = await prepare('mammals');
  return flight
    ? [subject(await prepare('dinosaurs'), 39240), subject(mammals, 40632)]
    : [subject(mammals, 40675), subject(mammals, 40671)];
}

function chooseBranches(
  branches: HTMLElement,
  pair: Pair,
  render: (next: Pair) => void,
  follow: (s: Subject) => void,
) {
  const [a, b] = pair;
  branches.replaceChildren(
    branch(
      a,
      b,
      0,
      (s) => {
        render([s, b]);
      },
      follow,
    ),
    branch(
      b,
      a,
      1,
      (s) => {
        render([a, s]);
      },
      follow,
    ),
  );
}
function tools(
  back: HTMLElement,
  status: HTMLElement,
  load: (flight: boolean) => Promise<void>,
  swap: () => void,
) {
  return element(
    'div',
    { class: 'pair-tools' },
    back,
    button('Bird and bat', () => {
      void load(true);
    }),
    button('Two bats', () => {
      void load(false);
    }),
    button('Swap', swap),
    status,
  );
}
function explorer(
  initial: Pair,
  age: number,
  globe: boolean,
  floor: (ma: number) => string,
  prepare: Prepare,
  exit: (view?: LineagesView) => void,
) {
  let pair = initial;
  const world = pairMap(floor, pair, age, globe);
  const branches = element('div', { class: 'pair-branches' });
  const content = element('div', { class: 'pair-content' });
  const status = element('span', { role: 'status' });
  let version = 0;
  function follow({ data, node }: Subject) {
    exit({
      group: data.lineages.id,
      pick: node.pbdb,
      at: age,
      ...(world.globe() ? { globe: true } : {}),
    });
  }
  function render(next: Pair) {
    version++;
    status.textContent = '';
    pair = next;
    chooseBranches(branches, pair, render, follow);
    const time = timeline(pair, age, update);
    function update(ma: number, scrub = false) {
      age = ma;
      time.update(ma);
      world.update(pair, ma, scrub);
    }
    content.replaceChildren(
      element('div', { class: 'pair-ancestor' }, sharedGroup(pair)),
      branches,
      time.root,
    );
    update(age);
    description.replaceChildren(evidence(pair));
  }
  async function load(flight: boolean) {
    const token = ++version;
    status.textContent = 'Loading records…';
    try {
      const next = await example(flight, prepare);
      if (token === version) render(next);
    } catch {
      if (token === version) status.textContent = 'Could not load those records. Try again.';
    }
  }
  const description = element('div');
  const back = button('← Back to tree', () => {
    exit();
  });
  const root = element(
    'section',
    { class: 'pair-panel', 'aria-label': 'Compare organisms' },
    tools(back, status, load, () => {
      render([pair[1], pair[0]]);
    }),
    element('div', { class: 'lineages-stage' }, content, world.root),
    description,
  );
  return {
    root,
    start() {
      render(initial);
      back.focus({ preventScroll: true });
    },
    dispose() {
      version++;
      world.dispose();
      root.remove();
    },
  };
}

export function comparisonControl(
  dialog: HTMLElement,
  prepare: Prepare,
  floor: (ma: number) => string,
  begin: () => Moment | null,
  follow: (view: LineagesView) => void,
): { launch: HTMLButtonElement; reset: () => void; back: () => boolean } {
  let active: ReturnType<typeof explorer> | undefined;
  let scroll = 0;
  const launch = button('Compare organisms', () => {
    const now = begin();
    if (!now) return;
    scroll = dialog.scrollTop;
    const globe = dialog.querySelector('.is-globe') !== null;
    const pair = relatives(now.data, now.picked);
    active = explorer(pair, roundMa(now.at), globe, floor, prepare, (view) => {
      reset();
      launch.focus({ preventScroll: true });
      if (view) follow(view);
    });
    dialog.classList.add('comparing-organisms');
    dialog.append(active.root);
    dialog.scrollTop = 0;
    active.start();
  });
  launch.className = 'pair-launch';
  function reset() {
    if (!active) return;
    active.dispose();
    active = undefined;
    dialog.classList.remove('comparing-organisms');
    dialog.scrollTop = scroll;
  }
  return {
    launch,
    reset,
    back() {
      if (!active) return false;
      reset();
      launch.focus({ preventScroll: true });
      return true;
    },
  };
}
