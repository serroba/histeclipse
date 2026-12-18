import type { Comparison, Track } from '../../state/comparison';
import { element } from '../../ui/dom';
import type { TimelineRecord } from '../feature';
import './comparison.css';

export type RecordAt = Omit<TimelineRecord, 'inspect'> & {
  inspect?: () => void;
  from?: number;
  to?: number;
};
interface Span {
  oldest: number;
  youngest: number;
}
interface Model extends Comparison {
  names: Map<string, string>;
  available: Track[];
  span: Span;
  expanded: Set<Track>;
  data: Map<string, readonly RecordAt[] | null>;
}
export interface Actions {
  add: (track: Track) => void;
  remove: (track: Track) => void;
  move: (track: Track, by: number) => void;
  choose: (track: Track, record: RecordAt) => void;
  boundary: () => void;
  finish: () => void;
}
function button(label: string, text: string, run: () => void) {
  const b = element('button', { type: 'button', 'aria-label': label, title: label }, text);
  b.addEventListener('click', run);
  return b;
}
function age(r: RecordAt) {
  return (r.from === undefined ? String(r.ma) : `${String(r.from)}–${String(r.to)}`) + ' Ma';
}
function position(ma: number, { oldest, youngest }: Span) {
  return Math.max(0, Math.min(100, ((oldest - ma) * 100) / (oldest - youngest)));
}
function line(ma: number, span: Span, kind: string) {
  const node = element('span', { class: kind, 'aria-hidden': 'true' });
  node.style.left = String(position(ma, span)) + '%';
  return node;
}
function inView(record: RecordAt, span: Span): boolean {
  if (record.from !== undefined && record.to !== undefined)
    return record.from > span.youngest && record.to < span.oldest;
  return record.ma >= span.youngest && record.ma <= span.oldest;
}

function plot(track: Track, rows: readonly RecordAt[], model: Model, actions: Actions) {
  const { span, selected } = model;
  const rail = element('div', { class: 'comparison-rail' });
  if (span.oldest >= 66 && span.youngest <= 66) rail.append(line(66, span, 'comparison-boundary'));
  const visible = rows.filter((r) => inView(r, span));
  for (const r of visible) {
    const dot = button(`${age(r)} · ${r.title} · ${r.place}`, '', () => {
      actions.choose(track, r);
    });
    dot.dataset['record'] = r.id;
    dot.setAttribute('aria-pressed', String(selected?.track === track && selected.id === r.id));
    const x = position(r.from ?? r.ma, span);
    dot.style.left = String(x) + '%';
    if (r.to !== undefined) {
      dot.className = 'comparison-bin';
      dot.style.width = String(position(r.to, span) - x) + '%';
    }
    rail.append(dot);
  }
  if (rows.length && !visible.length)
    rail.append(element('span', { class: 'comparison-gap' }, 'No records in view'));
  const cursor = line(span.oldest, span, 'comparison-cursor');
  rail.append(cursor);
  return { rail, cursor, visible };
}

function evidence(
  track: Track,
  name: string,
  rows: readonly RecordAt[],
  model: Model,
  actions: Actions,
) {
  const chosen = model.selected?.track === track ? model.selected.id : null;
  const record = rows.find((r) => r.id === chosen);
  const picker = element(
    'select',
    { 'aria-label': 'Choose evidence for ' + name },
    element('option', { value: '' }, 'Choose a record…'),
    ...rows.map((r) => element('option', { value: r.id }, age(r) + ' · ' + r.title)),
  );
  picker.value = record?.id ?? '';
  picker.addEventListener('change', () => {
    const next = rows.find((r) => r.id === picker.value);
    if (next) actions.choose(track, next);
  });
  const box = element('div', { class: 'comparison-evidence' }, picker);
  if (record) {
    box.append(element('span', {}, record.place));
    if (record.inspect)
      box.append(button('Inspect ' + record.title, 'Inspect evidence', record.inspect));
    else
      box.append(
        element(
          'a',
          { href: 'https://paleobiodb.org/', target: '_blank', rel: 'noopener' },
          'Source · PBDB',
        ),
      );
  } else if (chosen !== null) box.append('This record is unavailable.');
  return box;
}

// A nearby plotted date is not evidence at the cursor. Keep its age visible.
function readAt(box: HTMLElement, visible: readonly RecordAt[], track: Track, actions: Actions) {
  let last: RecordAt | null | undefined;
  let exact = false;
  return (ma: number) => {
    if (!visible.length) return;
    let near: RecordAt | null = null;
    for (const item of visible) {
      if (item.from !== undefined && item.to !== undefined) {
        if (ma >= item.to && ma < item.from) near = item;
      } else if (!near || Math.abs(item.ma - ma) < Math.abs(near.ma - ma)) near = item;
    }
    const at = near?.ma === ma;
    if (last === near && at === exact) return;
    last = near;
    exact = at;
    if (!near) {
      box.textContent = 'No mammal records in this interval';
      return;
    }
    const record = near;
    const prefix = at || record.from !== undefined ? '' : 'Nearest · ';
    const text = prefix + age(record) + ' · ' + record.title;
    box.replaceChildren(
      button(text, text, () => {
        actions.choose(track, record);
      }),
    );
  };
}

function row(track: Track, i: number, model: Model, actions: Actions) {
  const name = model.names.get(track) ?? track;
  const rows = model.data.get(track);
  const details = element('details', { class: 'comparison-track' });
  details.open = model.expanded.has(track);
  details.addEventListener('toggle', () => {
    if (!details.isConnected) return;
    if (details.open) model.expanded.add(track);
    else model.expanded.delete(track);
  });
  const label = element('summary', {}, name);
  details.append(label);
  if (rows && rows.length > 0) details.append(evidence(track, name, rows, model, actions));
  const tools = element('div', { class: 'comparison-tools' });
  if (i > 0)
    tools.append(
      button('Move ' + name + ' up', '↑', () => {
        actions.move(track, -1);
      }),
    );
  if (i + 1 < model.tracks.length)
    tools.append(
      button('Move ' + name + ' down', '↓', () => {
        actions.move(track, 1);
      }),
    );
  tools.append(
    button('Remove ' + name, '×', () => {
      actions.remove(track);
    }),
  );
  const { rail, cursor, visible } = plot(track, rows ?? [], model, actions);
  if (!rows || rows.length === 0)
    rail.append(
      element(
        'span',
        { class: 'comparison-gap' },
        rows === undefined ? 'Loading…' : rows === null ? 'Unavailable' : 'No records',
      ),
    );
  const group = element(
    'div',
    { class: 'comparison-row', 'data-track': track },
    details,
    tools,
    rail,
  );
  const readout = element('div', { class: 'comparison-readout' });
  if (visible.length) group.append(readout);
  const update = readAt(readout, visible, track, actions);
  return { group, cursor, update };
}

export function drawTracks(
  root: HTMLElement,
  model: Model,
  actions: Actions,
): (ma: number) => void {
  const { available, names, tracks, span } = model;
  const add = element(
    'select',
    { 'aria-label': 'Add story' },
    element('option', { value: '' }, '+ Add story'),
    ...available.map((t) => element('option', { value: t }, names.get(t) ?? t)),
  );
  add.addEventListener('change', () => {
    const track = available.find((t) => t === add.value);
    if (track) actions.add(track);
  });
  const time = element('strong');
  const header = element('div', { class: 'comparison-head' }, time);
  if (available.length) header.append(add);
  header.append(button('End comparison', 'Done', actions.finish));
  const range = element(
    'div',
    { class: 'comparison-range' },
    element('span', {}, String(span.oldest) + ' Ma'),
    ...(span.oldest >= 66 && span.youngest <= 66
      ? [button('Go to the end-Cretaceous boundary', 'K–Pg · 66 Ma', actions.boundary)]
      : []),
    element('span', {}, span.youngest === 0 ? 'Today' : String(span.youngest) + ' Ma'),
  );
  const rows = tracks.map((track, i) => row(track, i, model, actions));
  const note = element(
    'details',
    { class: 'comparison-note' },
    element('summary', {}, 'How to read these records'),
    element(
      'p',
      {},
      'Dots mark local finds at their plotted ages. Inspect the evidence for dating ranges. Bars group worldwide mammal records in 5-million-year intervals. Choosing a bar moves to its midpoint. Gaps mean no records here. Expand a track to reach overlapping finds or dates outside the window. Shared timing alone cannot show cause. Play may slow near finds in any active story.',
    ),
  );
  const active = document.activeElement;
  const restore =
    active && root.contains(active)
      ? active.closest<HTMLElement>('[data-track]')?.dataset['track']
      : undefined;
  root.replaceChildren(header, range, ...rows.map((r) => r.group), note);
  if (restore !== undefined) {
    const row = rows.find((r) => r.group.dataset['track'] === restore);
    const control =
      row?.group.querySelector<HTMLElement>('details[open] select') ??
      row?.group.querySelector('summary') ??
      add;
    control.focus({ preventScroll: true });
  }
  return (ma) => {
    time.textContent = String(Math.round(ma * 1000) / 1000) + ' Ma';
    const x = String(position(ma, span)) + '%';
    for (const r of rows) {
      r.cursor.style.left = x;
      r.update(ma);
    }
  };
}
