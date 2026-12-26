"""The split of each group in a CSV column, such as every product or region."""

from __future__ import annotations

from collections import Counter
from dataclasses import dataclass

from .models import LABELS
from .percent import format_tenths, share_tenths
from .report import Scored


@dataclass(frozen=True)
class Group:
    name: str
    counts: Counter[str]

    @property
    def total(self) -> int:
        return self.counts.total()

    @property
    def negative_share(self) -> float:
        return self.counts["negative"] / self.total

    @property
    def percents(self) -> dict[str, str]:
        """The share of the group with each top label, totalling 100.0."""
        tenths = share_tenths([self.counts[label] for label in LABELS])
        return {label: format_tenths(value) for label, value in zip(LABELS, tenths, strict=True)}


@dataclass(frozen=True)
class Breakdown:
    column: str
    # Largest negative share first, the bigger group on a tie.
    groups: list[Group]
    # Messages left out because their cell was blank.
    blank: int


def break_down(results: list[Scored], column: str, values: list[str]) -> Breakdown:
    counts: dict[str, Counter[str]] = {}
    for result, value in zip(results, values, strict=True):
        if value:
            counts.setdefault(value, Counter())[result.label] += 1
    groups = [Group(name, labels) for name, labels in counts.items()]
    groups.sort(key=lambda group: (-group.negative_share, -group.total))
    return Breakdown(column, groups, values.count(""))


def worst_group_line(groups: list[Group]) -> str | None:
    """Name the group with the largest negative share, or None when no single one leads."""
    if not groups:
        return None
    worst, *others = groups
    if worst.negative_share == (others[0].negative_share if others else 0):
        return None
    return (
        f"The largest negative share was in {worst.name}: "
        f"{worst.counts['negative']} of {worst.total} ({worst.percents['negative']}%)."
    )


def summarise_groups(breakdown: Breakdown) -> str:
    """One line per group for the terminal: its size and its three percentages."""
    names = [group.name for group in breakdown.groups]
    width = max(map(len, [breakdown.column, *names]))
    lines = [
        f"By {breakdown.column}",
        "",
        f"  {'':<{width}}{'':>6}" + "".join(f"{label:>10}" for label in LABELS),
    ]
    for group in breakdown.groups:
        shares = "".join(f"{group.percents[label]:>9}%" for label in LABELS)
        lines.append(f"  {group.name:<{width}}{group.total:>6}{shares}")
    if breakdown.blank:
        lines.append(f"  {breakdown.blank} left out because the {breakdown.column} was blank")
    return "\n".join(lines)
