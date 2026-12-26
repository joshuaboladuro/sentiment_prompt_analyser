"""Percentages that add up to exactly 100.0%."""

from __future__ import annotations

import math

TENTHS_IN_WHOLE = 1000


def share_tenths(shares: list[float]) -> list[int]:
    """Convert shares of a whole to tenths of a percent that total exactly 1000.

    Rounding each share on its own can give 99.9% or 100.1% in total, so the
    leftover tenths go to the shares that lost the most when rounded down. In a
    tie the largest share comes first, so 4 of 6 reads 66.7% and not 66.6%. The
    web app rounds the same way.
    """
    total = sum(shares)
    exact = [share / total * TENTHS_IN_WHOLE for share in shares]
    tenths = [math.floor(value) for value in exact]

    leftover = TENTHS_IN_WHOLE - sum(tenths)
    # Rounded, because equal fractions come out of the division a hair apart.
    lost = [round(value - floor, 6) for value, floor in zip(exact, tenths, strict=True)]
    by_lost_fraction = sorted(
        range(len(shares)), key=lambda index: (lost[index], exact[index]), reverse=True
    )
    for index in by_lost_fraction[:leftover]:
        tenths[index] += 1
    return tenths


def format_tenths(tenths: int) -> str:
    return f"{tenths / 10:.1f}"
