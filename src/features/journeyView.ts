import { element } from '../ui/dom';
import { describeStop, shareLimit, type Stop, type journeyLog } from './journeyStops';

function button(text: string, action: () => void) {
  const b = element('button', { type: 'button' }, text);
  b.addEventListener('click', action);
  return b;
}
function list(
  stops: readonly Stop[],
  go: (stop: Stop) => void,
  selection?: { chosen: ReadonlySet<Stop>; choose: (stop: Stop, checked: boolean) => void },
) {
  const rows = element('ol');
  for (const stop of stops) {
    const link = button('', () => {
      go(stop);
    });
    const description = describeStop(stop);
    link.append(element('strong', {}, stop.title), element('span', {}, description));
    const row = element('li', {}, link);
    if (selection) {
      const check = element('input', {
        type: 'checkbox',
        'aria-label': 'Include ' + stop.title + ' · ' + description,
      });
      check.checked = selection.chosen.has(stop);
      check.addEventListener('change', () => {
        selection.choose(stop, check.checked);
      });
      row.append(element('label', {}, check));
    }
    rows.append(row);
  }
  return rows;
}
function shareControl(
  log: ReturnType<typeof journeyLog>,
  chosen: Set<Stop>,
  link: HTMLInputElement,
  note: HTMLElement,
) {
  return button('Create link', () => {
    const subset = log.list().filter((stop) => chosen.has(stop));
    const url =
      location.origin +
      location.pathname +
      '?v=1#life-trip=' +
      encodeURIComponent(JSON.stringify(subset));
    link.value = url;
    link.hidden = false;
    link.select();
    note.textContent = 'Copy this link to share only the selected stops.';
    if (!window.isSecureContext || !('clipboard' in navigator)) return;
    void navigator.clipboard.writeText(url).then(
      () => {
        if (link.value === url) note.textContent = 'Journey link copied.';
      },
      () => {
        if (link.value === url) link.select();
      },
    );
  });
}
function emptyJourney() {
  return element(
    'p',
    {},
    'Explore the dinosaur map, follow a family tree or compare the skies over Babylon or Jerusalem. Your stops stay in this tab.',
  );
}

function journeyHeader(
  body: HTMLElement,
  invalid: boolean,
  incoming: readonly Stop[],
  go: (stop: Stop) => void,
) {
  body.append(element('h2', {}, 'My journey'));
  if (invalid)
    body.append(
      element(
        'p',
        {},
        'This shared journey is unavailable. Check that the entire link was copied.',
      ),
    );
  if (incoming.length) body.append(element('h3', {}, 'Shared with you'), list(incoming, go));
}

function sharing(log: ReturnType<typeof journeyLog>, note: HTMLElement) {
  const link = element('input', { readonly: '', 'aria-label': 'Journey link', hidden: '' });
  const chosen = new Set<Stop>();
  const share = shareControl(log, chosen, link, note);
  share.disabled = true;
  function choose(stop: Stop, checked: boolean) {
    if (checked) chosen.add(stop);
    else chosen.delete(stop);
    resetLink();
  }
  function resetLink() {
    link.hidden = true;
    link.value = '';
    share.disabled = !chosen.size || chosen.size > shareLimit;
    note.textContent = count();
  }
  function count() {
    return chosen.size > shareLimit ? 'Choose up to six stops.' : String(chosen.size) + ' selected';
  }
  function reconcile() {
    // At the 24-stop limit the oldest visit can fall off the list.
    for (const stop of chosen) if (!log.list().includes(stop)) chosen.delete(stop);
    resetLink();
    return chosen.size > 0 ? ' · ' + count() : '';
  }
  return { link, share, selection: { chosen, choose }, reconcile };
}

export function showJourney(
  log: ReturnType<typeof journeyLog>,
  incoming: readonly Stop[],
  restore: (stop: Stop) => boolean,
  invalid: boolean,
  current?: Stop,
): void {
  const dialog = element('dialog', { class: 'journey-page', 'aria-label': 'My journey' });
  const body = element('section');
  const note = element('p', { role: 'status' });
  const { link, share, selection, reconcile } = sharing(log, note);
  function go(stop: Stop) {
    if (restore(stop)) dialog.close();
    else note.textContent = 'This stop is unavailable. Choose another discovery.';
  }
  const save = button('Save current view', () => {
    if (!current) return;
    log.record(current, true);
    save.disabled = true;
    note.textContent = 'Saved ' + describeStop(current) + reconcile();
    renderLocal();
    focusLatest();
  });
  const clear = button('Clear journey', () => {
    log.clear();
    reconcile();
    save.disabled = false;
    renderLocal();
    note.textContent = 'Journey cleared from this tab.';
    back.focus();
  });
  const back = button(current ? '← Back to ' + current.title : '← Back', () => {
    dialog.close();
  });
  const actions = element('div', { class: 'journey-actions' }, share, clear);
  const local = element('div');
  function focusLatest() {
    local.querySelector<HTMLButtonElement>('li:last-child button')?.focus();
  }
  const latest = button('Latest stop ↓', focusLatest);
  function renderLocal() {
    const stops = log.list();
    actions.hidden = !stops.length;
    latest.hidden = stops.length < 4;
    if (!stops.length) {
      local.replaceChildren(emptyJourney());
      return;
    }
    local.replaceChildren(
      element('p', {}, 'Revisit a stop or select up to six to share in visit order.'),
      list(stops, go, selection),
    );
  }
  journeyHeader(body, invalid, incoming, go);
  body.append(
    element('div', { class: 'journey-tab' }, element('h3', {}, 'In this tab'), latest),
    local,
  );
  if (current)
    body.insertBefore(
      element(
        'div',
        { class: 'journey-current' },
        element('span', {}, describeStop(current)),
        save,
      ),
      local,
    );
  renderLocal();
  dialog.append(back, body, element('footer', {}, actions, note, link));
  document.body.append(dialog);
  dialog.addEventListener('close', () => {
    dialog.remove();
  });
  dialog.showModal();
}
