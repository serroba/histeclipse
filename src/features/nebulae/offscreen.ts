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
/** Draws closer together than this are one gesture (orbit, zoom), whose pace says the GPU's speed. */
const GESTURE = 120;
/** Frame times, ms, past which a gesture draws the volume smaller, and under which it grows back. */
const SLOW = 26,
  QUICK = 14;
/** The smallest share of the asked-for size a slow GPU falls back to. */
const LEAST = 0.45;

/**
 * Draw `content` into a smaller picture first, then lay that picture over the scene as one quad
 * (renderOrder places it among the other layers). Premultiplied colour throughout.
 */
export interface Offscreen {
  quad: Mesh<PlaneGeometry, ShaderMaterial>;
  /**
   * Draw the content at `share` of the canvas's width and height, at most MOST_PIXELS, and less
   * while a gesture's frames come slowly, so orbiting stays smooth on a weaker GPU.
   */
  render(camera: Camera, share: number): void;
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
  let last = -Infinity,
    pace = 16,
    scale = 1;
  function adapt() {
    const now = performance.now(),
      gap = now - last;
    last = now;
    if (gap > GESTURE) return;
    pace += (gap - pace) * 0.25;
    if (pace > SLOW) scale = Math.max(LEAST, scale * 0.9);
    else if (pace < QUICK) scale = Math.min(1, scale * 1.03);
  }
  return {
    quad,
    render(camera: Camera, share: number) {
      adapt();
      renderer.getDrawingBufferSize(size);
      const most = Math.sqrt(MOST_PIXELS / Math.max(1, size.x * size.y));
      // In eighths, so the target is reallocated only when the scale crosses a step.
      const fit = (Math.min(share, most) * Math.round(scale * 8)) / 8;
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
    dispose() {
      target.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
    },
  };
}
