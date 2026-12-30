import base64
import json
import os
import subprocess as sp
import wave
from contextlib import contextmanager
from fractions import Fraction
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

from .schema import ROOT, Scene
from .variation import FLAG_DIR, by_code


@contextmanager
def runtime():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("STUDIO_CHROME"))
        try:
            page = browser.new_page()
            page.route("**/*", lambda route: route.abort())

            def flag(route):
                code = route.request.url.rsplit("/", 1)[-1].removesuffix(".svg")
                if code not in by_code:
                    route.abort()
                    return
                route.fulfill(
                    path=FLAG_DIR / f"{code}.svg",
                    content_type="image/svg+xml",
                    headers={"Access-Control-Allow-Origin": "*"},
                )

            page.route("https://studio.invalid/api/v1/flags/*.svg", flag)
            page.add_script_tag(path=ROOT / "dist/runtime.js")
            yield page
        finally:
            browser.close()


# Each partial specifies frequency ratio, relative gain and decay per second.
IMPACT_TONES = json.loads((ROOT / "packages/impact-tones.json").read_text())


def mix(path, c, cues):
    rate = 48000
    signal = np.zeros(rate * c.duration, dtype=np.float32)
    t = np.arange(rate // 3) / rate
    profile = IMPACT_TONES.get(c.wake_style) if c.template == "field_rotor" else None
    if profile:
        sustain = np.arange(rate) / rate
        envelopes = [
            (ratio, gain * np.exp(-decay * sustain) * np.minimum(sustain * 500, 1))
            for ratio, gain, decay in profile
        ]
    prev = -1
    for e in cues:
        if e.get("gain") == 0:
            continue
        if e["kind"] not in ("burst", "finish") and e["time"] - prev < 0.04:
            continue
        prev = e["time"]
        start = round(prev * rate)
        if profile and e["kind"] == "impact":
            part = signal[start : start + rate]
            phase = 2 * np.pi * e["hz"] * sustain[: len(part)]
            for ratio, envelope in envelopes:
                if e["hz"] * ratio < 20000:
                    part += np.sin(phase * ratio) * envelope[: len(part)]
            continue
        if "sweep" in e:
            # Two linear frequency ramps match the preview's 0.15 s segments.
            middle, end = e["sweep"]
            slope = (middle - e["hz"]) / 0.15
            delta = (end - middle) / 0.15 - slope
            phase = (
                2
                * np.pi
                * (
                    e["hz"] * t
                    + slope * t**2 / 2
                    + delta * np.maximum(0, t - 0.15) ** 2 / 2
                    - (delta + slope) * np.maximum(0, t - 0.3) ** 2 / 2
                )
            )
            tone = (
                np.sin(phase) * np.minimum(t * 500, 1) * np.clip((1 / 3 - t) * 30, 0, 1)
            )
            part = signal[start : start + len(t)]
            part += tone[: len(part)] * e.get("gain", 1)
            continue
        phase = 2 * np.pi * e["hz"] * t
        tone = (
            (np.sin(phase) + 0.26 * np.sin(4.01 * phase) * np.exp(-42 * t))
            * np.exp(-16 * t)
            * np.minimum(t * 600, 1)
        )
        if e["kind"] == "burst":
            # A falling fundamental and two short metallic overtones.
            sweep = 2 * np.pi * (145 * t - 165 * t**2)
            tone = np.minimum(t * 500, 1) * (
                1.8 * np.sin(sweep) * np.exp(-8 * t)
                + 0.36
                * (np.sin(2400 * np.pi * t) + np.sin(3600 * np.pi * t))
                * np.exp(-24 * t)
            )
        part = signal[start : start + len(t)]
        part += tone[: len(part)] * e.get("gain", 1)
    with wave.open(str(path), "wb") as f:
        f.setparams((1, 2, rate, 0, "NONE", ""))
        f.writeframes(
            (signal * (24576 * c.volume / max(1, np.abs(signal).max())))
            .astype("<i2")
            .tobytes()
        )


def output(*args):
    return sp.check_output(args, timeout=60, stderr=sp.PIPE)


def inspect(path: Path, c: Scene):
    probe = json.loads(
        output(
            "ffprobe",
            "-v",
            "error",
            "-show_streams",
            "-show_format",
            "-of",
            "json",
            path,
        )
    )
    v = next(s for s in probe["streams"] if s["codec_type"] == "video")
    duration = float(probe["format"]["duration"])
    checks = {
        "dimensions": (v["width"], v["height"]) == (c.width, c.height),
        "fps": Fraction(v["avg_frame_rate"]) == c.fps,
        "duration": abs(duration - c.duration) < 0.1,
        "audio": any(s["codec_type"] == "audio" for s in probe["streams"]) == c.audio,
    }
    frames = (
        np.frombuffer(
            output(
                "ffmpeg",
                "-v",
                "error",
                "-xerror",
                "-i",
                path,
                "-an",
                "-vf",
                "fps=4,scale=160:160",
                "-pix_fmt",
                "gray",
                "-f",
                "rawvideo",
                "-",
            ),
            np.uint8,
        )
        .reshape(-1, 160, 160)
        .astype(np.float32)
    )
    checks["visible"] = bool(frames.std(axis=(1, 2)).min() > 1)
    motion = np.abs(np.diff(frames, axis=0)).mean(axis=(1, 2))
    warnings = []
    if (motion < 0.02).mean() > 0.3:
        warnings.append("Repeated samples • check velocity")
    peak = None
    if c.audio:
        pcm = np.frombuffer(
            output(
                "ffmpeg",
                "-v",
                "error",
                "-xerror",
                "-i",
                path,
                "-vn",
                "-f",
                "f32le",
                "-",
            ),
            np.float32,
        )
        peak = float(np.max(np.abs(pcm)))
        if peak > 1 or (c.volume and peak < 0.0001):
            warnings.append("Check volume and clipping")
    return {
        "checks": checks,
        "passed": all(checks.values()),
        "warnings": warnings,
        "seconds": duration,
        "peak": peak,
        "motion": float(motion.mean()),
        "codec": v["codec_name"],
        "fps": c.fps,
        "width": v["width"],
        "height": v["height"],
    }


def render(c, tmp, report):
    mp4 = c.format == "mp4"
    raw = tmp / ("silent." + c.format)
    wav = tmp / "mix.wav"
    final = tmp / ("video." + c.format)
    with runtime() as page:
        data = c.model_dump()
        qa = page.evaluate("x=>check(x)", data)
        page.evaluate("x=>load(x)", data)
        args = [
            "ffmpeg",
            "-v",
            "error",
            "-xerror",
            "-f",
            "image2pipe",
            "-framerate",
            str(c.fps),
            "-c:v",
            "mjpeg",
            "-i",
            "pipe:0",
            "-pix_fmt",
            "yuv420p",
            "-threads",
            "2",
            "-crf",
            str(c.quality),
        ]
        args += (
            ["-c:v", "libx264", "-preset", "veryfast"]
            if mp4
            else ["-c:v", "libvpx-vp9", "-b:v", "0", "-cpu-used", "5"]
        )
        with sp.Popen([*args, raw], stdin=sp.PIPE) as proc:
            try:
                for i in range(c.duration * c.fps):
                    blob = base64.b64decode(page.evaluate("i=>frame(i)", i))
                    assert proc.stdin
                    proc.stdin.write(blob)
                    report(i + 1)
                assert proc.stdin
                proc.stdin.close()
                if proc.wait(timeout=60):
                    raise RuntimeError("Encoder failed")
            finally:
                if proc.poll() is None:
                    proc.kill()
        if c.audio:
            mix(wav, c, page.evaluate("cues()"))
    args = ["ffmpeg", "-v", "error", "-i", raw]
    if c.audio:
        args += ["-i", wav, "-c:a", "aac" if mp4 else "libopus"]
    output(*args, "-c:v", "copy", *(["-movflags", "+faststart"] if mp4 else []), final)
    result = inspect(final, c)
    result["simulation"] = qa
    if not result["passed"]:
        raise ValueError(json.dumps(result))
    import io

    thumb = Image.open(
        io.BytesIO(
            output(
                "ffmpeg",
                "-v",
                "error",
                "-ss",
                str(c.duration * 0.4),
                "-i",
                final,
                "-frames:v",
                "1",
                "-f",
                "image2pipe",
                "-vcodec",
                "png",
                "-",
            )
        )
    )
    thumb.thumbnail((540, 960))
    thumb.save(tmp / "thumbnail.png")
    return final, result
