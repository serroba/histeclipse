/** Offline stellar populations are drawn directly into linear light. Compute the dust
 * column first, then add visible light and tone-map once, including during gestures. */
import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  CustomBlending,
  HalfFloatType,
  Matrix4,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import { discFrame, MLY_PER_KPC } from '../../closeUp/pictureSpace';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import type { PlacedPicture } from './pictureInSpace';
import type { Packets, Field } from './stellarPackets';
import { stellarComposite, stellarFragment, stellarVertex } from './stellarShader';
import { vertexShader } from './volumeShader';
import type { StellarRequest } from './stellar.worker';

type Host = Pick<LayerHost, 'drawOver' | 'renderToTexture' | 'container'>;
type Layer = 'DUST' | 'KNOT' | 'FIELD' | 'STAR';
interface Response {
  field?: Field;
  stars?: Packets;
  done?: boolean;
  failed?: boolean;
}

// Local builds without the optional offline product retain the existing worker model.
const files = import.meta.glob('/.cache/m51-model/*.bin', {
  eager: true,
  query: '?url',
  import: 'default',
});
function resources(phone: boolean): StellarRequest | null {
  function url(name: string) {
    const path = files['/.cache/m51-model/' + name + '.bin'];
    return typeof path === 'string' ? new URL(path, document.baseURI).href : undefined;
  }
  const field = url('field'),
    stars = url('stars'),
    deep = url('deep');
  if (field === undefined || stars === undefined) return null;
  return !phone && deep !== undefined ? { field, stars, deep } : { field, stars };
}

const blending = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  blendSrcAlpha: OneFactor,
  blendDstAlpha: OneMinusSrcAlphaFactor,
} as const;

function stars(kind: Layer, packets: Packets, common: ReturnType<typeof uniforms>) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(packets.xyz, 3));
  geometry.setAttribute('flux', new BufferAttribute(packets.light, 4, true));
  const share = { value: 1 };
  const material = new ShaderMaterial({
    ...blending,
    defines: { [kind]: 1 },
    uniforms: { ...common, share },
    vertexShader: stellarVertex,
    fragmentShader: stellarFragment,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  return { kind, points, share };
}

function uniforms(shadow: WebGLRenderTarget) {
  return {
    projectField: { value: new Matrix4() },
    observer: { value: new Vector3() },
    sourceScale: { value: 1 },
    perspective: { value: 1 },
    origin: { value: new Vector2() },
    orientation: { value: new Vector2() },
    shadow: { value: shadow.texture },
  };
}

function fieldCamera(
  view: Projection,
  placed: PlacedPicture,
  width: number,
  u: ReturnType<typeof uniforms>,
) {
  const along = placed.right.clone().normalize(),
    up = placed.up.clone().normalize();
  const toward = new Vector3().crossVectors(along, up);
  const basis = new Matrix4().makeBasis(along, up, toward);
  const eye = view.eye.clone().sub(placed.centre);
  const distance = eye.length() / MLY_PER_KPC;
  const direction = eye.normalize();
  u.observer.value.set(direction.dot(along), direction.dot(up), direction.dot(toward));
  const frame = discFrame(placed.centre.toArray(), 309.1, 32.6, 399.1);
  const satellite = discFrame(placed.centre.toArray(), 14.3, 40.5, 104.3);
  // Independent exposure compensation when looking along each thin disc.
  const exposure = (body: typeof frame) => {
    const cos = Math.abs(direction.dot(new Vector3(...body.axes[2])));
    return Math.pow(Math.min(1, 0.175 + 1.02 * cos), 0.73);
  };
  u.orientation.value.set(exposure(frame), exposure(satellite));
  // Start with a telescope projection. Move the focus from the centre of the
  // mosaic to M51's nucleus as the observer approaches the disc.
  const zoom = Math.max(0, Math.min(1, (41 - distance) / 26));
  const follow = zoom * zoom * (3 - 2 * zoom);
  basis.scale(new Vector3().setScalar(MLY_PER_KPC)).setPosition(placed.centre);
  const m = u.projectField.value.multiplyMatrices(view.matrix, basis);
  m.multiplyScalar(1 / m.elements[15]);
  u.origin.value.set(m.elements[12], m.elements[13]);
  m.multiply(new Matrix4().makeTranslation(2.65 * follow, -0.28 * follow, 0));
  u.perspective.value = follow * 0.48;
  u.sourceScale.value =
    ((((view.project(placed.centre)?.scale ?? 0) * view.stretch * placed.extentMly) / 1280) *
      width) /
    view.width;
  return frame;
}

function painter(host: Host) {
  const target = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const dust = target(),
    light = target();
  const clouds = new Scene(),
    emitters = new Scene(),
    screen = new Scene(),
    camera = new Camera();
  const u = uniforms(dust);
  const fade = { value: 1 };
  const mat = new ShaderMaterial({
    ...blending,
    vertexShader,
    fragmentShader: stellarComposite,
    uniforms: { image: { value: light.texture }, fade },
  });
  const full = new Mesh(new PlaneGeometry(2, 2), mat);
  full.frustumCulled = false;
  screen.add(full);
  const layers: ReturnType<typeof stars>[] = [];
  let parents = 0;
  let count = 0;
  let last: Matrix4 | undefined;
  function add(kind: Layer, p: Packets) {
    const part = stars(kind, p, u);
    (kind === 'DUST' ? clouds : emitters).add(part.points);
    layers.push(part);
    last = undefined;
    if (kind === 'FIELD') parents = p.xyz.length / 3;
    if (kind === 'STAR') count += p.xyz.length / 3;
  }
  function draw(view: Projection, placed: PlacedPicture, weight: number) {
    const phone = Math.min(view.width, view.height) <= 740;
    const ratio = Math.min(
      globalThis.devicePixelRatio || 1,
      2,
      Math.sqrt((phone ? 700000 : 2400000) / (view.width * view.height)),
    );
    const width = Math.max(1, Math.round(view.width * ratio)),
      height = Math.max(1, Math.round(view.height * ratio));
    const frame = fieldCamera(view, placed, width, u);
    if (weight <= 0) return frame;
    if (last?.equals(view.matrix) !== true || light.width !== width || light.height !== height) {
      light.setSize(width, height);
      dust.setSize(Math.ceil(width * 0.7), Math.ceil(height * 0.7));
      const fraction = count === 0 ? 0 : Math.min(0.22, 0.06 + 0.044 * u.sourceScale.value);
      for (const { kind, share } of layers) {
        if (kind === 'FIELD') share.value = 4 * (1 - fraction);
        if (kind === 'KNOT') share.value = 0.86;
        if (kind === 'STAR') share.value = (4 * parents * fraction) / count;
      }
      const source = u.sourceScale.value;
      u.sourceScale.value *= dust.width / width;
      host.renderToTexture(dust, clouds, camera);
      u.sourceScale.value = source;
      host.renderToTexture(light, emitters, camera);
      last = view.matrix.clone();
    }
    fade.value = weight;
    host.drawOver(screen, camera);
    return frame;
  }
  function dispose() {
    for (const { points } of layers) {
      points.geometry.dispose();
      points.material.dispose();
    }
    light.dispose();
    dust.dispose();
    full.geometry.dispose();
    mat.dispose();
  }
  return { add, draw, dispose, count: () => count };
}

interface StellarPass {
  /** Undefined while loading, null to use the older recipe. */
  draw(
    view: Projection,
    placed: PlacedPicture,
    weight: number,
  ): ReturnType<typeof discFrame> | null | undefined;
  dispose(): void;
}
export function stellarPass(host: Host, invalidate: () => void, locate = resources): StellarPass {
  let worker: Worker | undefined;
  let renderer: ReturnType<typeof painter> | undefined;
  let failed = false;
  const dataset = host.container.dataset;
  function load(view: Projection) {
    const request = locate(Math.min(view.width, view.height) <= 740);
    if (!request || typeof Worker === 'undefined') return false;
    const gl = host.container.querySelector('canvas')?.getContext('webgl2');
    if (
      !gl?.getExtension('EXT_color_buffer_float') &&
      !gl?.getExtension('EXT_color_buffer_half_float')
    )
      return false;
    const current = new Worker(new URL('./stellar.worker.ts', import.meta.url), { type: 'module' });
    worker = current;
    worker.addEventListener('message', (event: MessageEvent<Response>) => {
      if (worker !== current) return;
      const { field, stars, done, failed: lost } = event.data;
      if (field) {
        renderer = painter(host);
        renderer.add('DUST', field.dust);
        renderer.add('FIELD', field.populations);
        renderer.add('KNOT', field.knots);
      }
      if (stars) renderer?.add('STAR', stars);
      if (done === true || lost === true) finish();
      invalidate();
    });
    worker.onerror = () => {
      if (worker !== current) return;
      finish();
      invalidate();
    };
    worker.postMessage(request);
    return true;
  }
  function finish() {
    worker?.terminate();
    worker = undefined;
    failed = renderer === undefined;
  }
  function draw(view: Projection, placed: PlacedPicture, weight: number) {
    if (!failed && !renderer && !worker) {
      try {
        failed = !load(view);
      } catch {
        finish();
      }
    }
    if (!renderer) return failed ? null : undefined;
    dataset['stellarCount'] = String(renderer.count());
    return renderer.draw(view, placed, weight);
  }
  return {
    draw,
    dispose() {
      if (!renderer && !worker && !failed) return;
      finish();
      renderer?.dispose();
      renderer = undefined;
      failed = false;
      delete dataset['stellarCount'];
    },
  };
}
