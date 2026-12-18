import json
from pathlib import Path
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, model_validator

ROOT = Path(__file__).resolve().parents[1]
templates = {
    "escape_circle": (
        "Orbit Break",
        "Escape",
        "Bounce through the rotating aperture to score.",
        {"count": 16, "speed": 1.4, "gap": 64},
    ),
}


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, allow_inf_nan=False)


class Scene(Strict):
    schema_version: Literal["1.0"] = "1.0"
    template: Literal["escape_circle"] = "escape_circle"
    version: Literal["1.0"] = "1.0"
    name: str = Field(
        "Orbit Break", min_length=1, max_length=64, pattern=r"^[^\x00-\x1f]+$"
    )
    seed: int = Field(42, ge=0, le=2147483647)
    count: int = Field(16, ge=1, le=100, description="Active bodies")
    radius: int = Field(9, ge=3, le=15, description="Body radius")
    gravity: int = Field(240, ge=0, le=700, description="Gravity")
    speed: float = Field(1.4, ge=0.3, le=4, description="Rotation speed")
    gap: int = Field(64, ge=25, le=120, description="Opening angle")
    bounce: float = Field(0.98, ge=0.75, le=1, description="Restitution")
    palette: Literal["Aurora", "Sorbet", "Solar", "Chrome"] = "Aurora"
    background: str = Field("#090d1b", pattern="^#[a-fA-F0-9]{6}$")
    trails: bool = True
    glow: bool = True
    sparks: bool = True
    hud: bool = True
    caption: str = Field("", max_length=40)
    zoom: float = Field(1, ge=0.6, le=1.1)
    audio: bool = True
    volume: float = Field(0.65, ge=0, le=1)
    pitch: int = Field(0, ge=-12, le=12)
    width: int = Field(1080, ge=240, le=2560, multiple_of=2)
    height: int = Field(1920, ge=240, le=2560, multiple_of=2)
    fps: Literal[24, 30, 60] = 30
    duration: int = Field(10, ge=1, le=120)
    quality: int = Field(19, ge=14, le=32)
    format: Literal["mp4", "webm"] = "mp4"

    @model_validator(mode="after")
    def budget(self):
        if self.width * self.height > 3686400:
            raise ValueError("Maximum 3.69 megapixels")
        return self


def registry():
    return [
        dict(
            id=k,
            name=n,
            category=c,
            description=d,
            parameters=list(p),
            defaults=Scene(template=k, name=n, **p).model_dump(),
        )
        for k, (n, c, d, p) in templates.items()
    ]


if __name__ == "__main__":
    (ROOT / "packages/contract.json").write_text(
        json.dumps(
            dict(schema=Scene.model_json_schema(), templates=registry()), indent=2
        )
    )
