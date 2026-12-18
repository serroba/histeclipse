// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { testSky } from '../../tablets/testSky';
import { createTabletPanel } from './tabletPanel';

afterEach(() => {
  document.body.replaceChildren();
});

function mount(sky = () => Promise.resolve(testSky)) {
  const guide = vi.fn(),
    go = vi.fn();
  const panel = createTabletPanel({ guide, go, sky });
  const { dialog, button } = panel;
  document.body.append(button, dialog);
  function control(selector: string) {
    const match = dialog.querySelector<HTMLInputElement | HTMLSelectElement | HTMLButtonElement>(
      selector,
    );
    if (!match) throw new Error(selector);
    return match;
  }
  function change(selector: string, value: string) {
    const input = control(selector);
    input.value = value;
    input.dispatchEvent(new Event('change'));
  }
  return { ...panel, control, change, guide, go };
}

it(
  'switches studies, guards invalid years, and visits a computed sky',
  { timeout: 60000 },
  async () => {
    const panel = mount();
    const { dialog, control, change } = panel;
    panel.openStudy(true);
    await vi.waitFor(() => {
      expect(dialog.querySelector('[data-record="I-9-moon"]')).toBeTruthy();
    });
    expect(dialog.textContent).toContain('alternative calendar');
    change('[aria-label="Evidence"]', 'leap');
    await vi.waitFor(() => {
      expect(dialog.textContent).toContain('No records');
    });
    control('.famous-close').click();
    panel.openStudy(false);
    await vi.waitFor(() => {
      expect(dialog.textContent).toContain('20 of 21');
    });
    expect(control('[data-record="I-9-moon"]').disabled).toBe(false);
    control('[data-record="I-9-moon"]').click();
    expect(panel.go).toHaveBeenCalledOnce();
    expect(dialog.open).toBe(false);
    panel.button.click();
    change('.tablet-year', '100');
    expect(dialog.textContent).toContain('Enter a year');
    control('.tablet-preset').click();
    expect(panel.guide).toHaveBeenCalledOnce();
  },
);

it('ignores obsolete requests and reports a current failure', async () => {
  const sky = vi
    .fn<() => Promise<typeof testSky>>()
    .mockResolvedValueOnce(testSky)
    .mockRejectedValueOnce(new Error('stale'))
    .mockRejectedValueOnce(new Error('offline'))
    .mockRejectedValueOnce('unavailable');
  const panel = mount(sky);
  const { dialog, change, control } = panel;
  panel.open();
  control('.tablet-presets button:last-child').click();
  change('.tablet-year', '568');
  await vi.waitFor(() => {
    expect(dialog.textContent).toContain('offline');
  });
  change('.tablet-year', '588');
  await vi.waitFor(() => {
    expect(dialog.textContent).toContain('unavailable');
  });
  dialog.click();
  expect(dialog.open).toBe(false);
});
