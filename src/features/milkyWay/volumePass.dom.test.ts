// @vitest-environment happy-dom
import {
  type DataTexture,
  type Mesh,
  PerspectiveCamera,
  type ShaderMaterial,
  Vector3,
} from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { Triple } from '../../closeUp/gaussians';
import { MLY_PER_KPC, toFrame, unit } from '../../closeUp/pictureSpace';
import type { BodyVolume, FaceMap } from '../../closeUp/volume';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import { bodyReachMly, rays, strengthOf, volumePass } from './volumePass';
import { prepareBody } from './volumeMaps';
import { fragmentShader, STEPS } from './volumeShader';

const frame = (centre: Triple): BodyVolume['frame'] => ({
  centre,
  axes: [
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 0],
  ],
});

const map = (channels: number): FaceMap => ({
  size: 2,
  extent: 5,
  channels,
  values: new Float32Array(4 * channels).fill(0.5),
});

function body(id: string, centre: Triple, parts: Partial<BodyVolume> = {}): BodyVolume {
  return {
    id,
    frame: frame(centre),
    old: null,
    young: null,
    dust: null,
    reddening: [0.75, 1, 1.3],
    layers: {
      old: { kind: 'exponential', height: 0.4 },
      young: { kind: 'exponential', height: 0.2 },
      dust: { kind: 'slab', thickness: 0.02 },
    },
    round: [{ light: [1, 1, 1], sigma: 1, q: 0.5 }],
    box: [3, 4, 12],
    focus: 0.4,
    ...parts,
  };
}

/** A camera at `eye` looking at `at`, Mly, as the globe's projection gives it. */
function view(eye: Vector3, at: Vector3): Projection {
  const camera = new PerspectiveCamera(40, 1.5, 1e-6, 10);
  camera.position.copy(eye);
  camera.up.set(0, 0, 1);
  camera.lookAt(at);
  camera.updateMatrixWorld();
  const matrix = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
  return {
    width: 900,
    height: 600,
    matrix,
    eye,
    stretch: 1,
    closer: 1,
    horizonMly: 46_186,
    project: () => ({ x: 450, y: 300, scale: 1 }),
  };
}

describe('rays from the camera', () => {
  it('start at the camera and pass through what each pixel shows, in the body’s frame', () => {
    const shape = frame([30, 0, 0]);
    const seen = view(new Vector3(29.9, 0.02, 0.01), new Vector3(30, 0, 0));
    const { eye, turn } = rays(seen, shape);
    toFrame(shape, [29.9, 0.02, 0.01]).forEach((value, axis) => {
      expect(eye[axis]).toBeCloseTo(value, 6);
    });
    const point = new Vector3(30.01, -0.004, 0.003);
    const screen = point.clone().applyMatrix4(seen.matrix);
    const column = (index: number, value: number) =>
      [0, 1, 2].map((row) => (turn[index * 3 + row] ?? 0) * value);
    const [a, b, c] = [column(0, screen.x), column(1, screen.y), column(2, 1)];
    const direction = unit(
      [0, 1, 2].map((row) => (a[row] ?? 0) + (b[row] ?? 0) + (c[row] ?? 0)) as never,
    );
    const truth = unit(
      toFrame(shape, [point.x, point.y, point.z]).map(
        (value, axis) => value - (eye[axis] ?? 0),
      ) as never,
    );
    direction.forEach((value, axis) => {
      expect(value).toBeCloseTo(truth[axis] ?? 0, 5);
    });
    // The globe's own view has its far plane at infinity, so its matrix has no inverse: rays
    // come out the same.
    const endless = seen.matrix.clone();
    const elements = endless.elements;
    for (const column of [0, 1, 2, 3]) elements[column * 4 + 2] = elements[column * 4 + 3] ?? 0;
    expect(Math.abs(endless.determinant())).toBeLessThan(1e-9);
    rays({ ...seen, matrix: endless }, shape).turn.forEach((value, index) => {
      expect(value).toBeCloseTo(turn[index] ?? 0, 9);
    });
  });
});

describe('the pass', () => {
  function setup() {
    const renderToTexture = vi.fn<LayerHost['renderToTexture']>();
    const drawOver = vi.fn<LayerHost['drawOver']>();
    const container = document.createElement('div');
    const canvas = document.createElement('canvas');
    container.append(canvas);
    Object.defineProperty(container, 'clientWidth', { value: 900 });
    Object.defineProperty(container, 'clientHeight', { value: 600 });
    const pass = volumePass({ renderToTexture, drawOver, container, requestRender: vi.fn() });
    const material = () =>
      (renderToTexture.mock.lastCall?.[1].children[0] as Mesh | undefined)?.material as
        ShaderMaterial | undefined;
    return { pass, renderToTexture, drawOver, material, canvas };
  }
  const near = body('near', [30, 0, 0], { old: map(3), young: map(3), dust: map(1) });
  const far = body('far', [30.06, 0, 0], { dust: map(1), round: [] });
  const seen = view(new Vector3(29.9, 0, 0), new Vector3(30, 0, 0));

  it('traces again once the browser has dropped its graphics and given them back', () => {
    const { pass, renderToTexture, canvas } = setup();
    const bodies = [prepareBody(body('round', [30, 0, 0]))];
    pass.draw(seen, bodies, 1);
    pass.draw(seen, bodies, 1);
    expect(renderToTexture).toHaveBeenCalledTimes(1);
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    pass.draw(seen, bodies, 1);
    expect(renderToTexture).toHaveBeenCalledTimes(2);
    pass.dispose();
  });

  it('draws nothing while it does not show', () => {
    const { pass, renderToTexture, drawOver } = setup();
    pass.draw(seen, [prepareBody(near)], 0);
    expect(renderToTexture).not.toHaveBeenCalled();
    expect(drawOver).not.toHaveBeenCalled();
  });

  it('traces the bodies, farthest first, into a smaller picture, then lays it over the frame', () => {
    const { pass, renderToTexture, drawOver, material } = setup();
    const bodies = [near, far].map(prepareBody);
    pass.draw(seen, bodies, 0.5);
    expect(renderToTexture).toHaveBeenCalledOnce();
    expect(drawOver).toHaveBeenCalledOnce();
    const uniforms = material()?.uniforms ?? {};
    expect(uniforms['fade']?.value).toBe(0.5);
    // Each keeps its slot; the far one, second, is laid down first.
    expect(uniforms['order']?.value).toEqual([1, 0]);
    // The far one, dust and no stars mapped, still has its disc: its dust.
    expect(uniforms['hasDisc1']?.value).toBe(1);
    expect(uniforms['hasRound1']?.value).toBe(0);
    expect(uniforms['hasRound0']?.value).toBe(1);
    expect(uniforms['layers0']?.value).toEqual([0.4, 0.2, 0.02, 1]);
    const disc = uniforms['disc0']?.value as DataTexture;
    expect(disc.image.width).toBe(2);
    const target = renderToTexture.mock.lastCall?.[0];
    expect(target?.width).toBeGreaterThan(0);
    expect((target?.width ?? 0) * (target?.height ?? 0)).toBeLessThanOrEqual(400_000);
    // The same bodies again keep their textures.
    pass.draw(seen, bodies, 1);
    expect(material()?.uniforms['disc0']?.value).toBe(disc);
    pass.draw(seen, [prepareBody(body('bare', [30, 0, 0], { round: [] }))], 1);
    expect(material()?.uniforms['hasDisc0']?.value).toBe(0);
    pass.dispose();
  });

  it('traces a body again where it is moved to, and puts it in its new order', () => {
    vi.useFakeTimers();
    const { pass, material } = setup();
    try {
      const bodies = [near, far].map(prepareBody);
      pass.draw(seen, bodies, 1);
      const before = material()?.uniforms['eye1']?.value as Triple;
      pass.draw(seen, bodies, 1, new Map([['far', frame([29.95, 0, 0])]]));
      const uniforms = material()?.uniforms ?? {};
      expect(uniforms['order']?.value).toEqual([0, 1]);
      expect(uniforms['eye1']?.value).not.toEqual(before);
      // Traced as a moving view is, though the camera is still.
      expect(uniforms['raySteps']?.value).toBe(28);
    } finally {
      pass.dispose();
      vi.useRealTimers();
    }
  });

  it('gives a disc with no young stars a blank map of them, not another’s: its bend is read there', () => {
    const { pass, material } = setup();
    // As the Sombrero is: stars and dust, no young stars apart.
    pass.draw(seen, [prepareBody(body('m104', [30, 0, 0], { old: map(3), dust: map(1) }))], 1);
    const uniforms = material()?.uniforms ?? {};
    for (const name of ['noMap', 'noGrid']) {
      const { image } = uniforms[name]?.value as DataTexture;
      expect([...(image.data as Uint16Array)], name).toEqual([0, 0, 0, 0]);
    }
    pass.dispose();
  });

  it('shows a stand-in only from near our line of sight', () => {
    const at = (x: number, y: number) => new Vector3(x, y, 0);
    const standIn = { onOurLine: true, frame: frame([300, 0, 0]) };
    expect(strengthOf(standIn, at(299, 0))).toBe(1);
    const half = strengthOf(standIn, at(300 - Math.cos(0.218), Math.sin(0.218)));
    expect(half).toBeCloseTo(0.5, 1);
    expect(strengthOf(standIn, at(300, 1))).toBe(0);
    expect(strengthOf(standIn, at(301, 0))).toBe(0);
    expect(strengthOf({ ...standIn, onOurLine: false }, at(300, 1))).toBe(1);
  });

  it('binds the worker grid while moving and uses the filtered textures when still', () => {
    vi.useFakeTimers();
    const { pass, material } = setup();
    try {
      const face = (channels: number) => ({
        ...map(channels),
        size: 4,
        values: new Float32Array(16 * channels).fill(0.5),
      });
      const model = prepareBody(
        body('m51', [30, 0, 0], {
          old: face(3),
          young: face(3),
          bumps: face(1),
          dust: face(1),
        }),
      );
      const bodies = [model];
      pass.draw(seen, bodies, 1);
      const uniforms = material()?.uniforms ?? {};
      expect(uniforms['hasGrid0']?.value).toBe(1);
      expect(uniforms['density0']?.value).toMatchObject({
        isData3DTexture: true,
        image: { depth: 32 },
      });
      expect(uniforms['raySteps']?.value).toBe(28);
      vi.advanceTimersByTime(150);
      pass.draw(seen, bodies, 1);
      expect(uniforms['raySteps']?.value).toBe(112);
      expect((uniforms['disc0']?.value as DataTexture).mipmaps).toHaveLength(3);
    } finally {
      pass.dispose();
      vi.useRealTimers();
    }
  });

  it('reaches as far as its box', () => {
    expect(bodyReachMly(prepareBody(near)) / MLY_PER_KPC).toBeCloseTo(13);
    expect(prepareBody(far).extent).toBe(far.dust?.extent);
  });
});

describe('the shader', () => {
  it('has each body’s uniforms and steps', () => {
    const all = { disc: true, young: true, round: true, density: true };
    const source = fragmentShader([all, all]);
    expect(source).toContain('uniform vec3 eye1;');
    expect(source).toContain(`index < ${String(STEPS)}`);
  });

  it('declares only the maps its bodies have: the Quintet’s six stay within the 16 every phone allows', () => {
    const disc = { disc: true, young: true, round: false, density: false };
    const spiral = { ...disc, round: true };
    const ball = { disc: false, young: false, round: true, density: false };
    const source = fragmentShader([spiral, spiral, ball, ball, disc, disc]);
    expect(source).not.toContain('uniform sampler2D disc2;');
    expect(source.match(/uniform (highp )?sampler[23]D \w+;/g)?.length).toBeLessThanOrEqual(16);
  });
});
