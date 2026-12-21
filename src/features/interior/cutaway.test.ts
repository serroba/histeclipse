import { Mesh, OrthographicCamera, Texture, Vector2 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { cutaway, sectionCentre } from './cutaway';
import { magnification, setMagnification } from './materials';
import { depths, ORDER, RADIUS, radius, SHELLS } from './model';

describe('the layers in Table I of PREM', () => {
  it('measures depths below the model surface including its ocean', () => {
    expect(radius('whole')).toBe(6371);
    expect(ORDER.map(radius)).toEqual([6368, 6346.6, 5701, 3480, 1221.5]);
    expect(ORDER.map(depths)).toEqual([
      '3–24.4 km',
      '24.4–670 km',
      '670–2,891 km',
      '2,891–5,149.5 km',
      '5,149.5–6,371 km',
    ]);
    let edge = RADIUS - 3;
    for (const id of ORDER) {
      const shell = SHELLS[id];
      expect(shell.top).toBe(edge);
      edge = shell.base;
    }
    expect(edge).toBe(0);
  });

  it('aims close-ups at the selected material with a depth relative to the surface', () => {
    const model = cutaway(new Texture());
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    for (const id of ORDER) {
      const { name, top, base } = SHELLS[id];
      const target = sectionCentre(id);
      camera.position.set(-0.28, 0.35, 0.9).setLength(3).add(target);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      const sample = model.pick(new Vector2(0, 0), camera);
      expect(sample?.name).toBe(name);
      expect(sample?.depth).toBeCloseTo(RADIUS - (base === 0 ? top : (top + base) / 2));
    }
    model.dispose();
  });

  function picking() {
    const model = cutaway(new Texture());
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.set(0, 0, 3);
    camera.updateMatrixWorld();
    const pick = (x: number) => model.pick(new Vector2(x, 0), camera)?.id;
    return { model, pick };
  }

  it('picks the exposed surface and both cut faces', () => {
    const { model, pick } = picking();
    const cut = Math.sin((55 * Math.PI) / 180);
    for (const sign of [-1, 1]) {
      expect(pick(sign * 1.1)).toBeUndefined();
      expect(pick(sign * 0.95)).toBe('crust');
      for (const id of ORDER) {
        const { top, base } = SHELLS[id];
        expect(pick((sign * cut * ((top + base) / 2)) / RADIUS)).toBe(id);
      }
    }
    model.dispose();
  });

  it('ignores removed shells and keeps the core intact', () => {
    const { model, pick } = picking();
    for (const id of ORDER) {
      model.show(id);
      const outside = radius(id) / RADIUS;
      expect(pick(outside * 1.01)).toBeUndefined();
      expect(pick(outside * 0.95)).toBe(id);
      expect(pick(0)).toBe('inner-core');
    }
    model.show('whole');
    expect(pick(0.95)).toBe('crust');
    model.dispose();
  });

  it('releases both maps and all shell geometries', () => {
    const map = new Texture();
    const release = vi.spyOn(map, 'dispose');
    const model = cutaway(map);
    const disposed = vi.fn();
    model.root.traverse((node) => {
      if (node instanceof Mesh) (node as Mesh).geometry.addEventListener('dispose', disposed);
    });
    const sharp = new Texture();
    const releaseSharp = vi.spyOn(sharp, 'dispose');
    model.sharpen(sharp);
    expect(release).toHaveBeenCalledOnce();
    expect(releaseSharp).not.toHaveBeenCalled();
    model.dispose();
    expect(releaseSharp).toHaveBeenCalledOnce();
    expect(disposed).toHaveBeenCalledTimes(16);
    expect(release).toHaveBeenCalledOnce();
  });
});

describe('material close-ups', () => {
  it('keeps the same detail at a fixed camera scale, even when exposing a layer', () => {
    const model = cutaway(new Texture());
    const detail = model.zoom(1.4);
    expect(detail).toBeGreaterThan(0);
    expect(detail).toBeLessThan(1);
    for (const id of ORDER) {
      model.show(id);
      expect(model.zoom(1.4)).toBe(detail);
      expect(model.zoom(2)).toBe(1);
      expect(model.zoom(1)).toBe(0);
    }
    model.dispose();
  });

  it('keeps a fixed grain field and fades to the next one without a jump', () => {
    const state = magnification();
    setMagnification(state, 1.5);
    const coarse = state.frequency.value;
    setMagnification(state, 3);
    expect(state.frequency.value).toBe(coarse);
    expect(state.blend.value).toBe(0);
    setMagnification(state, 4.999);
    expect(state.blend.value).toBeCloseTo(1);
    setMagnification(state, 5);
    expect(state.frequency.value).toBe(coarse * 4);
    expect(state.blend.value).toBe(0);
  });
});
