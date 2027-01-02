// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { moonPhysics } from './moonPhysics';

it('steps and resets each experiment without moving focus or relying on motion', () => {
  const lab = moonPhysics();
  document.body.append(lab);
  const select = lab.querySelector('select');
  const reset = lab.querySelector('button');
  const output = lab.querySelector('output');
  if (!select || !reset || !output) throw new Error('Missing controls');
  expect(select.options).toHaveLength(5);
  expect(output.textContent).toContain('0 of 8');
  select.focus();
  for (let index = 0; index < 5; index++) {
    select.selectedIndex = index;
    select.dispatchEvent(new Event('change'));
    expect(document.activeElement).toBe(select);
    const first = lab.querySelector('input');
    const step = lab.querySelector<HTMLButtonElement>('.moon-controls button');
    if (!first || !step) throw new Error('Missing slider or step');
    expect(lab.querySelectorAll('details a')).toHaveLength(2);
    const initial = output.textContent;
    const initialValue = first.value;
    step.click();
    expect(first.value).not.toBe(initialValue);
    first.value = first.max;
    first.dispatchEvent(new Event('input'));
    expect(output.textContent).not.toEqual(initial);
    expect(step.disabled).toBe(true);
    expect(lab.innerHTML).not.toContain('NaN');
    reset.click();
    expect(output.textContent).toBe(initial);
    expect(lab.querySelector('input')?.value).toBe(initialValue);
  }
  lab.remove();
});

it('reports how both shadows change direction when the observer moves past either rod', () => {
  const lab = moonPhysics();
  const select = lab.querySelector('select');
  if (!select) throw new Error('Missing experiment picker');
  select.selectedIndex = 1;
  select.dispatchEvent(new Event('change'));
  const camera = lab.querySelector<HTMLInputElement>('[aria-label="Camera offset"]');
  if (!camera) throw new Error('Missing camera slider');
  for (const [value, description] of [
    ['1.5', 'right'],
    ['1', 'lines up'],
    ['-1.5', 'left'],
  ] as const) {
    camera.value = value;
    camera.dispatchEvent(new Event('input'));
    expect(lab.querySelector('output')?.textContent).toContain(description);
  }
});
