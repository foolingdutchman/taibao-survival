import argparse
import asyncio
import json
from pathlib import Path

try:
    import edge_tts
except ImportError as error:
    raise SystemExit("edge-tts is required. Install it with: pip install edge-tts") from error


ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "game-text.json"
OUTPUT = ROOT / "assets" / "processed"


async def generate(voice: str, rate: str, pitch: str) -> None:
    text = json.loads(SOURCE.read_text(encoding="utf-8"))
    lines = (text["meta"]["introLine1"], text["meta"]["introLine2"])
    OUTPUT.mkdir(parents=True, exist_ok=True)

    for index, line in enumerate(lines, start=1):
        target = OUTPUT / f"intro-line-{index}.mp3"
        communicate = edge_tts.Communicate(line, voice, rate=rate, pitch=pitch)
        await communicate.save(str(target))
        print(f"Generated {target.name} with {voice}.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate opening narration from game-text.json.")
    parser.add_argument("--voice", default="zh-CN-YunxiNeural", help="edge-tts male voice name")
    parser.add_argument("--rate", default="-4%", help="Speech rate, for example -10%% or +5%%")
    parser.add_argument("--pitch", default="-10Hz", help="Voice pitch, for example -10Hz or +5Hz")
    args = parser.parse_args()
    asyncio.run(generate(args.voice, args.rate, args.pitch))


if __name__ == "__main__":
    main()
