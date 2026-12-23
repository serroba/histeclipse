import pytest
from heat_population import windows


def test_centres_wrap_and_average_before_rounding():
    def frame(i):
        values = [-1.0] * (360 * 720)
        for row in [179, 180]:
            for col in [0, 719]:
                values[row * 720 + col] = i + 0.24
        values[177 * 720 + 1] = 0.0
        return values

    base, *means = windows(frame, -1)
    equator = 90 * 360
    assert base[equator] == 21
    assert base[equator + 1] == -1
    assert base[equator + 361] == 0
    assert [m[equator] for m in means] == [59, 139, 219, 299]


def test_rejects_lost_coverage():
    def frame(i):
        return [1.0 if i == 5 else -1.0] * 720

    with pytest.raises(ValueError, match="Invalid resident count"):
        list(windows(frame, -1))
