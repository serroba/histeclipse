// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { CHICXULUB, TYRANNOSAURUS, arrivalSearch } from '../../explore/destinations';
import { parseViewState } from '../../state/url';
import { dinosaurJourney } from './dinosaurJourney';

function mount(initial: string) {
  let query = arrivalSearch(initial);
  const pick = vi.fn();
  const opener = {
    query(change: (current: string) => string) {
      query = change(query);
      render();
    },
  };
  const journey = dinosaurJourney(opener, pick, ['feathers']);
  function render() {
    journey.render(parseViewState(query, new Date()).state);
  }
  document.body.replaceChildren(journey.root);
  render();
  const button = (label: string) => {
    const found = [...journey.root.querySelectorAll('button')].find(
      (b) => b.hidden === false && b.textContent.includes(label),
    );
    if (!found) throw new Error('Missing ' + label);
    return found;
  };
  return { journey, button, pick, params: () => new URLSearchParams(query) };
}

afterEach(() => {
  history.replaceState(null, '');
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it('opens a fossil from Earth, preserving other layers and the selected camera on temperature changes', () => {
  const { journey, button, params } = mount(
    '?layers=empires,feathers,extinctions&projection=map&life=mammals:1:2',
  );
  expect(journey.root.hidden).toBe(true);
  expect(journey.open(TYRANNOSAURUS)).toBe(true);
  expect(params().get('layers')).toBe('empires,fossils');
  expect(params().has('life')).toBe(false);
  expect(params().has('projection')).toBe(false);
  const cam = params().get('cam');
  const map = button('Temperature');
  map.click();
  expect(map.getAttribute('aria-pressed')).toBe('true');
  expect(params().get('cam')).toBe(cam);
  expect(journey.root.textContent).toContain('Modelled');
  map.click();
  expect(map.getAttribute('aria-pressed')).toBe('false');
  expect(params().get('finds')).toBe('dinosaurs:38613');
});

it('leaves the habitat at the fossil, then separates play, evidence and the return step', () => {
  const { button, params, pick } = mount('?explore=tyrannosaurus');
  button('Temperature').click();
  button('Chicxulub impact').click();
  expect(params().get('ma')).toBe('66');
  expect(params().get('layers')).toBe('extinctions');
  expect(params().has('finds')).toBe(false);
  expect(pick).not.toHaveBeenCalled();
  button('Play impact').click();
  button('Evidence').click();
  expect(pick.mock.calls).toEqual([['extinction:watch:chicxulub'], ['extinction:chicxulub']]);
  const back = vi.spyOn(history, 'back').mockImplementation(() => undefined);
  button('Back to fossil · T. rex · 70 Ma').click();
  expect(back).toHaveBeenCalledOnce();
});

it('leads from the general dinosaur map into either stop and labels the return by age', () => {
  const { button, journey, params } = mount('?explore=age-of-dinosaurs');
  expect(journey.root.textContent).toContain('Choose a number');
  expect(journey.root.hasAttribute('data-active')).toBe(true);
  button('Chicxulub impact').click();
  expect(params().get('ma')).toBe('66');
  expect(button('Back to dinosaur map · 68 Ma')).toBeDefined();
  const map = mount('?explore=age-of-dinosaurs');
  map.button('Find T. rex').click();
  expect(map.params().get('finds')).toBe('dinosaurs:38613');
  expect(document.activeElement).toBe(map.button('Temperature'));
  expect(mount('?explore=age-of-dinosaurs&ma=100&layers=fossils').journey.root.hidden).toBe(true);
});

it('offers a fresh start from a direct link and a dated way back after scrubbing away', () => {
  const { button, params, journey } = mount('?explore=chicxulub&ma=251.9&layers=extinctions');
  expect(journey.root.hasAttribute('data-active')).toBe(false);
  button('Chicxulub · 66 Ma').click();
  expect(params().get('explore')).toBe(CHICXULUB.id);
  expect(params().get('ma')).toBe('66');
  button('Start with T. rex').click();
  expect(params().get('explore')).toBe(TYRANNOSAURUS.id);
  const moved = mount('?explore=tyrannosaurus&ma=10');
  moved.button('Find T. rex').click();
  expect(moved.params().get('ma')).toBe('70');
});

it('keeps a different dinosaur selected when visiting its climate', () => {
  const { button, journey, params } = mount(
    '?explore=tyrannosaurus&ma=69.1&layers=fossils&finds=dinosaurs:54533~1',
  );
  expect(journey.root.textContent).toContain('Lift the fossil');
  button('Temperature').click();
  expect(params().get('ma')).toBe('69.1');
  expect(params().get('finds')).toBe('dinosaurs:54533~1');
  button('Chicxulub impact').click();
  expect(button('Back to fossil · 69.1 Ma').textContent).not.toContain('T. rex');
});

it('keeps evidence in the journey and clears it on leaving the impact', () => {
  const { journey, button } = mount('?explore=chicxulub');
  const trigger = button('Evidence');
  const card = {
    title: 'End-Cretaceous extinction',
    facts: [['Here', 'Chicxulub']] as const,
    links: [{ label: 'Study', href: 'https://example.org/paper' }],
    note: 'Sources for this event.',
    vignette: { asset: 'chicxulub', alt: 'Impact', caption: 'Impact site' },
  };
  journey.evidence(card);
  const section = journey.root.querySelector('section');
  expect(section?.textContent).toContain('Chicxulub');
  expect(section?.querySelector('a')?.textContent).toBe('Study');
  expect(section?.querySelector('figure')).not.toBeNull();
  expect(document.activeElement).toBe(section);
  button('Sources').click();
  expect(document.activeElement).toBe(section?.querySelector('a'));
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  section?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  expect(document.activeElement).toBe(trigger);
  expect(trigger.getAttribute('aria-expanded')).toBe('false');
  journey.evidence(card);
  trigger.click();
  expect(section?.hidden).toBe(true);
  journey.evidence({ title: 'Record', facts: [], links: [] });
  expect(section?.querySelector('figure')).toBeNull();
  button('Start with T. rex').click();
  expect(section?.hidden).toBe(true);
  journey.evidence(card);
  expect(section?.textContent).toBe('');
});
