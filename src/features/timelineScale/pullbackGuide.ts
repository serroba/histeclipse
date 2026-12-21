import { limb } from '../../globe/galaxyProjection';
import { element } from '../../ui/dom';
import { REVEAL, type JourneyMoment } from './journeyTime';
import { BOX_MLY, DIAMETER, smooth } from './pullback';
import './pullbackGuide.css';

/** Reveal the actual sky from outside the receding patch. The soft crop
 * stays inside the finite simulation so its edges never become a boundary. */
export function showSlice(field: HTMLElement, m: JourneyMoment): boolean {
  const width = m.boxWidth;
  field.hidden = !!m.pullback && width <= 0.22;
  if (field.hidden) return false;
  if (!m.pullback) {
    field.style.removeProperty('--align');
    field.style.removeProperty('mask-image');
    field.style.removeProperty('opacity');
  } else {
    field.style.setProperty('--align', String(1 - smooth(0.4, 1.25, width)));
    const radius = String(width * 49) + 'vmax';
    field.style.maskImage = 'radial-gradient(circle ' + radius + ', black 56%, transparent)';
    field.style.opacity = String(smooth(0.22, 0.65, width));
  }
  return true;
}

function length(mly: number) {
  return mly >= 1000 ? String(mly / 1000) + ' billion' : String(mly) + ' million';
}

/** Match the live map's 15 and 30 billion light-year rings, including
 * perspective and the space reserved for the map controls. */
export function distanceRings(): {
  root: HTMLElement;
  show(view: JourneyMoment['pullback']): void;
} {
  const root = element('div', { class: 'cosmic-rings', 'aria-hidden': 'true' });
  const rings = [100, 250, 500, 1000, 2500, 5000, 10000].map((radius) => {
    const label = element('span', {}, length(radius) + ' light-years');
    const circle = element('div', { class: 'cosmic-ring' }, label);
    root.append(circle);
    return { radius, circle, label };
  });
  function show(view: JourneyMoment['pullback']) {
    root.hidden = !view || view.boxWidth >= 1;
    if (!view || root.hidden) return;
    const { range, scale, short, boxWidth } = view;
    for (const { radius, circle, label } of rings) {
      const size = limb(radius, range, scale);
      const opacity = smooth(0.08, 0.17, size / short) * (1 - smooth(0.42, 0.76, size / short));
      circle.hidden = opacity === 0;
      if (circle.hidden) continue;
      // Fade the lettering before its ring passes behind the controls.
      const limit = window.innerWidth <= 740 ? 0.62 : 0.37;
      label.style.opacity = String(1 - smooth(limit - 0.08, limit, size / short));
      circle.style.width = String(size * 2) + 'px';
      circle.style.opacity = String(opacity * (1 - smooth(0.45, 1, boxWidth)));
    }
  }
  return { root, show };
}

export function showDistance(m: JourneyMoment, distance: HTMLElement, label: Text): void {
  if (m.boxWidth >= 0.5) {
    distance.textContent = length(Math.round(BOX_MLY)) + ' light-years';
    label.textContent = ' across the simulation';
  } else if (m.t < REVEAL + 6.6) {
    distance.textContent = 'Rings';
    label.textContent = ' show distance from Earth today';
  } else {
    distance.textContent = DIAMETER;
    label.textContent = ' across today';
  }
}
