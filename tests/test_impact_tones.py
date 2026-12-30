import wave

import numpy as np

from backend.media import IMPACT_TONES, mix
from backend.schema import Scene, registry


def test_impact_profiles_have_distinct_tails_and_preserve_cue_time(tmp_path):
    base = next(t["defaults"] for t in registry() if t["id"] == "field_rotor")
    signatures = set()
    for style in IMPACT_TONES:
        c = Scene.model_validate(base | {"wake_style": style, "duration": 6})
        path = tmp_path / "contact.wav"
        mix(path, c, [{"time": 0.25, "kind": "impact", "hz": 440}])
        with wave.open(str(path)) as f:
            pcm = np.frombuffer(f.readframes(f.getnframes()), dtype="<i2")
        assert not pcm[:12000].any()
        assert pcm[12001:12100].any()
        assert np.abs(pcm).max() <= 24576
        signatures.add(pcm[12000:16000].tobytes())
    assert len(signatures) == len(IMPACT_TONES) >= 30
