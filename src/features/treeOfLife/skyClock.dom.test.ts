// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { createSkyClock } from './skyClock';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function clock() {
  let frame: FrameRequestCallback = vi.fn();
  const cancel = vi.fn();
  vi.stubGlobal('requestAnimationFrame', (next: FrameRequestCallback) => {
    frame = next;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', cancel);
  const seek = vi.fn<(ma: number) => void>();
  const { root, show, stop } = createSkyClock(seek);
  const slider = root.querySelector('input');
  const play = root.querySelector('button');
  if (!slider || !play) throw new Error('No sky clock');
  return {
    root,
    show,
    stop,
    seek,
    play,
    slider,
    cancel,
    tick: (time: number) => {
      frame(time);
    },
  };
}

it('keeps the period, its era and the cursor together across boundaries and group changes', () => {
  const { root, slider, seek, play, show } = clock();
  show(245, 45, 69.1);
  expect(slider.value).toBe('-69.1');
  expect(slider.getAttribute('aria-valuetext')).toContain('Cretaceous period · Mesozoic era');
  expect(root.querySelector('.sky-when strong')?.textContent).toBe('69.1 Ma');
  root.querySelector<HTMLButtonElement>('[aria-label^="Triassic,"]')?.click();
  expect(seek).toHaveBeenLastCalledWith(245);
  root.querySelector<HTMLButtonElement>('[aria-label^="Jurassic,"]')?.click();
  expect(seek).toHaveBeenLastCalledWith(201.4);
  expect(slider.getAttribute('aria-valuetext')).toContain('Jurassic');
  show(240, 0, 0);
  expect(slider.min).toBe('-240');
  expect(slider.max).toBe('0');
  expect(root.querySelector('.sky-when')?.textContent).toContain('Today');
  show(30, 30, 30);
  expect(play.disabled).toBe(true);
  expect(slider.disabled).toBe(true);
});

it('tracks shorter bands within a period without measuring the hidden chapter on scrubs', () => {
  const { root, show } = clock();
  show(140, 70, 130);
  const current = () => root.querySelector('[aria-current="true"]')?.getAttribute('aria-label');
  expect(current()).toContain('Lower Cretaceous');
  const chapter = root.querySelector('.period-chapter');
  if (!chapter) throw new Error('Missing chapter');
  const measure = vi.spyOn(chapter, 'getBoundingClientRect');
  show(140, 70, 120);
  show(140, 70, 80);
  expect(current()).toContain('Upper Cretaceous');
  expect(measure).not.toHaveBeenCalled();
});

it('plays continuously through rounded clock echoes, then a manual scrub stops playback', () => {
  const { slider, seek, play, show, tick, cancel } = clock();
  seek.mockImplementation((ma) => {
    show(10, 5, ma);
  });
  show(10, 5, 11);
  play.click();
  tick(0);
  tick(17);
  tick(34);
  tick(51);
  expect(seek).toHaveBeenLastCalledWith(10.987);
  expect(slider.min).toBe('-11');
  expect(play.getAttribute('aria-label')).toBe('Pause');
  slider.value = '-7.8164';
  slider.dispatchEvent(new Event('input'));
  expect(seek).toHaveBeenLastCalledWith(7.816);
  expect(play.getAttribute('aria-label')).toBe('Play');
  expect(cancel).toHaveBeenCalled();
});

it('stops on the exact youngest age, restarts and can be paused or cancelled', () => {
  const { play, show, tick, cancel, seek, stop } = clock();
  show(250, 45, 45.08);
  play.click();
  tick(0);
  tick(100);
  expect(seek).toHaveBeenLastCalledWith(45);
  expect(play.getAttribute('aria-label')).toBe('Play');
  play.click();
  expect(seek).toHaveBeenLastCalledWith(250);
  play.click();
  expect(cancel).toHaveBeenCalledOnce();
  play.click();
  stop();
  stop();
  expect(cancel).toHaveBeenCalledTimes(2);
  show(250, 45, 20);
  expect(play.getAttribute('aria-label')).toBe('Play');
});
