import { takeStar } from '../../ui/starArrival';

/** Align the new scene's sun with the old star, then ease it into the space
 * beside the information panel. Never expose the empty canvas while loading. */
export function arrival(
  stage: HTMLDialogElement,
): { reveal: (fromSpace?: boolean) => void; finish(): void } | undefined {
  const star = takeStar(stage.ownerDocument);
  if (!star) return;
  stage.classList.add('approaching');
  let active = true;
  let end: number | undefined;
  const finish = () => {
    if (!active) return;
    active = false;
    window.clearTimeout(end);
    stage.classList.remove('approaching', 'arriving', 'from-space');
    star.release();
  };
  return {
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
