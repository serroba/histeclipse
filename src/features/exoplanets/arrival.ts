import type { StarTrack } from '../../ui/starArrival';
import { takeStar } from '../../ui/starArrival';

/** Align the new scene's sun with the old star, then ease it into the space
 * beside the information panel. Never expose the empty canvas while loading. */
export function arrival(
  stage: HTMLDialogElement,
):
  | { track: StarTrack | undefined; reveal: (fromSpace?: boolean) => void; finish(): void }
  | undefined {
  const star = takeStar(stage.ownerDocument);
  if (!star) return;
  stage.classList.add('approaching');
  let active = true;
  let end: number | undefined;
  // A trackpad runs on for a second after the fingers lift: the zoom that came here ends here,
  // not in the star's surface.
  const hush = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  const finish = () => {
    if (!active) return;
    active = false;
    window.clearTimeout(end);
    stage.removeEventListener('wheel', hush, true);
    stage.classList.remove('approaching', 'arriving', 'from-space');
    star.release();
  };
  return {
    track: star.track,
    finish,
    reveal(fromSpace = false) {
      const field = stage.querySelector<HTMLElement>('.exo-field');
      if (field?.hidden !== false) {
        finish();
        return;
      }
      const box = field.getBoundingClientRect();
      const x = fromSpace ? stage.clientWidth / 2 : star.x;
      const y = fromSpace ? stage.clientHeight / 2 : star.y;
      stage.style.setProperty('--from-star-x', String(x - box.left - box.width / 2) + 'px');
      stage.style.setProperty('--from-star-y', String(y - box.top - box.height / 2) + 'px');
      if (fromSpace) stage.classList.add('from-space');
      else stage.addEventListener('wheel', hush, { capture: true, passive: false });
      stage.classList.add('arriving');
      // The viewer draws on its next animation frame. Keep the globe visible
      // through that first paint, including WebGL shader compilation.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!active) return;
          stage.classList.remove('approaching');
          if (fromSpace) stage.querySelector<HTMLButtonElement>('.exo-exit')?.focus();
          end = window.setTimeout(finish, 980);
        }),
      );
    },
  };
}

/** Glide out to the same disc size and bearing before handing the view back. */
export function recede(stage: HTMLDialogElement, close: () => void): () => void {
  const field = stage.querySelector<HTMLElement>('.exo-field');
  if (
    !field ||
    stage.matches('.approaching,.arriving') ||
    field.querySelector('.outlook') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    close();
    return () => undefined;
  }
  const box = field.getBoundingClientRect();
  const style = field.style;
  const dx = stage.clientWidth / 2 - box.left - box.width / 2;
  const dy = stage.clientHeight / 2 - box.top - box.height / 2;
  const start = performance.now();
  stage.classList.add('receding');
  let frame = 0;
  function clear() {
    cancelAnimationFrame(frame);
    stage.classList.remove('receding');
    stage.style.removeProperty('opacity');
    style.removeProperty('translate');
    delete stage.dataset['recede'];
  }
  function tick(now: number) {
    const t = Math.min(1, Math.max(0, (now - start) / 620));
    const amount = t * t * (3 - 2 * t);
    stage.dataset['recede'] = String(amount);
    style.translate = String(dx * amount) + 'px ' + String(dy * amount) + 'px';
    stage.style.opacity = String(Math.min(1, (1 - t) * 4));
    if (t < 1) frame = requestAnimationFrame(tick);
    else {
      clear();
      close();
    }
  }
  tick(start);
  return clear;
}
