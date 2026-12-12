/**
 * The Sturtian and the Marinoan watched in their own time (#1548): on the snowball clock, the ice
 * spreading from the poles, holding through the long freeze, and melting back, as far as the
 * snowball the reader has chosen reaches; the camera turned to where the glaciation is recorded.
 *
 * Pure but for what its events draw, which the globe's layers do.
 */

import type { GeoPoint } from '../../core/geo';
import { SNOWBALL_CHOICES, type SnowballModel } from '../../deepTime/sketch';
import { snowballScale } from '../../deepTime/snowballClock';
import type { OwnTimeEvent } from '../ownTime';
import { glaciationOf, type GlaciationId } from './glaciations';
import { co2Chart } from './co2Chart';
import { capDegrees, iceLayer } from './iceLayer';
import { iceDust, iceReach, lasted, lingersOf, phasesOf } from './phases';

/** How far out a glaciation is watched from: the ice over the whole globe. */
const ICE_DISTANCE = 3.2;
/**
 * Deep time held a hundred thousand years outside the glaciation while its clock is open, Ma, so
 * the sketch draws no ice of its own over the clock's.
 */
const OUTSIDE_MA = 0.1;

/** What a glaciation's clock says it draws. */
function drawnText(model: SnowballModel): string {
  const choice = SNOWBALL_CHOICES[model];
  return `Drawn to illustrate: white, the ice, reaching as the “${choice.label}” hypothesis says, chosen under “Snowball ice”. It is drawn spreading over 10,000 years, an assumption, and melting over 2,000, as [Hoffman et al.](hoffman2017) read [Hyde et al.](hyde2000)’s model; its ridges are painted, and the dust darkening the tropics late in the freeze follows [Abbot & Pierrehumbert](abbotPierrehumbert2010)’s model; the continents held where they were as it began.`;
}

/** Where deep time is held while `id`'s clock is open: just before it began. */
export function heldMa(id: GlaciationId): number {
  return glaciationOf(id).began + OUTSIDE_MA;
}

/** `id` on its clock, its ice reaching as `model` says, the camera turned to `place`. */
export function snowballEvent(
  id: GlaciationId,
  model: SnowballModel,
  place: GeoPoint,
): OwnTimeEvent {
  const glaciation = glaciationOf(id);
  const length = lasted(glaciation);
  const edge = SNOWBALL_CHOICES[model].iceEdge;
  return {
    key: `snowball-${id}`,
    title: `The ${glaciation.title.replace(' glaciation', '')}, in its own time`,
    phases: phasesOf(id),
    scale: snowballScale(length),
    offer: `Watch the ${glaciation.title} in its own time`,
    ma: glaciation.began,
    drawn: drawnText(model),
    legend: [
      ['cause', 'What is argued to have set it off'],
      ['record', 'Where it is read in the rocks'],
      ['ice', 'The ice'],
    ],
    proxies: [co2Chart(length)],
    lingers: lingersOf(id),
    views: [{ from: -Infinity, place, distance: ICE_DISTANCE }],
    play(tools) {
      const ice = tools.layer(iceLayer);
      return {
        at(seconds) {
          ice.update({
            reach: capDegrees(edge, iceReach(length, seconds)),
            dust: iceDust(length, seconds),
          });
        },
        end() {
          ice.update(null);
        },
      };
    },
  };
}
