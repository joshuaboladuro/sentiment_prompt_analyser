"""Score messages for sentiment and emotion with the models the web app uses.

spa reviews.csv
spa reviews.csv --column review -o scored.csv
spa --text "Thanks so much, the new update is brilliant"
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

from .files import read_messages, write_csv
from .models import Embedder, EmotionHead, SentimentModel
from .report import CSV_HEADER, Scored, summarise, to_row

REPO_MODELS = Path(__file__).resolve().parents[2] / "frontend" / "public" / "models"


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="spa",
        description="Score messages for sentiment and emotion. Everything runs on this machine.",
    )
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument(
        "file", nargs="?", type=Path, help="a .csv file or a text file with one message per line"
    )
    source.add_argument("--text", help="score one message instead of a file")
    parser.add_argument("--column", help="CSV column to read, by header (default: the first)")
    parser.add_argument(
        "-o", "--output", type=Path, help="where to write the results (default: <file>.scored.csv)"
    )
    parser.add_argument("--no-emotions", action="store_true", help="skip the emotion model")
    parser.add_argument(
        "--models",
        type=Path,
        default=Path(os.environ.get("SPA_MODELS", REPO_MODELS)),
        help="folder holding the model files (default: frontend/public/models in this repo)",
    )
    return parser


def score(texts: list[str], models_dir: Path, with_emotions: bool) -> list[Scored]:
    sentiment = SentimentModel(models_dir)
    if not with_emotions:
        return [Scored(text, sentiment.score(text)) for text in texts]

    embedder = Embedder(models_dir)
    emotions = EmotionHead(models_dir)
    return [
        Scored(text, sentiment.score(text), emotions.clearest(embedder.embed(text)))
        for text in texts
    ]


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    if not (args.models / "sentiment").is_dir():
        print(f"spa: no models found in {args.models}", file=sys.stderr)
        return 1

    try:
        texts = [args.text] if args.text is not None else read_messages(args.file, args.column)
    except (OSError, ValueError) as error:
        print(f"spa: {error}", file=sys.stderr)
        return 1
    if not any(text.strip() for text in texts):
        print("spa: no messages to score", file=sys.stderr)
        return 1

    results = score(texts, args.models, with_emotions=not args.no_emotions)
    if args.text is not None:
        print_one(results[0])
        return 0

    output = args.output or args.file.with_suffix(".scored.csv")
    write_csv(output, CSV_HEADER, [to_row(result) for result in results])
    print(summarise(results))
    print(f"\nWrote {output}")
    return 0


def print_one(result: Scored) -> None:
    for label, percent in result.percents.items():
        print(f"{label:<9}{percent:>6}%")
    if result.emotion:
        print(f"{'emotion':<9}{result.emotion.label} {result.emotion.score * 100:.1f}%")


if __name__ == "__main__":
    sys.exit(main())
