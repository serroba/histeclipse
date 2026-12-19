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
  choose?: (stop: Stop, checked: boolean) => void,
) {
  const rows = element('ol');
  for (const stop of stops) {
    const link = button('', () => {
      go(stop);
    });
    link.append(element('strong', {}, stop.title), element('span', {}, describeStop(stop)));
    const row = element('li', {}, link);
    if (choose) {
      const check = element('input', { type: 'checkbox', 'aria-label': 'Include ' + stop.title });
      check.addEventListener('change', () => {
        choose(stop, check.checked);
      });
      row.append(check);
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
    link.value =
      location.origin +
      location.pathname +
      '?v=1#life-trip=' +
      encodeURIComponent(JSON.stringify(subset));
    link.hidden = false;
    link.select();
    note.textContent = 'Copy this link to share only the selected stops.';
    if (!window.isSecureContext) return;
    void navigator.clipboard.writeText(link.value).then(
      () => {
        note.textContent = 'Journey link copied.';
      },
      () => {
        link.select();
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
  dialog: HTMLDialogElement,
  invalid: boolean,
  incoming: readonly Stop[],
  go: (stop: Stop) => void,
  current?: Stop,
) {
  body.append(
    button(current ? '← Back to ' + current.title : '← Back', () => {
      dialog.close();
    }),
    element('h2', {}, 'My journey'),
  );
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
  const link = element('input', { readonly: '', 'aria-label': 'Journey link', hidden: '' });
  const chosen = new Set<Stop>();
  const share = shareControl(log, chosen, link, note);
  share.disabled = true;
  function go(stop: Stop) {
    if (restore(stop)) dialog.close();
    else note.textContent = 'This stop is unavailable. Choose another discovery.';
  }
  function choose(stop: Stop, checked: boolean) {
    if (checked) chosen.add(stop);
    else chosen.delete(stop);
    link.hidden = true;
    share.disabled = !chosen.size || chosen.size > shareLimit;
    note.textContent =
      chosen.size > shareLimit ? 'Choose up to six stops.' : String(chosen.size) + ' selected';
  }
  const save = button('Save current view', () => {
    if (!current) return;
    log.record(current, true);
    save.disabled = true;
    chosen.clear();
    share.disabled = true;
    link.hidden = true;
    renderLocal();
    note.textContent = 'Saved ' + describeStop(current);
  });
  const clear = button('Clear journey', () => {
    log.clear();
    chosen.clear();
    link.hidden = true;
    note.textContent = 'Journey cleared from this tab.';
    save.disabled = false;
    share.disabled = true;
    renderLocal();
  });
  const local = element('div');
  function renderLocal() {
    const stops = log.list();
    if (!stops.length) {
      local.replaceChildren(emptyJourney());
      return;
    }
    local.replaceChildren(
      element('p', {}, 'Revisit a discovery or select up to six stops to share in visit order.'),
      list(stops, go, choose),
      element('footer', {}, share, clear),
    );
  }
  journeyHeader(body, dialog, invalid, incoming, go, current);
  body.append(element('h3', {}, 'In this tab'), local, note, link);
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
  dialog.append(body);
  document.body.append(dialog);
  dialog.addEventListener('close', () => {
    dialog.remove();
  });
  dialog.showModal();
}
