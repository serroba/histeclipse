/**
 * Places on a map painted over Earth's surface, each a layer's part (#379): painted in order,
 * the whole map again whenever one changes.
 */

export interface PaintSlot<Painter> {
  /**
   * Paint this from now on (the whole map is painted again); null takes it away. `other` is what
   * it paints on the other side of a curtain (#2405), where the map is drawn twice: null for
   * nothing there, and left out for the same as on this side.
   */
  show(painter: Painter | null, other?: Painter | null): void;
}

export interface PaintSlots<Painter> {
  /** A new place on the map, painted in `order` (lower first). */
  add(order: number): PaintSlot<Painter>;
  /** The painters shown, in order. */
  painters(): readonly Painter[];
  /** The painters shown, in order, each with where it is painted. */
  shown(): readonly { readonly order: number; readonly painter: Painter }[];
  /** Whether the place painted in `order` paints anything now. */
  shows(order: number): boolean;
  /** The other side of a curtain's painters, as `shown`; null while every place paints the same there. */
  others(): readonly { readonly order: number; readonly painter: Painter }[] | null;
}

/**
 * Which sides of a curtain a change repaints. A place shown what it already showed is asking for
 * a repaint, of both; a place that paints the same on both sides changes both.
 */
export interface Repainted {
  readonly near: boolean;
  readonly other: boolean;
}

/** Places on a map, painted again by `repaint` when any of them changes. */
export function createPaintSlots<Painter>(
  repaint: (sides: Repainted) => void,
): PaintSlots<Painter> {
  interface Slot {
    readonly order: number;
    painter: Painter | null;
    other: Painter | null | undefined;
  }
  const slots: Slot[] = [];
  return {
    add(order) {
      const slot: Slot = { order, painter: null, other: undefined };
      slots.push(slot);
      slots.sort((a, b) => a.order - b.order);
      return {
        show(painter, other) {
          // Nothing taken away from an empty slot: no repaint, which repaints every slot (#692).
          if (painter === null && slot.painter === null && other === slot.other) return;
          const beyond = (near: Painter | null, far: Painter | null | undefined): Painter | null =>
            far === undefined ? near : far;
          const near = painter !== slot.painter;
          const far = beyond(painter, other) !== beyond(slot.painter, slot.other);
          slot.painter = painter;
          slot.other = other;
          const again = !near && !far;
          repaint({ near: near || again, other: far || again });
        },
      };
    },
    painters() {
      return slots.flatMap(({ painter }) => (painter === null ? [] : [painter]));
    },
    shown() {
      return slots.flatMap(({ order, painter }) => (painter === null ? [] : [{ order, painter }]));
    },
    shows(order) {
      return slots.some((slot) => slot.order === order && slot.painter !== null);
    },
    others() {
      if (slots.every((slot) => slot.other === undefined)) return null;
      return slots.flatMap(({ order, painter, other }) => {
        const there = other === undefined ? painter : other;
        return there === null ? [] : [{ order, painter: there }];
      });
    },
  };
}
