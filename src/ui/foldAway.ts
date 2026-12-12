/**
 * A choice folded behind one button (#1619): the header's ⋯ and a phone's view picker. A
 * disclosure, not an ARIA menu: `data-open` on the root says whether its choices are drawn (the
 * CSS draws them or not), the button says so in `aria-expanded`, and Tab walks the choices.
 * Escape, a press anywhere else, or picking a choice folds them again.
 */

/** Wire `toggle` to open and close `root`'s choices; returns how to set it from outside. */
export function foldAway(root: HTMLElement, toggle: HTMLButtonElement): (open: boolean) => void {
  const isOpen = (): boolean => root.hasAttribute('data-open');
  const onKey = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;
    setOpen(false);
    toggle.focus();
  };
  const onPress = (event: Event): void => {
    if (!(event.target instanceof Node) || !root.contains(event.target)) setOpen(false);
  };
  function setOpen(open: boolean): void {
    if (open === isOpen()) return;
    toggle.setAttribute('aria-expanded', String(open));
    root.toggleAttribute('data-open', open);
    if (open) {
      document.addEventListener('keydown', onKey);
      document.addEventListener('pointerdown', onPress, true);
    } else {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPress, true);
    }
  }
  toggle.setAttribute('aria-expanded', 'false');
  toggle.addEventListener('click', () => {
    setOpen(!isOpen());
  });
  // A choice picked: its own handler has run; the fold steps aside for what it opened.
  root.addEventListener('click', (event) => {
    const picked = event.target instanceof Element ? event.target.closest('button') : null;
    if (picked !== null && picked !== toggle) setOpen(false);
  });
  return setOpen;
}
