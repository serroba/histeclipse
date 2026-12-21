# /// script
# requires-python = "==3.12.*"
# dependencies = ["camb==2.0.5", "numpy==2.5.5", "scipy==1.18.1", "numba==0.68.1"]
# ///
"""uv run scripts/cosmic_web.py. A periodic particle-mesh run for the universe clock.

See docs/cosmic-web.md for units, methods, limitations, attribution and checks.
This is a numerical density field. It contains no galaxy or star catalogue.
"""
import zlib
from pathlib import Path

import camb
import numpy as np
from numba import njit
from scipy import fft
from scipy.integrate import quad

N = 192
BOX = 100.0  # comoving Mpc/h
M = 0.3111
R = 9.14e-5
H = 0.6766
START = 0.01
STEPS = 128
SEED = 1950
OUTPUT = Path(__file__).resolve().parents[1] / "public/textures/web-density-v1.bin"


def write_volume(frames):
    """Store one absolute frame, then lossless periodic displacements by axis."""
    header = b'HISTVOL2\x00planck2018Cosmology\x00camb2000'.ljust(63, b'\x00')
    blocks = [frames[0].astype("<u4").tobytes()]
    for previous, current in zip(frames, frames[1:]):
        fields = []
        for shift in (0, 10, 20):
            diff = (current >> shift) - (previous >> shift)
            delta = ((diff + 512) & 1023).astype("i2") - 512
            assert delta.min() >= -128 and delta.max() <= 127
            fields.append(delta.astype("i1").tobytes())
        fields.append((current >> 30).astype("u1").tobytes())
        blocks.append(b"".join(fields))
    for part, snapshots in enumerate((blocks[:10], blocks[10:])):
        payload = zlib.compress(header + bytes([part]) + b"".join(snapshots))
        assert len(payload) <= 4 * 1024**2
        OUTPUT.with_name(f"web-volume-v2-{part}.bin").write_bytes(payload)


def volume_frame(x, rho, indices):
    """Keep three periodic coordinates and a two-bit density class per tracer."""
    positions = x[:, indices]
    cells = np.rint(positions).astype(int) % N
    density = rho[tuple(cells)]
    level = np.searchsorted([1, 3, 12], density).astype("<u4")
    row, col, depth = (positions * (1024 / N)).astype("<u4") % 1024
    return col | (row << 10) | (depth << 20) | (level << 30)


def hubble(a):
    return np.sqrt(M / a**3 + R / a**4 + (1 - M - R))


def spectrum(k):
    # Planck 2018 VI table 2, final column. k in h/Mpc, P(k) in (Mpc/h)^3.
    params = camb.CAMBparams()
    params.set_cosmology(H0=100 * H, ombh2=0.02242, omch2=0.11933, mnu=0.06)
    params.InitPower.set_params(As=2.105e-9, ns=0.9665)
    params.WantCls = False
    params.set_matter_power(redshifts=[99.0, 0.0], kmax=8.2, nonlinear=False)
    result = camb.get_results(params)
    sigma = result.get_sigma8_0()
    print("CAMB linear sigma8 today", sigma, flush=True)
    assert 0.80 < sigma < 0.82
    wave, epochs, power = result.get_matter_power_spectrum(minkh=0.001, maxkh=12, npoints=2048)
    return np.interp(k, wave, power[epochs.index(99.0)])


def kernels():
    # FFT wavevectors in radians per mesh cell. Set derivative to zero at Nyquist.
    f = np.float32(2 * np.pi) * fft.fftfreq(N).astype("f")
    axes = np.ix_(f, f, f[: N // 2 + 1])
    k2 = sum(x**2 for x in axes)
    k2[0, 0, 0] = 1
    inverse = 1 / k2
    inverse[0, 0, 0] = 0
    # Remove the two CIC windows at large scales. Taper near the mesh limit.
    window = np.sinc(f / (2 * np.pi)) ** 4
    u, v, w = np.ix_(window, window, window[: N // 2 + 1])
    force = inverse * np.exp(-0.25 * k2) / (u * v * w)
    deriv = [np.where(abs(x) >= np.float32(np.pi), 0, x) * 1j for x in axes]
    return deriv, k2, inverse, force


def gradient(field, deriv):
    return np.stack([fft.irfftn(field * axis, workers=4).ravel() for axis in deriv])


def initial(deriv, k2, inverse):
    rng = np.random.default_rng(SEED)
    white = rng.standard_normal((N, N, N), dtype="f")
    cell = BOX / N
    amplitude = np.sqrt(spectrum(np.sqrt(k2) / cell) / cell**3).astype("f")
    amplitude[k2 >= np.pi**2] = 0
    delta = fft.rfftn(white, workers=4) * amplitude
    # Zel'dovich growing mode, f approximately 1 at the initial redshift.
    shift = gradient(delta * inverse, deriv)
    lattice = np.indices(white.shape, dtype="f").reshape(3, -1) + 0.5
    return (lattice + shift) % N, shift * np.float32(START**2 * hubble(START))


@njit
def cic(x, rho, force, deposit):
    """Same eight trilinear weights in both directions. Periodic boundary."""
    acc = np.zeros_like(x) if not deposit else np.zeros((3, 0), dtype=np.float32)
    for p in range(x.shape[1]):
        a, b, c = x[0, p], x[1, p], x[2, p]
        i, j, k = int(a), int(b), int(c)
        for di in range(2):
            wi = a - i if di else 1 - (a - i)
            for dj in range(2):
                wij = wi * (b - j if dj else 1 - (b - j))
                for dk in range(2):
                    weight = wij * (c - k if dk else 1 - (c - k))
                    q = (((i + di) % N * N + (j + dj) % N) * N + (k + dk) % N)
                    if deposit:
                        rho[q] += weight
                    else:
                        for d in range(3):
                            acc[d, p] += weight * force[d, q]
    return acc


def run():
    deriv, k2, inverse, kernel = kernels()
    x, momentum = initial(deriv, k2, inverse)
    rho = np.zeros((N, N, N), dtype="f")
    times = np.geomspace(START, 1, STEPS + 1)
    half = np.sqrt(times[:-1] * times[1:])
    # Track the same particles each time. Sample uniformly from a wider
    # slab so particles can drift into and out of the projected density slice.
    candidates = np.flatnonzero(np.abs(x[2] - N / 2) < 40)
    sample = np.random.default_rng(SEED + 1).choice(candidates, size=49152, replace=False)
    # Sample the central volume once. The same IDs move freely across the
    # initial selection boundary. Keep the camera inside the well-sampled core.
    core = np.flatnonzero(((x - N / 2) ** 2).sum(axis=0) < (N * 0.48) ** 2)
    tracers = np.random.default_rng(SEED + 2).choice(core, size=180224, replace=False)
    volume = []
    tracks = []
    frames = []
    first = None
    for i, a in enumerate(times):
        rho.fill(0)
        cic(x, rho.ravel(), momentum, True)
        assert np.isfinite(rho).all() and abs(rho.mean(dtype=float) - 1) < 1e-6
        if i % 8 == 0:
            volume.append(volume_frame(x, rho, tracers))
            slab = rho[:, :, 84:108].mean(axis=2)
            field = np.log(np.maximum(slab, 1e-4))
            # Amplify small early contrasts so the initial perturbations remain visible.
            contrast = max(0.07, field.std())
            frames.append(np.clip(105 + 42 * (field - field.mean()) / contrast, 0, 255).round().astype("u1"))
            # The browser draws column first, row second. 12 bits per
            # periodic coordinate, plus 8 bits of soft slab membership.
            row, col, _ = (x[:, sample] * (4096 / N)).astype("<u4") % 4096
            weight = (255 * np.clip((13 - abs(x[2, sample] - N / 2)) / 2, 0, 1)).round().astype("<u4")
            tracks.append(col | (row << 12) | (weight << 24))
            print(i, "a", round(a, 6), "rms density", rho.std(), "log contrast", contrast, flush=True)
        delta = fft.rfftn(rho - 1, workers=4)
        modes = delta[:3, :3, 1:3]
        if i == 0:
            first = modes.copy()
        if i == STEPS:
            growth = np.vdot(first, modes).real / np.vdot(first, first).real
            print("large-scale growth", growth)
            assert 55 < growth < 100 and rho.std() > 1
            break
        # Canonical momentum p = a^2 dx/d(H0 t). Integrate kick and drift
        # separately so the same scheme also works with nonuniform steps.
        acc = cic(x, rho.ravel(), gradient(delta * kernel, deriv), False)
        lo = half[i - 1] if i else a
        kick = 1.5 * M * quad(lambda s: 1 / (s**2 * hubble(s)), lo, half[i])[0]
        drift = quad(lambda s: 1 / (s**3 * hubble(s)), a, times[i + 1])[0]
        momentum += acc * np.float32(kick)
        x += momentum * np.float32(drift)
        x %= N
    with OUTPUT.open("wb") as output:
        output.write(b'HISTWEB1\x00planck2018Cosmology\x00camb2000'.ljust(64, b'\x00'))
        np.stack(frames).tofile(output)
        np.stack(tracks).astype("<u4").tofile(output)
    write_volume(np.stack(volume))


if __name__ == "__main__":
    run()
