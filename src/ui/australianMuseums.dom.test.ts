// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { openAustralianMuseums } from './australianMuseums';

const context = {
  base: 'public/',
  fetchJson: (url: string) => Promise.resolve(new Response(readFileSync(url, 'utf8'))),
};
const one = (selector: string): HTMLElement => {
  const result = document.querySelector<HTMLElement>(selector);
  if (!result) throw new Error(selector);
  return result;
};
function change(selector: string, value: string, event = 'change'): void {
  const target = one(selector);
  if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement)
    target.value = value;
  target.dispatchEvent(new Event(event));
}
afterEach(() => {
  document.body.replaceChildren();
});

it('requests only the gallery by default and keeps source, record and photo rights together', async () => {
  const fetchJson = vi.fn(context.fetchJson);
  const tell = vi.fn();
  openAustralianMuseums(
    { ...context, fetchJson },
    '',
    Promise.resolve(new Map([['Smilodon', tell]])),
  );
  await vi.waitFor(() => {
    expect(one('[role=status]').textContent).toContain('1–12');
  });
  expect(fetchJson).toHaveBeenCalledTimes(1);
  expect(fetchJson).toHaveBeenCalledWith('public/data/australian-fossils/illustrated.json');
  expect(one('.au-grid').textContent).toContain('McCurry');
  expect(one('.au-grid').textContent).toContain('Queensland State Archives');
  one('nav button:last-child').click();
  expect(one('[role=status]').textContent).toContain('13–24');
  one('nav button:first-of-type').click();
  change('input', 'P 250624', 'input');
  expect(one('article').textContent).toContain('Martin Kundrat');
  expect(one('article small').textContent).toContain('CC0');
  expect(one('figcaption').textContent).toContain('CC BY 4.0');
  expect(one('figure .source-direct').getAttribute('href')).toMatch(/specimens\/2086969$/);
  change('input', 'Smilodon', 'input');
  one('article button').click();
  expect(tell).toHaveBeenCalledOnce();
});

it('searches by holder and catalogue number, with links for cities without indexed records', async () => {
  openAustralianMuseums(context);
  one('button[title="Western Australian Museum"]').click();
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('Western Australian Museum');
  });
  change('input', '66.3.65', 'input');
  expect(one('article').textContent).toContain('Potorous');
  expect(one('article a').getAttribute('href')).toMatch(/dr2289$/);
  change('select', 'Winton');
  await vi.waitFor(() => {
    expect(one('[role=status]').textContent).toBe('No matching records');
  });
  expect(one('aside a').textContent).toContain('Australian Age of Dinosaurs');
  one('.famous-close').click();
});

it('keeps other sources usable and retries when the museum file is offline', async () => {
  const fetchJson = vi.fn(context.fetchJson).mockRejectedValueOnce(new Error('offline'));
  openAustralianMuseums({ base: 'public/', fetchJson });
  await vi.waitFor(() => {
    expect(one('section > button').hidden).toBe(false);
  });
  expect(one('article').textContent).toContain('McCurry');
  one('section > button').click();
  change('input', 'P250624', 'input');
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('Martin Kundrat');
  });
  expect(one('section > button').hidden).toBe(true);
});

it('separates Sydney dinosaur exhibits from unidentified ornithopod specimens', async () => {
  openAustralianMuseums(context);
  one('button[title="Australian Museum"]').click();
  change('input', 'dinosaur', 'input');
  await vi.waitFor(() => {
    expect(document.querySelectorAll('article')).toHaveLength(4);
  });
  expect(one('article').textContent).toContain('Mounted skull');
  expect(one('article small').textContent).toContain('Matt Martyniuk');
  expect(one('.source-direct').getAttribute('href')).toMatch(
    /File:Muttaburrasaurus_skull_aus.jpg$/,
  );
  change('select:last-child', 'all');
  change('input', 'AM F.127930', 'input');
  await vi.waitFor(() => {
    expect(one('article').textContent).toContain('Opalised');
  });
  expect(one('article a').getAttribute('href')).toBe(
    'https://doi.org/10.1080/03115518.2025.2537025',
  );
  expect(document.querySelector('article img')).toBeNull();
  change('input', 'AM F106298', 'input');
  expect(one('article').textContent).toContain('Partial lower leg');
});
