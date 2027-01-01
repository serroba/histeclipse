// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { type DisputedMass, OMEGA_CENTAURI_MASSES } from '../omegaCentauri';
import { clusterStory } from './clusterStory';
import { CLUSTER_WAY_IN, type ClusterStretch } from './clusterWayIn';

const [cluster, crowd, fast] = CLUSTER_WAY_IN;
if (!cluster || !crowd || !fast) throw new Error('Missing a stretch');

function open() {
  const to = vi.fn<(stretch: ClusterStretch) => void>();
  const pick = vi.fn<(mass: DisputedMass | null) => void>();
  const smallHole = vi.fn();
  const story = clusterStory({ to, pick, smallHole });
  const button = (text: string) => {
    const found = [...story.root.querySelectorAll('button')].find((each) =>
      each.textContent.includes(text),
    );
    if (!found) throw new Error(`No button ${text}`);
    return found;
  };
  return { ...story, to, pick, smallHole, button };
}

it('tells of each stretch, how wide the view is and how fast time passes in it', () => {
  const { root, tell } = open();
  expect(root.hidden).toBe(true);
  for (const stretch of CLUSTER_WAY_IN) {
    tell(stretch, stretch.stop, true);
    expect(root.hidden).toBe(false);
    expect(root.querySelector('h3')?.textContent).toBe(stretch.title);
    expect(root.querySelector('.heart-pace')?.textContent).toContain('1 second here is about');
  }
  tell(fast, 0.66, false);
  expect(root.querySelector('.heart-pace')?.textContent).toBe('');
  tell(undefined, 2000, true);
  expect(root.hidden).toBe(true);
});

it('goes on to the next stop, and back out to the whole cluster', () => {
  const { root, tell, to, button } = open();
  tell(cluster, 62, true);
  expect(root.textContent).not.toContain('← Whole cluster');
  button('In the crowd').click();
  expect(to).toHaveBeenLastCalledWith(crowd);
  tell(crowd, 5, true);
  button('Fast stars').click();
  expect(to).toHaveBeenLastCalledWith(fast);
  tell(fast, 0.66, true);
  button('← Whole cluster').click();
  expect(to).toHaveBeenLastCalledWith(cluster);
});

it('has every mass the papers give, each with its paper, picked one at a time', () => {
  const { root, tell, pick, button } = open();
  tell(fast, 0.66, true);
  expect(root.querySelectorAll('.cluster-masses .heart-masses button')).toHaveLength(9);
  for (const mass of OMEGA_CENTAURI_MASSES) {
    const each = [...root.querySelectorAll<HTMLButtonElement>('.heart-masses button')].find(
      ({ title }) => title === mass.label,
    );
    each?.click();
    expect(pick).toHaveBeenLastCalledWith(mass);
    const told = root.querySelector('.heart-mass-told');
    expect(told?.textContent).toContain(mass.label);
    expect(told?.querySelector('a')?.href, mass.label).toMatch(/^https:/);
  }
  expect(root.querySelectorAll('[aria-pressed="true"]')).toHaveLength(1);
  const last = OMEGA_CENTAURI_MASSES.at(-1);
  button(last?.button ?? '').click();
  expect(pick).toHaveBeenLastCalledWith(null);
});

it('leads to the other black hole in the cluster only where its ring is seen', () => {
  const { root, tell, smallHole, button } = open();
  tell(cluster, 62, true);
  expect(root.textContent).not.toContain('BH-2');
  tell(crowd, 5, true);
  button('See it close up').click();
  expect(smallHole).toHaveBeenCalledOnce();
});

it('says the stars are on their way, and offers to ask again when they could not be had', () => {
  const { root, tell, loading, button } = open();
  tell(cluster, 62, true);
  const status = () => root.querySelector('[role="status"]')?.textContent;
  expect(status()).toBe('');
  loading({});
  expect(status()).toContain('on their way');
  const retry = vi.fn();
  loading({ retry });
  expect(status()).toContain('could not load');
  button('Try again').click();
  expect(retry).toHaveBeenCalledOnce();
  loading(null);
  expect(status()).toBe('');
});
