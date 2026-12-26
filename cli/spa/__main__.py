"""Score messages for sentiment and emotion with the models the web app uses.

spa reviews.csv
spa reviews.csv --column review -o scored.csv
spa reviews.csv --by product
spa reviews.csv --format json
spa reviews.csv --themes
spa reviews.csv --themes --report report.md
spa --text "Thanks so much, the new update is brilliant"
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

from .breakdown import break_down, summarise_groups
from .files import Loaded, neutralise_formula, read_file, write_csv, write_json
from .language import LanguageCheck
from .markdown import markdown_report
from .models import Embedder, Emotion, EmotionHead, SentimentModel
from .report import CSV_HEADER, Scored, kept_column_name, summarise, summarise_themes, to_row
from .themes import find_themes, theme_of_each_message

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
    parser.add_argument(
        "--column",
        help="CSV column to read, by header (default: one named text, message, review or similar, "
        "else the first)",
    )
    parser.add_argument(
        "--by",
        metavar="NAME",
        help="CSV column to split the results by, by header, such as product or region",
    )
    parser.add_argument(
        "--format",
        choices=("csv", "json"),
        default="csv",
        help="format for the results file (default: csv)",
    )
    parser.add_argument(
        "-o",
        "--output",
        type=Path,
        help="where to write the results (default: <file>.scored.csv, or <file>.scored.json "
        "with --format json)",
    )
    parser.add_argument("--no-emotions", action="store_true", help="skip the emotion model")
    parser.add_argument(
        "--themes",
        action="store_true",
        help="group the messages by meaning and add a theme column",
    )
    parser.add_argument(
        "--report",
        type=Path,
        metavar="FILE",
        help="also write the summary as a Markdown report, with the split and themes when --by and --themes are given",
    )
    parser.add_argument(
        "--models",
        type=Path,
        default=Path(os.environ.get("SPA_MODELS", REPO_MODELS)),
        help="folder holding the model files (default: frontend/public/models in this repo)",
    )
    return parser


def score(
    texts: list[str], models_dir: Path, with_emotions: bool, with_themes: bool
) -> tuple[list[Scored], list[list[int]] | None]:
    """Score every message, and group them into themes when asked to."""
    sentiment = SentimentModel(models_dir)
    language = LanguageCheck(models_dir)
    emotions: list[Emotion | None] = [None] * len(texts)
    themes = None
    if with_emotions or with_themes:
        embedder = Embedder(models_dir)
        embeddings = [embedder.embed(text) for text in texts]
        if with_emotions:
            head = EmotionHead(models_dir)
            emotions = [head.clearest(embedding) for embedding in embeddings]
        if with_themes:
            themes = find_themes(embeddings)

    results = [
        Scored(text, sentiment.score(text), emotion, language.looks_foreign(text))
        for text, emotion in zip(texts, emotions, strict=True)
    ]
    return results, themes


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    for option in ("by", "themes", "report"):
        if getattr(args, option) and args.text is not None:
            print(f"spa: --{option} needs a file of messages, not --text", file=sys.stderr)
            return 1
    if args.format == "json" and args.text is not None:
        print("spa: --format needs a file of messages, not --text", file=sys.stderr)
        return 1
    if not (args.models / "sentiment").is_dir():
        print(f"spa: no models found in {args.models}", file=sys.stderr)
        return 1

    try:
        loaded = (
            Loaded([args.text])
            if args.text is not None
            else read_file(args.file, args.column, args.by)
        )
    except (OSError, ValueError) as error:
        print(f"spa: {error}", file=sys.stderr)
        return 1
    texts = loaded.messages
    if not any(text.strip() for text in texts):
        print("spa: no messages to score", file=sys.stderr)
        return 1

    results, themes = score(texts, args.models, not args.no_emotions, args.themes)
    if args.text is not None:
        print_one(results[0])
        return 0

    as_csv = args.format == "csv"
    header = CSV_HEADER
    rows = [to_row(result, neutralise_text=as_csv) for result in results]
    if loaded.days and any(loaded.days):
        header = [*header, "date"]
        rows = [[*row, day or ""] for row, day in zip(rows, loaded.days, strict=True)]
    if loaded.groups:
        header = [*header, kept_column_name(args.by, neutralise=as_csv)]
        rows = [
            [*row, neutralise_formula(group) if as_csv else group]
            for row, group in zip(rows, loaded.groups, strict=True)
        ]
    if themes is not None:
        names = theme_of_each_message(texts, themes)
        header = [*header, "theme"]
        rows = [[*row, name or ""] for row, name in zip(rows, names, strict=True)]
    output = args.output or args.file.with_suffix(f".scored.{args.format}")
    if as_csv:
        write_csv(output, header, rows)
    else:
        write_json(output, header, rows)

    breakdown = break_down(results, args.by, loaded.groups) if loaded.groups else None
    print(summarise(results))
    if breakdown:
        print("\n" + summarise_groups(breakdown))
    if themes is not None:
        print("\n" + summarise_themes(texts, themes))
    print(f"\nWrote {output}")
    if args.report:
        args.report.write_text(markdown_report(results, themes, breakdown), encoding="utf-8")
        print(f"Wrote {args.report}")
    return 0


def print_one(result: Scored) -> None:
    for label, percent in result.percents.items():
        print(f"{label:<9}{percent:>6}%")
    if result.emotion:
        print(f"{'emotion':<9}{result.emotion.label} {result.emotion.score * 100:.1f}%")
    if result.foreign:
        print("\nThis may not be in English, where the scores are close to a guess.")


if __name__ == "__main__":
    sys.exit(main())
