// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { aboutMethod } from '../sources/datingMethods';
import { withMethodModel } from './methodModels';

it('follows the calcite curve from formation to near equilibrium and stops when closed (#1493)', () => {
  const host = document.createElement('div');
  const stop = withMethodModel('u-th', aboutMethod('u-th')).model?.mount(host);
  const slider = host.querySelector('input');
  const point = host.querySelector('circle');
  const play = host.querySelector('button');
  if (!slider || !point || !play) throw new Error('Missing clock');
  expect(slider.getAttribute('aria-valuetext')).toContain('at 0%');
  expect(point.getAttribute('cy')).toBe('121');
  slider.value = '76';
  slider.dispatchEvent(new Event('input'));
  expect(host.textContent).toContain('76,000 years · Thorium-230 at 50%');
  expect(Number(point.getAttribute('cy'))).toBeCloseTo(75, 0);
  slider.value = '500';
  slider.dispatchEvent(new Event('input'));
  expect(host.textContent).toContain('99% of equilibrium');
  const cancel = vi.spyOn(window, 'cancelAnimationFrame');
  play.click();
  expect(play.textContent).toBe('Pause');
  stop?.();
  expect(cancel).toHaveBeenCalled();
  cancel.mockRestore();
  expect(host.children).toHaveLength(0);
});
