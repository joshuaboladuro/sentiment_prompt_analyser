"""Percentages that add up to exactly 100.0%."""

from __future__ import annotations

import math

TENTHS_IN_WHOLE = 1000


def share_tenths(shares: list[float]) -> list[int]:
    """Convert shares of a whole to tenths of a percent that total exactly 1000.

    Rounding each share on its own can give 99.9% or 100.1% in total, so the
    leftover tenths go to the shares that lost the most when rounded down. The
    web app rounds the same way.
    """
    total = sum(shares)
    exact = [share / total * TENTHS_IN_WHOLE for share in shares]
    tenths = [math.floor(value) for value in exact]

    leftover = TENTHS_IN_WHOLE - sum(tenths)
    by_lost_fraction = sorted(
        range(len(shares)), key=lambda index: exact[index] - tenths[index], reverse=True
    )
    for index in by_lost_fraction[:leftover]:
        tenths[index] += 1
    return tenths


def format_tenths(tenths: int) -> str:
    return f"{tenths / 10:.1f}"
