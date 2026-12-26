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
import { adaptiveScale } from '../../globe/adaptiveScale';

/** Most pixels the volume is marched at; the gas is soft, so a smaller picture scaled up loses little. */
const MOST_PIXELS = 700_000;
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
  const adaptive = adaptiveScale(learned, (scale) => {
    learned = scale;
  });
  return {
    quad,
    render(camera: Camera, share: number) {
      adaptive.time();
      renderer.getDrawingBufferSize(size);
      const most = Math.sqrt(MOST_PIXELS / Math.max(1, size.x * size.y));
      const fit = Math.min(share, most) * adaptive.step();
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
      return adaptive.step();
    },
    dispose() {
      target.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
    },
  };
}
