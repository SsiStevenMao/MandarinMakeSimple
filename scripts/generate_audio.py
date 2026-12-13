import asyncio
import json
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "lessons.json"
AUDIO_DIR = ROOT / "audio"
VOICE = "zh-CN-XiaoxiaoNeural"


def collect_phrases(data: dict) -> dict[str, str]:
    phrases: dict[str, str] = {}
    for lesson in data["lessons"]:
        for side in lesson["sides"]:
            for ex in side["examples"]:
                if ex.get("audio") and ex.get("zh"):
                    phrases[ex["audio"]] = ex["zh"]
        for q in lesson["quiz"]:
            if q.get("answerAudio") and q.get("answerZh"):
                phrases[q["answerAudio"]] = q["answerZh"]
    return phrases


async def synth_one(key: str, text: str, sem: asyncio.Semaphore) -> tuple[str, int]:
    out_path = AUDIO_DIR / f"{key}.mp3"
    async with sem:
        communicate = edge_tts.Communicate(text, VOICE)
        await communicate.save(str(out_path))
    return key, out_path.stat().st_size


async def main() -> None:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    phrases = collect_phrases(data)
    sem = asyncio.Semaphore(5)
    results = await asyncio.gather(*(synth_one(k, v, sem) for k, v in phrases.items()))
    total_bytes = sum(size for _, size in results)
    print(f"Generated {len(results)} MP3 files in {AUDIO_DIR} ({total_bytes:,} bytes total)")


if __name__ == "__main__":
    asyncio.run(main())
