"""Turn an impact run's snapshots into the small file the site plays, and its credit beside it.

    export.py <run dir> <out dir>/canonical.bin [most particles] [total mass]

Centred on the proto-Earth, in the site's frame (y the spin axis, the equator x-z, turning with
Earth's spin). Only particles that are ever near a surface are kept: the deep interior is never
seen. Positions are cylindrical once in orbit so that few keyframes are needed.
"""

import hashlib
import json
import sys
import zlib
from pathlib import Path

import numpy as np

R_E, M_E, G = 6.371e6, 5.972e24, 6.6743e-11
T_U = (R_E**3 / (G * M_E)) ** 0.5
U_U = (R_E / T_U) ** 2
D_U = M_E / R_E**3
# a, b, u0, rho0, A, B, incipient and complete vaporisation (SI), heat capacity
OLIVINE = (0.5, 1.4, 5.5e8, 3500.0, 1.31e11, 4.9e10, 4.5e6, 1.5e7, 1100.0)
IRON = (0.5, 1.5, 9.5e6, 7860.0, 1.28e11, 1.05e11, 1.42e6, 8.45e6, 449.0)


# The day the run was made, and what the file beside it says of it.
MADE = "2026-12-26"
CREDIT = (
    "histeclipse: a simulation run for the site. Its setup follows Kegerreis et al. 2022 "
    "(doi:10.3847/2041-8213/ac8d96); its rock and iron follow the Tillotson equation of state "
    "with the constants listed by Reinhardt & Stadel 2017 (doi:10.1093/mnras/stx322)"
)
NOTE = (
    "One run at a modest resolution, not a result to cite. The heat is a rough guide to colour. "
    "The large clump in orbit is not to be trusted: how such clumps form and last depends on "
    "the number of particles. Strength of rock, chemistry and radiation are left out."
)


def cold(mat, rho):
    a, b, u0, rho0, big_a, big_b, *_ = mat
    x = np.linspace(1, 8, 20001)
    e = np.zeros_like(x)
    for i in range(1, len(x)):
        eta = x[i - 1]
        p = (a + b / (e[i - 1] / (u0 * eta**2) + 1)) * e[i - 1] * rho0 * eta + big_a * (eta - 1) + big_b * (eta - 1) ** 2
        e[i] = e[i - 1] + max(p, 0) / (rho0 * eta) ** 2 * rho0 * (x[i] - x[i - 1])
    return np.interp(rho / rho0, x, e)


def temperature(u, rho, iron):
    """Kelvin, roughly: heat above the cold curve, less what vaporising takes."""
    out = np.empty_like(u)
    for mat, which in ((OLIVINE, ~iron), (IRON, iron)):
        us, ucv, cv = mat[6:]
        heat = np.maximum(0, u[which] - cold(mat, rho[which]))
        loose = rho[which] < mat[3]
        # Between the start and the end of vaporising, most of the heat goes into the vapour.
        within = np.clip(heat - us, 0, ucv - us)
        latent = np.where(loose, 0.8 * within, 0)
        out[which] = (heat - latent) / cv
    return out


def load(path):
    raw = np.fromfile(path, np.float64, 2)
    return raw[0], np.fromfile(path, np.float32, offset=16).reshape(int(raw[1]), 9)


def near_surface(pos, cell, half=3.0, layers=2):
    """Which particles are within `layers` cells of empty space."""
    n = int(2 * half / cell) + 1
    at = np.floor((pos + half) / cell).astype(int)
    inside = ((at >= 0) & (at < n)).all(1)
    full = np.zeros((n, n, n), bool)
    full[tuple(at[inside].T)] = True
    # Close pinholes, then wear it down.
    def spread(g):
        g = g.copy()
        for ax in range(3):
            g = g | np.roll(g, 1, ax) | np.roll(g, -1, ax)
        return g
    def wear(g):
        for ax in range(3):
            g = g & np.roll(g, 1, ax) & np.roll(g, -1, ax)
        return g
    solid = wear(spread(full))
    for _ in range(layers):
        solid = wear(solid)
    out = np.ones(len(pos), bool)
    out[inside] = ~solid[tuple(at[inside].T)]
    return out


def describe(out, particles, drawn, times):
    """Write the header every file of the site's data opens with, and how to check the run."""
    data = out.read_bytes()
    about = {
        "schemaVersion": 1,
        "sources": ["moonImpactRun", "kegerreis2022", "reinhardt2017"],
        "credit": CREDIT,
        "licence": "Non-commercial use with credit",
        "accessed": MADE,
        "changes": (
            f"{drawn:,} of {particles:,} particles kept, those ever seen near a surface or thrown "
            f"out, at {len(times)} moments; centred on Earth; places rounded, coarser farther out"
        ),
        "units": {"times": "seconds from first contact", "places": "Earth radii"},
        "note": NOTE,
        "particles": particles,
        "drawn": drawn,
        "first": round(float(times[0])),
        "last": round(float(times[-1])),
        "run": {"path": out.name, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()},
    }
    body = json.dumps(about, separators=(",", ":"), ensure_ascii=False) + "\n"
    (out.parent / "moon-impact.json").write_text(body, encoding="utf-8")


def main():
    run, out = Path(sys.argv[1]), Path(sys.argv[2])
    most = int(sys.argv[3]) if len(sys.argv) > 3 else 16000
    kinds = np.fromfile(run / "kinds.bin", np.uint8)
    iron, theia = (kinds & 1) == 1, kinds >= 2
    files = sorted(run.glob("snap_*.bin"))
    n = len(kinds)
    spacing = (4.19 / n) ** (1 / 3)

    # Keyframe times, seconds: dense through the hit, sparse once it is orbits.
    all_t = np.array([np.fromfile(f, np.float64, 1)[0] for f in files])
    end = all_t[-1]
    want = [*np.arange(-7200, -1200, 1200), *np.arange(-1200, 3 * 3600, 240),
            *np.arange(3 * 3600, 8 * 3600, 600), *np.arange(8 * 3600, end + 1, 3600)]
    pick = sorted({int(np.argmin(abs(all_t - w))) for w in want})
    pos = np.empty((len(pick), n, 3), np.float32)
    temp = np.empty((len(pick), n), np.float32)
    seen = np.zeros(n)
    far = np.zeros(n)
    times = all_t[pick]
    for k, i in enumerate(pick):
        _, row = load(files[i])
        deep = np.argsort(row[:, 8])[: n // 50]
        deep = deep[~theia[deep]] if (~theia[deep]).any() else deep
        p = row[:, :3] - row[deep, :3].mean(0)
        pos[k] = p
        temp[k] = temperature(row[:, 6].astype(float) * U_U, row[:, 7].astype(float) * D_U, iron)
        near = near_surface(p, 1.35 * spacing)
        seen += near
        far = np.maximum(far, np.linalg.norm(p, axis=1) * near)
    # The simulation's x-y plane is the equator: into y-up, turning the same way.
    pos = np.stack([pos[..., 0], pos[..., 2], -pos[..., 1]], -1)

    rng = np.random.default_rng(1)
    # What is ever flung out is drawn at its own size, an even share of it if there is too much.
    peak = np.where(times[:, None] > 1800, np.linalg.norm(pos, axis=2), 0).max(0)
    peak = np.where(theia, 9, peak)
    flung = (seen > 0) & (peak > 1.35)
    room = int(0.45 * most)
    kept = min(1.0, room / max(1, flung.sum()))
    drops = flung & (rng.random(n) < kept)
    drop = round(float(0.73 * spacing * max(1.0, kept**-0.5)), 4)
    # Of what only ever shows as Earth's surface, just enough to cover it at each of these
    # moments: one bigger ball in every cell of a grid that has any.
    shown = []
    for hours in (-2, 0.4, 0.9, 1.4, 2, 3, 4.5, 7, 12, 24):
        k = int(np.argmin(abs(times - hours * 3600)))
        if shown and shown[-1][0] == k:
            continue
        near = near_surface(pos[k], 1.35 * spacing, layers=1)
        # Spray fallen back covers it too.
        shown.append((k, np.flatnonzero(near & (~flung | (drops & (hours > 1.5))))))

    def cover(cell):
        balls = np.zeros(n, bool)
        for k, near in shown:
            near = near[np.argsort(~(balls | drops)[near], kind="stable")]
            at = np.floor(pos[k][near] / cell).astype(np.int64) + 1024
            _, first = np.unique(at[:, 0] * 2048**2 + at[:, 1] * 2048 + at[:, 2], return_index=True)
            balls[near[first]] = True
        return balls & ~drops

    fine, coarse = 0.03, 0.15
    for _ in range(12):
        cell = (fine * coarse) ** 0.5
        balls = cover(cell)
        fine, coarse = (cell, coarse) if balls.sum() + drops.sum() > most else (fine, cell)
    cell = coarse
    balls = cover(cell)
    ball = round(float(0.8 * cell), 4)
    keep = np.flatnonzero(drops | balls)
    kinds = kinds + 4 * balls.astype(np.uint8)
    print(f"{n} particles, {flung.sum()} flung out, {drops.sum()} kept at {drop}; {balls.sum()} on the surface at {ball}; {len(keep)} in all, {len(pick)} frames")
    print("temperature percentiles after:", np.percentile(temp[-1][keep], [1, 25, 50, 75, 99]).round())

    # Where each orbit settles at the end: the circle with its angular momentum about Earth.
    _, row = load(files[pick[-1]])
    row = row.astype(float)
    deep = np.argsort(row[:, 8])[: n // 50]
    x, vel = row[:, :3] - row[deep, :3].mean(0), row[:, 3:6] - row[deep, 3:6].mean(0)
    total = float(sys.argv[4]) if len(sys.argv) > 4 else 1.02
    r = np.linalg.norm(x, axis=1)
    h = np.cross(x, vel)
    energy = 0.5 * (vel**2).sum(1) - total * 0.985 / r
    ecc = np.sqrt(np.maximum(0, 1 + 2 * energy * (h**2).sum(1) / (total * 0.985) ** 2))
    peri = (h**2).sum(1) / (total * 0.985) / (1 + ecc)
    orbits = (energy < 0) & (peri > 1.12) & (r > 1.15)
    settles = np.where(orbits, h[:, 2] ** 2 / (total * 0.985), 0)
    settles = np.where((settles > 1.12) & (settles < 12), settles, 0)
    print(f"{orbits.sum()} in orbit at the end, {orbits[keep].sum()} kept; beyond Roche {(settles > 2.9).sum()}")
    p = pos[:, keep]
    # Beyond the reach drawn, held at its edge.
    reach = 32.0
    r = np.linalg.norm(p, axis=2, keepdims=True)
    p = np.where(r > reach, p * reach / np.maximum(r, 1e-9), p)
    # Companded: fine near Earth, coarse far out: q = sign(x) * sqrt(|x|/reach) * 32767.
    q = np.round(np.sign(p) * np.sqrt(np.abs(p) / reach) * 4095).astype(np.int32)
    heat = np.round(np.clip((temp[:, keep] - 1000) / 9000, 0, 1) ** 0.5 * 255).astype(np.int32)
    head = json.dumps({"count": len(keep), "times": [round(float(t)) for t in times], "reach": reach, "ball": ball, "drop": drop}).encode()
    kind = kinds[keep]
    order = np.lexsort((np.linalg.norm(p[-1], axis=1), kind))
    q, heat, kind = q[:, order], heat[:, order], kind[order]
    # As the change in pace since the keyframe before, low bytes then high: small, so it packs.
    d = np.diff(np.concatenate([np.zeros_like(q[:2]), q]), 2, axis=0).astype("<i2")
    split = d.reshape(-1, 1).view(np.uint8)
    warm = np.diff(np.concatenate([np.zeros_like(heat[:1]), heat]), axis=0).astype(np.uint8)
    body = kind.tobytes() + split[:, 0].tobytes() + split[:, 1].tobytes() + warm.tobytes()
    pad = b" " * ((-(len(head) + 4 + len(kind))) % 4)
    start = len(head + pad).to_bytes(4, "little") + head + pad + body
    start += b"\0" * (-len(start) % 4)
    raw = start + settles[keep][order].astype("<f4").tobytes()
    out.write_bytes(zlib.compress(raw, 9))
    describe(out, n, len(keep), times)
    print(f"{len(raw) / 1e6:.2f} MB, {out.stat().st_size / 1e6:.2f} MB compressed")


main()
