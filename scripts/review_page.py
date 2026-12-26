"""Offline playback of the latest QA-passing production per reviewed recipe."""

import json
import re
from html import escape
from pathlib import Path

HEAD = """<!doctype html><html lang="en"><meta charset="utf-8"><title>Simulation Studio · Render checks</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box}body{color:#efeff5;background:#101116;max-width:1140px;margin:auto;padding:24px;font:16px/1.5 system-ui}h1{font-size:24px;letter-spacing:-.5px}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:22px}
article{background:#1c1d25;border-radius:12px;overflow:hidden;border:1px solid #333540}section{padding:12px}
b{display:block}video{width:100%;aspect-ratio:9/16;background:black;display:block}
a{color:#c2bcff;margin-right:14px}small{display:block;color:#c0c5d4;margin:4px 0 10px}p{color:#c0c5d4}
input{padding:10px 15px;background:#20232b;border:1px solid #555864;border-radius:6px;color:white;font-size:16px;width:min(100%,490px);margin-bottom:24px}
</style><h1>Simulation Studio · Render checks</h1><p>Latest passing export per reviewed recipe. The notes describe the original footage. Compare each adaptation with its reference rule.</p>
<input type=search aria-label="Search clips" placeholder="Search by ID, title or mechanic">
<main>"""

FOOT = """</main><script>
const query=document.querySelector("input");
query.oninput=()=>document.querySelectorAll("article").forEach(a=>a.hidden=!a.textContent.toLowerCase().includes(query.value.toLowerCase().trim()));
const io=new IntersectionObserver(entries=>entries.forEach(({isIntersecting,target})=>{if(isIntersecting){target.preload='metadata';io.unobserve(target)}}));
document.querySelectorAll("video").forEach(v=>{io.observe(v);v.onplay=()=>document.querySelectorAll("video").forEach(other=>{if(other!==v)other.pause()})});
</script></html>"""


def build(root: Path, ledger: list[dict]) -> dict:
    by_cut = {cut: row for row in ledger for cut in row["files"]}
    clips = {}
    skipped = []
    for manifest in sorted(
        root.glob("produce-*/manifest.json"), key=lambda p: p.stat().st_mtime_ns
    ):
        if (
            not re.fullmatch(r"produce-[a-f0-9]{64}", manifest.parent.name)
            or manifest.parent.is_symlink()
            or manifest.is_symlink()
        ):
            continue
        try:
            data = json.loads(manifest.read_text())
            refs = data.get("references", [])
            if not refs:
                continue
            for i, job in enumerate(data["ids"]):
                ref = refs[i % len(refs)]
                row = by_cut.get(ref)
                if not row or not re.fullmatch("[a-f0-9]{32}", job):
                    continue
                base = manifest.parent / job
                files = [base.with_suffix(ext) for ext in (".mp4", ".json", ".qa.json")]
                if not all(
                    p.is_file() and not p.is_symlink() and p.stat().st_size > 0
                    for p in files
                ):
                    continue
                if json.loads(files[2].read_text()).get("passed") is not True:
                    continue
                scene = json.loads(files[1].read_text())
                if scene["template"] != row["template"] or scene != data["scenes"][i]:
                    continue
                report = data["preflight"][i]
                when = report.get("chamber", {}).get("burstAt")
                note = (
                    f"Burst at {when:.2f}s"
                    if when is not None
                    else escape(str(report.get("result", {}).get("label", "Complete")))
                )
                path = base.relative_to(root).as_posix()
                clips[
                    row["files"][0]
                ] = f"""<article><video playsinline controls preload="none" src="{path}.mp4"></video><section>
<b>{escape(str(scene["name"]))}</b><small>{escape(ref)} · Seed {int(scene["seed"])} · {note}</small>
<a href="{path}.mp4" download>MP4</a><a href="{path}.json">Scene</a><a href="{path}.qa.json">QA</a>
<details><summary>Reference rule</summary>{escape(row["observation"])}<small>Covered cuts · {escape(", ".join(row["files"]))}</small></details></section></article>"""
        except (OSError, ValueError, IndexError, TypeError, KeyError, AttributeError):
            skipped.append(str(manifest))
    if not clips:
        raise ValueError(
            "No completed reviewed exports found. Run produce --reference first."
        )
    page = root / "review.html"
    if page.exists() and (
        page.is_symlink() or not page.read_text().startswith(HEAD[:100])
    ):
        raise ValueError("The review.html path is already in use")
    if page.is_symlink():
        raise ValueError("Invalid review page path")
    page.write_text(HEAD + "".join(clips[key] for key in sorted(clips)) + FOOT)
    return {
        "page": str(page.resolve()),
        "clips": len(clips),
        "skipped_manifests": skipped,
    }
