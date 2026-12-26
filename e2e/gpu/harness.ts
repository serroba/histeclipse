/** Test-only mounting page: production scene factories, explicit chapters, no application startup. */
import { createGlobe } from '../../src/globe/scene';
import { ECLIPSE_EARTH_PARTS } from '../../src/features/eclipses';
import { THEIA_CHOICES } from '../../src/deepTime/theia';
import { growthLayer } from '../../src/features/formation/growthLayer';
import { impactLayer } from '../../src/features/formation/impactLayer';
import { readImpactRun } from '../../src/features/formation/impactRun';
import { molten, writeRun } from '../../src/features/formation/impactRun.fixture';
import { createSunCore } from '../../src/features/shower/sunCore';
import { createAirShower } from '../../src/features/shower/airShower';
import { createLeafScene } from '../../src/features/shower/leafScene';
import type { StoryScene } from '../../src/story/storyScene';

const container = document.querySelector<HTMLElement>('#scene');
const navigation = document.querySelector<HTMLElement>('#chapters');
if (container === null || navigation === null) throw new Error('Missing probe mount');
const scene = container;
const buttons = navigation;
const earthTextureUrl = '/textures/earth-blue-marble-2048.webp';

function chapters<Chapter extends string>(
  story: StoryScene<Chapter>,
  names: readonly Chapter[],
): void {
  for (const name of names) {
    const button = document.createElement('button');
    button.textContent = name;
    button.addEventListener('click', () => {
      delete scene.dataset['rendered'];
      story.setChapter(name);
      story.settle();
    });
    buttons.append(button);
  }
  for (const [label, playing] of [
    ['Play', true],
    ['Pause', false],
  ] as const) {
    const button = document.createElement('button');
    button.textContent = label;
    button.addEventListener('click', () => {
      story.setPlaying(playing);
    });
    buttons.append(button);
  }
  // Back to the chapter's first moment, paused there: where its camera stands farthest out.
  const restart = document.createElement('button');
  restart.textContent = 'Restart paused';
  restart.addEventListener('click', () => {
    story.restart();
    story.setPlaying(false);
  });
  buttons.append(restart);
  story.settle();
}

function earth(distance: number): ReturnType<typeof createGlobe> {
  return createGlobe(scene, {
    camera: { target: { latitude: 20, longitude: 0 }, distance },
    focus: 'earth',
    textureUrl: earthTextureUrl,
    moonTextureUrl: '/textures/moon-lroc-4096.jpg',
    earthParts: { now: ECLIPSE_EARTH_PARTS },
  });
}

const kind = new URLSearchParams(location.search).get('scene');
if (kind === 'sun') {
  chapters(createSunCore(scene, { earthTextureUrl }), ['fusion', 'escape', 'journey']);
} else if (kind === 'air') {
  chapters(
    createAirShower(scene, {
      earthTextureUrl,
      place: { latitude: 48, longitude: 10 },
      dipole: 8,
      water: false,
    }),
    ['rays', 'shower', 'capture'],
  );
} else if (kind === 'land' || kind === 'water') {
  chapters(createLeafScene(scene, { water: kind === 'water', fromSun: true }), [
    'dioxide',
    'fall',
    'plant',
  ]);
} else if (kind === 'impact') {
  const globe = earth(6);
  // Under the impact the clock keeps the globe small, out of sight inside it.
  globe.addLayer(growthLayer).update(0.5);
  const impact = globe.addLayer((host) => {
    host.spinAxis.visible = true;
    return impactLayer(host);
  });
  const run = readImpactRun(writeRun(molten()));
  const { hit } = THEIA_CHOICES.canonical;
  for (const [label, seconds] of [
    ['molten', 1800],
    ['giving way', 2.6 * 3600],
    ['over', null],
  ] as const) {
    const button = document.createElement('button');
    button.textContent = label;
    button.addEventListener('click', () => {
      impact.update(seconds === null ? null : { seconds, hit, run });
    });
    buttons.append(button);
  }
} else {
  const globe = earth(3);
  const move = document.createElement('button');
  move.textContent = 'Move';
  let opposite = false;
  move.addEventListener('click', () => {
    opposite = !opposite;
    globe.flyTo({ latitude: opposite ? 30 : -30, longitude: opposite ? 90 : -90 });
  });
  buttons.append(move);
  globe.setEvenLight(true);
  globe.setC14Glow(Array.from({ length: 19 }, (_, index) => 0.2 + index / 24));
}
