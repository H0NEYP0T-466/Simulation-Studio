import wave

import numpy as np
import pytest

from backend.media import mix
from backend.schema import Scene


def test_quiet_note_and_pitch_turn_are_audible_at_the_scheduled_times(tmp_path):
    c = Scene(template="rhythm", rhythm_task="Bend", duration=6, volume=0.6)
    note = {"kind": "impact", "hz": 400.0}
    path = tmp_path / "tones.wav"
    mix(
        path,
        c,
        [
            note | {"time": 0.25},
            note | {"time": 0.75, "gain": 0.25},
            note | {"time": 1.25, "sweep": [900, 400]},
        ],
    )
    with wave.open(str(path)) as data:
        rate = data.getframerate()
        signal = np.frombuffer(data.readframes(data.getnframes()), dtype="<i2").astype(
            float
        )

    def portion(t, span=0.04):
        i = round(t * rate)
        return signal[i : i + round(rate * span)]

    assert not signal[: rate // 4].any()
    assert np.linalg.norm(portion(0.75)) / np.linalg.norm(
        portion(0.25)
    ) == pytest.approx(0.25, abs=0.002)

    def frequency(t):
        values = portion(t)
        return np.count_nonzero((values[1:] > 0) & (values[:-1] <= 0)) / 0.04

    assert frequency(1.38) > 800
    assert 400 < frequency(1.26) < 600
    assert 400 < frequency(1.50) < 600
    assert not signal[rate * 2 :].any()
