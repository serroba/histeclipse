import type { Sky } from '../../data/sky';
import { dragLook, LOWEST_LOOK, zoomLook } from '../../sky/look';
import { createSkyScene, type SkyScene } from '../../sky/skyScene';
import { SKY_FOV_RANGE, type SkyLook } from '../../state/viewState';
import { element } from '../../ui/dom';
import type { StudyFrame } from './studyCase';

type Change = (view: 'observer' | 'compare', year: number) => void;

interface Pair {
  root: HTMLElement;
  hint: HTMLButtonElement;
  readonly reset: () => void;
  render(frames: readonly StudyFrame[], selected: number): void;
  visible(show: boolean): void;
}

function skyCard(change: Change) {
  const field = element('div', { class: 'sky lift-field', tabindex: '0', role: 'group' });
  const title = element('button', { class: 'lift-date', type: 'button' });
  const status = element('strong');
  const detail = element('span');
  const visit = element('button', { type: 'button', class: 'lift-visit' }, 'Stand here ↗');
  const root = element('section', { class: 'lift-night' }, title, field, status, detail, visit);
  let year = 0;
  const enter = () => {
    if (field.hidden === false) change('observer', year);
  };
  visit.addEventListener('click', enter);
  title.addEventListener('click', () => {
    change('compare', year);
  });
  function describe(frame: StudyFrame, selected: number) {
    year = frame.year;
    const when = frame.date + ' · ' + frame.time;
    root.dataset['year'] = String(year);
    title.textContent = frame.date;
    title.setAttribute('aria-pressed', String(year === selected));
    status.textContent = frame.phase;
    detail.textContent = frame.time + ' · ' + frame.detail;
    field.setAttribute(
      'aria-label',
      when + '. Drag or use arrow keys to look around. Enter to stand here.',
    );
    visit.setAttribute('aria-label', 'Stand in ' + frame.city + ' on ' + frame.date);
  }
  return { field, root, describe, enter };
}

interface Pan {
  azimuth: number;
  altitude: number;
  scale: number;
}
function adjusted(preview: SkyLook, pan: Pan): SkyLook {
  return {
    azimuth: (((preview.azimuth + pan.azimuth) % 360) + 360) % 360,
    altitude: Math.min(90, Math.max(LOWEST_LOOK, preview.altitude + pan.altitude)),
    fov: Math.min(SKY_FOV_RANGE.max, preview.fov * pan.scale),
  };
}

function keys(
  field: HTMLElement,
  look: () => SkyLook,
  point: (next: SkyLook) => void,
  reset: () => void,
  enter: () => void,
) {
  field.addEventListener('keydown', (e) => {
    const current = look();
    const x = Number(e.key === 'ArrowLeft') - Number(e.key === 'ArrowRight');
    const y = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown');
    if (x || y) point(dragLook(current, x, y, 8));
    else if (e.key === '+' || e.key === '-')
      point(zoomLook(current, e.key === '+' ? 1 / 1.5 : 1.5));
    else if (e.key === 'Home') reset();
    else if (e.key === 'Enter') enter();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
}

/** Allocate the two WebGL contexts only when the comparison rises. Share a
 * gesture relative to each camera's own aim, even as both skies advance. */
export function liftSkies(sky: Sky, base: string, change: Change): Pair {
  const cards = [skyCard(change), skyCard(change)];
  const root = element('div', { class: 'lift-pair' }, ...cards.map((card) => card.root));
  const hint = element('button', { class: 'lift-recentre', type: 'button' }, 'Centre both skies');
  const scenes: SkyScene[] = [];
  root.hidden = true;
  let frames: readonly StudyFrame[] = [];
  let pan = { azimuth: 0, altitude: 0, scale: 1 };
  hint.hidden = true;
  function draw(panning = false) {
    scenes.forEach((scene, i) => {
      const frame = frames[i];
      if (!frame) return;
      const { preview, moment, marks, guide } = frame;
      if (!panning) scene.setMoment(moment);
      scene.setLook(adjusted(preview, pan));
      if (!panning) scene.setMarks(marks, guide);
    });
  }
  function reset() {
    hint.hidden = true;
    pan = { azimuth: 0, altitude: 0, scale: 1 };
    draw();
  }
  hint.addEventListener('click', reset);
  function open() {
    cards.forEach(({ field, enter }, i) => {
      const look: SkyLook = { azimuth: 0, altitude: 0, fov: 20 };
      const scene = createSkyScene(field, {
        sky,
        look,
        figures: 'none',
        moonTextureUrl: base + 'textures/moon-lroc-1k.jpg',
        pickFigure: () => undefined,
      });
      const point = (next: SkyLook) => {
        const preview = frames[i]?.preview;
        if (!preview) return;
        pan = {
          azimuth: next.azimuth - preview.azimuth,
          altitude: next.altitude - preview.altitude,
          scale: next.fov / preview.fov,
        };
        hint.hidden = false;
        draw(true);
      };
      scene.onLookChange(point);
      scene.onTap(enter);
      keys(field, () => adjusted(frames[i]?.preview ?? look, pan), point, reset, enter);
      scenes.push(scene);
    });
  }
  return {
    root,
    hint,
    reset,
    render(next, selected) {
      const newSite = frames[0]?.city !== next[0]?.city;
      frames = next;
      cards.forEach((card, i) => {
        const frame = frames[i];
        if (frame) card.describe(frame, selected);
      });
      root.classList.toggle('lift-wide', (next[0]?.preview.fov ?? 0) > 2);
      if (newSite) reset();
      else if (root.hidden === false) draw();
    },
    visible(show) {
      if (root.hidden === !show) return;
      root.hidden = !show;
      if (show && !scenes.length) open();
      for (const scene of scenes) scene.setVisible(show);
      if (show) draw();
    },
  };
}
