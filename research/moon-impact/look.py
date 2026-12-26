"""Measure and draw an impact run: disc mass, iron, Theia's share, and a sheet of moments."""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

R_E, M_E, G = 6.371e6, 5.972e24, 6.6743e-11
T_U = (R_E**3 / (G * M_E)) ** 0.5
U_U = (R_E / T_U) ** 2
MOON = 0.0123


def load(path):
    raw = np.fromfile(path, dtype=np.float64, count=2)
    n = int(raw[1])
    return raw[0], np.fromfile(path, dtype=np.float32, offset=16).reshape(n, 9).astype(np.float64)


def centre(pos, vel, phi, body):
    """The proto-Earth's centre and motion: its most deeply bound particles."""
    deep = np.argsort(phi)[: max(50, len(phi) // 50)]
    return pos[deep].mean(0), vel[deep].mean(0)


def disc(row, kinds, total):
    """Split into planet, disc and escaping, as Canup et al. do: by each orbit's periapsis."""
    n = len(row)
    m = total / n
    pos, vel, phi = row[:, :3], row[:, 3:6], row[:, 8]
    c, v = centre(pos, vel, phi, kinds)
    pos, vel = pos - c, vel - v
    r = np.linalg.norm(pos, axis=1)
    inside = np.ones(n, bool)
    radius, mp = 1.1, total
    for _ in range(60):
        e = 0.5 * (vel**2).sum(1) - mp / r
        h = np.cross(pos, vel)
        h2 = (h**2).sum(1)
        ecc = np.sqrt(np.maximum(0, 1 + 2 * e * h2 / mp**2))
        peri = h2 / mp / (1 + ecc)
        bound = e < 0
        d = bound & (peri > radius) & (r > radius)
        inside = bound & ~d
        new = inside.sum() * m
        # The planet's edge: its radius at its mass, flattened by its spin.
        lz = h[inside, 2].sum() * m
        inertia = 0.33 * new * (new ** (1 / 3)) ** 2
        w2 = (lz / inertia) ** 2 / new
        radius = new ** (1 / 3) * (1 + 0.5 * min(0.5, w2)) * 1.02
        if abs(new - mp) < 1e-7:
            break
        mp = new
    a = -mp / (2 * np.where(bound, e, -1))
    return dict(
        planet=mp, radius=radius, disc=d, escaped=~bound, a=a, ecc=ecc, peri=peri, hz=h[:, 2], m=m,
        pos=pos, vel=vel, spin=2 * np.pi / (lz / inertia) * T_U / 3600,
    )


def report(row, kinds, total):
    s = disc(row, kinds, total)
    d = s["disc"]
    md = d.sum() * s["m"]
    iron, theia = (kinds & 1) == 1, kinds >= 2
    eq = s["hz"] ** 2 / s["planet"]  # the circle each settles on, keeping its angular momentum
    return (
        f"disc {md / MOON:.2f} M_L (beyond Roche {(d & (eq > 2.9)).sum() * s['m'] / MOON:.2f}), "
        f"iron {100 * (d & iron).sum() / max(1, d.sum()):.1f}%, Theia {100 * (d & theia).sum() / max(1, d.sum()):.0f}%, "
        f"escaped {s['escaped'].sum() * s['m'] / MOON:.2f} M_L, planet {s['planet']:.3f} M_E spin {s['spin']:.1f} h"
    )


def draw(row, kinds, size=480, half=6.0, by="u"):
    s_pos, vel, phi = row[:, :3], row[:, 3:6], row[:, 8]
    c, _ = centre(s_pos, vel, phi, kinds)
    p = s_pos - c
    keep = p[:, 2] < 0.0 if by == "kind" else np.ones(len(p), bool)
    order = np.argsort(p[:, 2])
    img = np.zeros((size, size, 3), np.uint8)
    u = row[:, 6] * U_U / 1e6
    t = np.clip(u / 14, 0, 1)
    heat = np.stack([np.clip(t * 3, 0, 1), np.clip(t * 3 - 0.8, 0, 1), np.clip(t * 3 - 2, 0, 1)], 1)
    heat = 0.15 + 0.85 * heat
    kindc = np.array([[0.85, 0.45, 0.2], [0.6, 0.62, 0.7], [0.35, 0.65, 0.95], [0.95, 0.95, 1.0]])
    col = kindc[kinds] if by == "kind" else heat
    rad = max(1, round(0.6 * (4.19 / len(row)) ** (1 / 3) / (2 * half) * size))
    for i in order:
        if not keep[i]:
            continue
        x, y = int((p[i, 0] / half + 1) * size / 2), int((1 - p[i, 1] / half) * size / 2)
        if 0 <= x < size and 0 <= y < size:
            img[max(0, y - rad) : y + rad + 1, max(0, x - rad) : x + rad + 1] = col[i] * 255
    return img


def main():
    run = Path(sys.argv[1])
    want = [float(x) for x in sys.argv[2].split(",")]
    half = float(sys.argv[3]) if len(sys.argv) > 3 else 6.0
    by = sys.argv[4] if len(sys.argv) > 4 else "u"
    total = float(sys.argv[5]) if len(sys.argv) > 5 else 1.02
    kinds = np.fromfile(run / "kinds.bin", np.uint8)
    files = sorted(run.glob("snap_*.bin"))
    times = np.array([np.fromfile(f, np.float64, 1)[0] for f in files]) / 3600
    tiles = []
    for w in want:
        t, row = load(files[int(np.argmin(abs(times - w)))])
        if t > 3 * 3600:
            print(f"{t / 3600:6.2f} h: {report(row, kinds, total)}")
        tiles.append(draw(row, kinds, half=half, by=by))
    cols = 4
    while len(tiles) % cols:
        tiles.append(np.zeros_like(tiles[0]))
    rows = [np.concatenate(tiles[i : i + cols], 1) for i in range(0, len(tiles), cols)]
    Image.fromarray(np.concatenate(rows, 0)).save(run / f"sheet_{by}.png")


main()
