"""Inspect decoded offline frames for two seeds and every supported flag."""

import argparse
import base64
import io

import numpy as np
from PIL import Image, ImageDraw

from backend.media import runtime
from backend.schema import ROOT, registry
from backend.variation import by_code, questions, remix


def run(start=0, stop=None):
    templates = registry()
    flag = next(t for t in templates if t["id"] == "flag")
    sheet = Image.new("RGB", (1000, 25 * 91), "#1d1e2a")
    draw = ImageDraw.Draw(sheet)
    with runtime() as page:

        def frames(scene, ticks):
            return page.evaluate(
                "async ([c,t])=>{await load(c);return t.map(frame)}",
                [
                    scene
                    | {
                        "width": 300,
                        "height": 300,
                        "hud": False,
                        "sparks": False,
                        "caption": "",
                    },
                    ticks,
                ],
            )

        if start == 0:
            decoded = set()
            for i in range(len(by_code)):
                scene = flag["defaults"] | {
                    "seed": i,
                    "rounds": 1,
                    "duration": 1,
                    "distinct_flags": False,
                }
                key = questions(scene)[0]
                decoded.add(key)
                data = frames(scene, [27])[0]
                img = Image.open(io.BytesIO(base64.b64decode(data))).crop(
                    (41, 69, 259, 231)
                )
                assert np.asarray(img).std() > 3, key
                x, y = i % 10 * 100, i // 10 * 91
                sheet.paste(img.resize((96, 72)), (x, y))
                draw.text((x + 2, y + 72), key.upper(), fill="white")
            assert decoded == set(by_code)
            sheet.save(ROOT / "storage/flags-review.jpg", quality=93)
            print(f"Decoded {len(by_code)} flags", flush=True)
        templates = templates[start:stop]
        if not templates:
            raise ValueError("No templates selected")
        unchanged = []
        unchanged_raw = []
        for t in templates:

            def sample(seed, t=t):
                c = t["defaults"] | remix(seed, t) | {"duration": 3, "seed": seed}
                return frames(c, [13, 39, 81])

            first = sample(42)
            if first == sample(43):
                unchanged.append(t["id"])
            original = t["defaults"] | {"duration": 3, "seed": 42}
            baseline = frames(original, [13, 39, 81])
            assert first == baseline, t["id"]
            if baseline == frames(original | {"seed": 43}, [13, 39, 81]):
                unchanged_raw.append(t["id"])
        print(
            f"Compared {len(templates)} templates. Identical frame sequences: {unchanged}",
            flush=True,
        )
        print(f"Identical with just the seed changed: {unchanged_raw}", flush=True)
        assert not unchanged and not unchanged_raw


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--start", type=int, default=0)
    parser.add_argument("--stop", type=int)
    args = parser.parse_args()
    run(args.start, args.stop)
