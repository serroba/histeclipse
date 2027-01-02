import { type Camera, Matrix3, Matrix4, type Mesh, type Points, type Scene, Vector3 } from 'three';
import type { ShaderMaterial, Texture } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Giant, GIANTS, hottestKelvin, shown } from './giants';
import { type GiantNow, grain, giantPass } from './giantPass';

const [ton, phoenix, holmberg] = GIANTS as readonly [Giant, Giant, Giant];

afterEach(() => {
  vi.unstubAllGlobals();
});

function setup(giant: Giant) {
  const drawOver = vi.fn<(scene: Scene, camera: Camera) => void>();
  const pass = giantPass({ drawOver }, giant);
  const now = (wide: number, over: Partial<GiantNow> = {}): GiantNow => ({
    sight: {
      rays: new Matrix3(),
      eye: new Vector3(0, 0, 1),
      away: wide / 0.728,
      pixel: 0.001,
      onScreen: new Matrix4(),
    },
    billion: giant.billions[0],
    wide,
    side: 720,
    years: 0,
    turned: 0,
    blown: 0,
    ...over,
  });
  const drawn = () => {
    const [hole, round] = (drawOver.mock.lastCall?.[0].children ?? []) as [
      Mesh<never, ShaderMaterial>,
      Points<never, ShaderMaterial>,
    ];
    return { hole: hole.material.uniforms, round, swarm: round.material.uniforms };
  };
  return { pass, now, drawOver, drawn };
}

describe('a giant drawn over the frame', () => {
  it('leaves a far view alone, and takes over from what telescopes saw on the way in', () => {
    const { pass, now, drawOver } = setup(ton);
    expect(pass.draw(now(8e6))).toBe(0);
    expect(drawOver).not.toHaveBeenCalled();
    expect(pass.draw(now(3e6))).toBeCloseTo(shown(3e6, ton.takesOver));
    expect(pass.draw(now(1e5))).toBe(1);
    expect(drawOver).toHaveBeenCalledTimes(2);
  });

  it('hides its point of light and brings in its clouds, then leaves them behind', () => {
    const { pass, now, drawn } = setup(ton);
    const at = (wide: number) => {
      pass.draw(now(wide));
      const { hole, round } = drawn();
      return { glare: (hole['glare']?.value as Vector3).x, clouds: round.visible };
    };
    expect(at(1e4).clouds).toBe(false);
    expect(at(1e4).glare).toBeGreaterThan(0.5);
    expect(at(24).clouds).toBe(true);
    expect(at(0.5)).toEqual({ glare: 0, clouds: false });
  });

  it('heats the disc by the mass drawn, and gives a starved one no disc', () => {
    const { pass, now, drawn } = setup(ton);
    pass.draw(now(0.5));
    const heavy = drawn().hole['hottest']?.value as number;
    pass.draw(now(0.5, { billion: 41 }));
    const light = drawn().hole['hottest']?.value as number;
    expect(light / heavy).toBeCloseTo(hottestKelvin(41, 250) / hottestKelvin(66, 250));
    const starved = setup(holmberg);
    starved.pass.draw(starved.now(0.2));
    expect(starved.drawn().hole).toMatchObject({
      hottest: { value: 0 },
      shine: { value: 0 },
      haze: { value: 0.5 },
    });
  });

  it('lights Holmberg 15A’s galaxy out where telescopes see it, and has dust round Phoenix A', () => {
    const galaxy = setup(holmberg);
    const glow = (wide: number) => {
      galaxy.pass.draw(galaxy.now(wide));
      return (galaxy.drawn().hole['galaxy']?.value as Vector3).x;
    };
    expect(glow(1e5)).toBeGreaterThan(0.1);
    expect(glow(500)).toBe(0);
    const dust = setup(phoenix);
    const dusty = (wide: number) => {
      dust.pass.draw(dust.now(wide));
      return dust.drawn().hole['dusty']?.value as number;
    };
    expect([dusty(1000), dusty(1)]).toEqual([0, 1]);
    expect(dust.drawn().swarm['smoke']?.value).toBe(1);
  });

  it('moves the clouds on by the years gone by, as large as the screen needs them', () => {
    vi.stubGlobal('devicePixelRatio', 3);
    const { pass, now, drawn } = setup(ton);
    pass.draw(now(24));
    const places = () => [
      ...(drawn().round.geometry as Mesh['geometry']).getAttribute('position').array,
    ];
    const before = places();
    pass.draw(now(24));
    expect(places()).toEqual(before);
    pass.draw(now(24, { years: 20 }));
    expect(places()).not.toEqual(before);
    // Two pixels to one at most, however sharp the screen.
    expect(drawn().swarm['side']?.value).toBe(1440);
    expect(drawn().swarm['unit']?.value).toBe(60);
  });

  it('lets go of all it made', () => {
    const { pass, now, drawn } = setup(ton);
    pass.draw(now(24));
    const { hole, round } = drawn();
    const gone = vi.fn();
    for (const name of ['turns', 'paths', 'ramp', 'grain'])
      (hole[name]?.value as Texture).addEventListener('dispose', gone);
    round.material.addEventListener('dispose', gone);
    pass.dispose();
    expect(gone).toHaveBeenCalledTimes(5);
  });
});

it('makes cloudiness that meets itself at its edges', () => {
  const size = 64;
  const made = grain(size);
  expect(made).toEqual(grain(size));
  const at = (x: number, y: number) => made[y * size + x] ?? 0;
  const steps = (pairs: readonly (readonly [number, number])[]) =>
    Math.max(...pairs.map(([a, b]) => Math.abs(a - b)));
  const rows = Array.from({ length: size }, (_, k) => k);
  const inside = steps(
    rows.flatMap((y) => rows.slice(1).map((x) => [at(x, y), at(x - 1, y)] as const)),
  );
  expect(steps(rows.map((y) => [at(0, y), at(size - 1, y)] as const))).toBeLessThanOrEqual(inside);
  expect(Math.max(...made) - Math.min(...made)).toBeGreaterThan(90);
});
