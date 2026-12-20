import {
  Mesh,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type Object3D,
  type WebGLRenderer,
} from 'three';

/** Most pixels the volume is marched at; the gas is soft, so a smaller picture scaled up loses little. */
const MOST_PIXELS = 700_000;
/**
 * How long, ms, the next frame comes after a draw: the time the GPU took over it, as the browser
 * holds the next frame back until it is done. Past SLOW twice running, or past SPIKE once, the
 * volume is drawn smaller, aiming at AIM. It grows back only after RUN frames running under QUICK,
 * since the same scale costs many times more with the camera inside the gas than outside it.
 */
const SLOW = 40,
  SPIKE = 160,
  QUICK = 20,
  AIM = 30,
  RUN = 6;
/** The smallest share of the asked-for size a slow GPU (or software WebGL) falls back to. */
const LEAST = 0.25;
/** The scale the last volume ended at: the next nebula opened on this device starts from it. */
let learned = 1;
/**
 * Draw `content` into a smaller picture first, then lay that picture over the scene as one quad
 * (renderOrder places it among the other layers). Premultiplied colour throughout.
 */
export interface Offscreen {
  quad: Mesh<PlaneGeometry, ShaderMaterial>;
  /**
   * Draw the content at `share` of the canvas's width and height, at most MOST_PIXELS, and less
   * while frames come slowly, so a weaker GPU stays responsive.
   */
  render(camera: Camera, share: number): void;
  /** The share of the asked-for size the volume is drawn at now, in eighths: 1 on a quick GPU. */
  readonly scale: number;
  dispose(): void;
}

export function offscreen(renderer: WebGLRenderer, content: Object3D): Offscreen {
  const target = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  const scene = new Scene();
  scene.add(content);
  const quad = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: { image: { value: target.texture } },
      vertexShader:
        'varying vec2 spot;void main(){spot=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'uniform sampler2D image;varying vec2 spot;void main(){gl_FragColor=texture2D(image,spot);}',
      transparent: true,
      depthTest: false,
      depthWrite: false,
      premultipliedAlpha: true,
    }),
  );
  quad.frustumCulled = false;
  const size = new Vector2();
  let scale = learned,
    slow = 0,
    quick = 0,
    timing = false;
  function adapt(cost: number) {
    if (cost < SLOW) {
      slow = 0;
      quick = cost < QUICK ? quick + 1 : 0;
      if (quick >= RUN) {
        quick = 0;
        scale = Math.min(1, scale * 1.2);
      }
    } else {
      quick = 0;
      // Once may be the page busy with something else; twice running, or once by far, is the GPU.
      if (++slow < 2 && cost < SPIKE) return;
      scale = Math.max(LEAST, scale * Math.max(0.5, Math.sqrt(AIM / cost)));
    }
    learned = scale;
  }
  // In eighths, so the target is reallocated only when the scale crosses a step.
  const step = () => Math.max(1, Math.round(scale * 8)) / 8;
  function time() {
    if (timing) return;
    timing = true;
    const start = performance.now();
    requestAnimationFrame(() => {
      timing = false;
      adapt(performance.now() - start);
    });
  }
  return {
    quad,
    render(camera: Camera, share: number) {
      time();
      renderer.getDrawingBufferSize(size);
      const most = Math.sqrt(MOST_PIXELS / Math.max(1, size.x * size.y));
      const fit = Math.min(share, most) * step();
      const w = Math.max(1, Math.round(size.x * fit)),
        h = Math.max(1, Math.round(size.y * fit));
      if (target.width !== w || target.height !== h) target.setSize(w, h);
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(before);
    },
    get scale() {
      return step();
    },
    dispose() {
      target.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
    },
  };
}
