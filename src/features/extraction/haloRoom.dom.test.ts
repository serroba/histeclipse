// @vitest-environment happy-dom
import { Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { DEFAULT_CAMERA } from '../../state/viewState';
import { fuelCurve } from './curve';
import { haloRoom } from './haloRoom';
import { earthAnchor } from './pieces';
import { testExtraction, testPaths } from './testExtraction';
import { testHost } from './testHost';

const curve = fuelCurve(testExtraction(), testPaths());

function roomy(width: number, height: number) {
  const globe = testHost(width, height);
  const app = document.createElement('div');
  app.id = 'app';
  app.append(globe.container);
  globe.frame();
  const room = haloRoom(globe.host, earthAnchor(globe.host));
  globe.frame();
  const tell = vi.fn<(times: number) => void>();
  const laid = (stand = true) =>
    room(
      {
        curve,
        year: 2025,
        ahead: null,
        ...(stand ? { stand: { from: DEFAULT_CAMERA.distance, tell } } : {}),
      },
      new Vector3(),
    );
  return { globe, app, tell, laid };
}

describe('the room the page leaves the halo (#2186)', () => {
  it('tells a tall screen from a wide one, and reaches less where panels take the room', () => {
    expect(roomy(375, 812).laid(false)?.tall).toBe(true);
    const { app, laid, tell } = roomy(1280, 800);
    const all = laid(false);
    expect(all?.tall).toBe(false);
    app.style.setProperty('--free-top', '200px');
    app.style.setProperty('--free-bottom', '200px');
    expect(laid(false)?.reach).toBeLessThan(all?.reach ?? 0);
    expect(tell).not.toHaveBeenCalled();
  });

  it('says how far back to stand, further as the panels take more, the same on the same screen', () => {
    const { app, laid, tell } = roomy(1600, 900);
    laid();
    laid();
    const [[first] = [0], [again] = [0]] = tell.mock.calls;
    expect(first).toBeGreaterThanOrEqual(1);
    expect(again).toBe(first);
    app.style.setProperty('--free-top', '150px');
    app.style.setProperty('--free-bottom', '250px');
    laid();
    expect(tell.mock.lastCall?.[0]).toBeGreaterThan(first);
    // Folding the controls can save a phone from stepping all the way back.
    const phone = roomy(375, 812);
    phone.laid();
    expect(phone.tell.mock.lastCall?.[0]).toBeLessThan(2.2);
    phone.app.style.setProperty('--free-bottom', '200px');
    phone.laid();
    expect(phone.tell.mock.lastCall?.[0]).toBe(2.2);
  });

  it('has no room to give before the camera is anywhere, as on a first frame', () => {
    const { globe, laid } = roomy(1280, 800);
    globe.camera.position.set(0, 0, 0);
    globe.frame();
    expect(laid()).toBeNull();
  });
});
