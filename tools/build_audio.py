"""Cut one short mp3 clip per fragment from the verse recitation.

Per-word timings come from the Quran.com API; the cut is done with ffmpeg.
Clips land in site/audio/ and are reused (renamed) by the Anki build.
"""
from __future__ import annotations

import json
import subprocess
import sys

import quran_data as q

ROOT = q.ROOT
MODEL = ROOT / "build" / "model.json"
OUT = ROOT / "site" / "audio"


def cut(fid: str, frag: dict) -> str:
    key = f"{frag['surah']}:{frag['ayah']}"
    first, last = frag["words"]
    dur = frag["timing"]["dur"] / 1000
    fade = f"afade=t=in:d=0.02,afade=t=out:st={max(0, dur - 0.06):.3f}:d=0.06"
    dst = OUT / f"{fid}.mp3"
    cmd = [q.ffmpeg(), "-y", "-loglevel", "error"]
    # The same windows the word timings are measured against.
    if "ayah_end" in frag:
        next_key = f"{frag['surah']}:{frag['ayah_end']}"
        windows = [(key, q.clip_window(key, 1, q.word_count(key))),
                   (next_key, q.clip_window(next_key, 1, q.word_count(next_key)))]
        filters = []
        for i, (ref, (start, end)) in enumerate(windows):
            length = (end - start) / 1000
            cmd += ["-ss", f"{start / 1000:.3f}", "-t", f"{length:.3f}", "-i", str(q.verse_audio_path(ref))]
            # Source files may end before the verse's trailing padding. Keep
            # each segment at its declared length so the second verse stays in sync.
            filters.append(f"[{i}:a]apad=whole_dur={length:.3f}[v{i}]")
        cmd += ["-filter_complex", ";".join(filters + [f"[v0][v1]concat=n=2:v=0:a=1,{fade}"])]
    else:
        start, _ = q.clip_window(key, first, last)
        cmd += ["-ss", f"{start / 1000:.3f}", "-i", str(q.verse_audio_path(key)),
                "-t", f"{dur:.3f}", "-af", fade]
    cmd += ["-ac", "1", "-ar", "44100", "-b:a", "64k", str(dst)]
    subprocess.run(cmd, check=True)
    return f"{dur:.1f}s"


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    model = json.loads(MODEL.read_text("utf8"))
    frags = model["frags"]
    todo = [(fid, f) for fid, f in frags.items() if not (OUT / f"{fid}.mp3").exists() or "--force" in sys.argv]
    print(f"{len(frags)} fragments, {len(todo)} to cut")
    for i, (fid, f) in enumerate(todo, 1):
        d = cut(fid, f)
        if i % 20 == 0 or i == len(todo):
            print(f"  {i}/{len(todo)} {fid} {d}", flush=True)


if __name__ == "__main__":
    main()
