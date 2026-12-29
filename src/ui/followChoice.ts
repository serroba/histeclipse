/** Back can resume a choice in Search or Explore. Only the prior history entry is
 * marked. The list, focus and any query remain in this page, outside the URL. */
export function followChoice(
  dialog: HTMLDialogElement,
  button: HTMLButtonElement,
  open: () => void,
  list: HTMLElement = dialog,
  restore: () => void = () => {
    dialog.showModal();
  },
): AbortController | undefined {
  const scroll = list.scrollTop;
  const key = performance.timeOrigin + performance.now();
  const before = history.state as Record<string, unknown> | null;
  history.replaceState({ ...before, choiceReturn: key }, '');
  dialog.close();
  open();
  const here = () => (history.state as { choiceReturn?: number } | null)?.choiceReturn === key;
  // Opening a picker, or picking the current view, may not navigate at all.
  if (here()) {
    history.replaceState(before, '');
    return;
  }
  const events = new AbortController();
  let returned = false;
  window.addEventListener(
    'popstate',
    () => {
      if (!button.isConnected) {
        events.abort();
        return;
      }
      if (here()) {
        returned = true;
        if (!dialog.open) restore();
        list.scrollTop = scroll;
        button.focus({ preventScroll: true });
      } else if (returned) {
        returned = false;
        dialog.close();
      }
    },
    { signal: events.signal },
  );
  dialog.addEventListener(
    'close',
    () => {
      // A queued close from the outward visit can arrive after Back reopens the dialog.
      if (returned && !dialog.open) events.abort();
    },
    { signal: events.signal },
  );
  return events;
}
