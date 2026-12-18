import { takeStar } from '../../ui/starArrival';

/** Align the new scene's sun with the old star, then ease it into the space
 * beside the information panel. Never expose the empty canvas while loading. */
export function arrival(stage: HTMLDialogElement): { reveal(): void; finish(): void } | undefined {
  const star = takeStar(stage.ownerDocument);
  if (!star) return;
  stage.classList.add('approaching');
  let active = true;
  let end: number | undefined;
  const finish = () => {
    if (!active) return;
    active = false;
    window.clearTimeout(end);
    stage.classList.remove('approaching', 'arriving');
    star.release();
  };
  return {
    finish,
    reveal() {
      const field = stage.querySelector<HTMLElement>('.exo-field');
      if (field?.hidden !== false) {
        finish();
        return;
      }
      const box = field.getBoundingClientRect();
      stage.style.setProperty('--from-star-x', String(star.x - box.left - box.width / 2) + 'px');
      stage.style.setProperty('--from-star-y', String(star.y - box.top - box.height / 2) + 'px');
      stage.classList.add('arriving');
      // The viewer draws on its next animation frame. Keep the globe visible
      // through that first paint, including WebGL shader compilation.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!active) return;
          stage.classList.remove('approaching');
          end = window.setTimeout(finish, 980);
        }),
      );
    },
  };
}
