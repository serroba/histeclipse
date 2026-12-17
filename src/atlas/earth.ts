import type { Globe } from '../globe/globe';

/** Lend the explorer the actual WebGL surface, including its camera, controls and labels.
 * Keep the host viewport-sized so picking and projection stay in the same coordinates. */
export function earthSurface(
  host: HTMLElement,
  globe: Pick<Globe, 'setInsets' | 'flyTo' | 'zoomTo' | 'setCamera'>,
): Earth {
  const anchor = document.createComment('Earth');
  let normal = { top: 0, bottom: 0, left: 0 };
  function centre(dialog: HTMLElement): void {
    const bounds = dialog.querySelector('.atlas-stage')?.getBoundingClientRect();
    if (bounds && host.parentElement === dialog) {
      globe.setInsets({
        top: bounds.top,
        bottom: window.innerHeight - bounds.bottom,
        left: bounds.left,
        right: window.innerWidth - bounds.right,
      });
    }
  }
  let observer: ResizeObserver | undefined;
  return {
    flyTo: globe.flyTo.bind(globe),
    setCamera: globe.setCamera.bind(globe),
    zoomTo: globe.zoomTo.bind(globe),
    insets(top: number, bottom: number, left: number) {
      normal = { top, bottom, left };
      if (!anchor.isConnected) globe.setInsets(normal);
    },
    attach(dialog: HTMLDialogElement) {
      if (anchor.isConnected) return;
      host.before(anchor);
      dialog.prepend(host);
      const world = dialog.querySelector('.atlas-stage');
      observer = new ResizeObserver(() => {
        centre(dialog);
      });
      if (world) observer.observe(world);
      centre(dialog);
    },
    detach() {
      if (!anchor.isConnected) return;
      observer?.disconnect();
      anchor.replaceWith(host);
      globe.setInsets({ ...normal, right: 0 });
    },
  };
}
export interface Earth extends Pick<Globe, 'flyTo' | 'zoomTo' | 'setCamera'> {
  insets(top: number, bottom: number, left: number): void;
  attach(dialog: HTMLDialogElement): void;
  detach(): void;
}
