"""Small numerical checks for the WaterGAP tile builder. Run with pytest scripts/test_watergap.py."""

import numpy as np
import watergap as w


def test_duration_weighted_mean_and_seasonal_flux(monkeypatch):
    class Model(dict):
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

    monkeypatch.setattr(w, "source", lambda _: Model())
    monkeypatch.setattr(w, "check", lambda *_: None)
    months = np.tile(np.arange(1, 13), 20).reshape(240, 1, 1)
    months[12] = 100
    monkeypatch.setattr(w, "frames", lambda *_: [months])
    flow = list(w.monthly("historical", "dis", [1995]))
    recharge = list(w.monthly("historical", "qr", [1995]))
    winter = 12 * 31 + (1 + 99 / 20) * 31 + 2 * 28
    np.testing.assert_allclose(flow[1], winter / 90)
    np.testing.assert_allclose(recharge[1], winter * 86400)
    np.testing.assert_allclose(recharge[0], sum(recharge[1:]))


def test_one_historical_threshold_for_all_windows(monkeypatch):
    def peaks(path, _):
        values = np.arange(1, 21) + (0 if path == "historical" else 5)
        return np.column_stack([values, np.zeros(20), np.full(20, np.nan)])

    monkeypatch.setattr(w, "annual_maxima", peaks)
    rows = list(w.extremes())
    assert len(rows) == 15
    assert rows[0][0] == w.encode(np.array([18.1]))[0]
    assert rows[2].tolist() == [2, 65535, 65535]
    assert rows[-1].tolist() == [7, 65535, 65535]


def test_signed_values_and_missing_are_distinct():
    raw = np.array([-2.0, 0.0, 0.11, 2.0, 200_000.0, np.nan])
    packed = w.encode(raw)
    assert packed[-1] == 65535
    decoded = np.sinh((packed[:-1].astype(float) - 32767) / 1000)
    np.testing.assert_allclose(decoded, raw[:-1], rtol=0.00051, atol=0.00051)
