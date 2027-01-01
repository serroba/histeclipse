import type { ViewState } from '../../state/viewState';
import type { Metabolism } from './societyLayer';
import { Color, ShaderMaterial } from 'three';
import type { CountryShape } from '../../data/nationalCarbon';
import { traceRings } from '../../globe/empireCanvas';
import { HISTORY_PAINT_ORDER, type LayerHost } from '../../globe/layerHost';
import type { Metric } from '../../data/societyRates';
import { element as el } from '../../ui/dom';

export interface Atlas {
  shapes: CountryShape[];
  selected: string[];
}

// These reference values stay fixed across dates and filters. Colour saturates at
// the last stop, while geometry continues to grow with the square root of power.
export const reference = { person: 10000, power: 3000 };
export const fullHeight = 0.46;
const colours = ['#fff5b0', '#ffd536', '#ff891c', '#ff4134', '#f538ae'];
export function scale(metric: Metric, count: number): HTMLElement {
  const perPerson = metric === 'person';
  const ramp = el('div', { class: 'energy-ramp' });
  ramp.style.background = 'linear-gradient(90deg,' + colours.join(',') + ')';
  return el(
    'div',
    { class: 'spike-scale' },
    el(
      'div',
      {},
      el('strong', {}, String(count) + (count === 1 ? ' area mapped' : ' areas mapped')),
      perPerson ? 'W per person' : 'Total GW',
    ),
    ramp,
    el(
      'div',
      {},
      '0',
      el('span', {}, perPerson ? '2,500' : '750'),
      perPerson ? '10,000+' : '3,000+',
    ),
  );
}

export function spikeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      heightScale: { value: fullHeight },
      ramp: { value: colours.map((hex) => new Color(hex)) },
    },
    vertexShader: `
      varying float level;
      varying float segment;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      attribute float dashed;
      uniform float heightScale;
      void main(){
        segment = dashed * (position.y + 0.5);
        float h = length(instanceMatrix[1].xyz) / heightScale;
        level = h * (0.12 + 0.88 * (position.y + 0.5));
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      varying float level;
      varying float segment;
      #include <logdepthbuf_pars_fragment>
      uniform vec3 ramp[5];
      void main(){
        #include <logdepthbuf_fragment>
        if (fract(segment * 4.) > .68 && segment < .92) discard;
        float v = 4. * clamp(level,0.,1.);
        int k = min(3,int(floor(v)));
        gl_FragColor=vec4(mix(ramp[k],ramp[k+1],v-float(k)),1.);
        #include <colorspace_fragment>
      }`,
  });
}

function drawAtlas(canvas: HTMLCanvasElement, { shapes, selected }: Atlas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  ctx.save();
  ctx.fillStyle = 'rgba(1, 7, 23, .986)';
  ctx.fillRect(0, 0, width, height);
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = 'rgba(61, 143, 203, .52)';
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const x = (i * width) / 24;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let j = 1; j < 12; j++) {
    const y = (j * height) / 12;
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();
  for (const { code, rings } of shapes) {
    const picked = selected.indexOf(code);
    ctx.lineWidth = picked === -1 ? 2 : 4;
    ctx.strokeStyle =
      picked === -1 ? 'rgba(78, 155, 222, .72)' : picked === 0 ? '#66ffdf' : '#ffbc63';
    traceRings(ctx, rings, true, () => {
      ctx.stroke();
    });
  }
  ctx.restore();
}

// Use the viewer's existing map slot so the overlay tracks the surface even
// near the limb. Changing the year alone never rebuilds the outline texture.
export function atlasPaint(host: LayerHost): (atlas?: Atlas) => void {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.energyBackdrop);
  let previous: Atlas | undefined;
  return (atlas) => {
    if (atlas?.shapes === previous?.shapes && atlas?.selected.join() === previous?.selected.join())
      return;
    previous = atlas;
    slot.show(
      atlas
        ? (canvas) => {
            drawAtlas(canvas, atlas);
          }
        : null,
    );
  };
}

function estimateKey(legend: HTMLElement, marks: { proxy?: boolean }[], spikes: boolean): void {
  const estimates = marks.filter((mark) => mark.proxy === true).length;
  if (estimates) {
    const key = spikes ? 'Dashed spikes' : 'Cyan tips';
    legend.append(
      el(
        'div',
        { class: 'energy-estimates' },
        key + ' · ' + String(estimates) + (estimates === 1 ? ' estimate' : ' estimates') + ' (≈)',
      ),
    );
  }
}

export function showSpikeKey(legend: HTMLElement, state: ViewState, frame: Metabolism): void {
  legend.replaceChildren();
  if (state.projection !== 'globe') return;
  if (frame.atlas)
    legend.append(
      scale(
        state.energyBy === 'person' ? 'person' : 'power',
        frame.marks.filter((mark) => mark.height !== null).length,
      ),
    );
  estimateKey(legend, frame.marks, frame.atlas !== undefined);
}
