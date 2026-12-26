from __future__ import annotations

import pytest

from spa.percent import format_tenths, share_tenths


def test_equal_thirds_still_total_one_hundred() -> None:
    assert share_tenths([1 / 3, 1 / 3, 1 / 3]) == [334, 333, 333]


def test_leftover_goes_to_the_share_that_lost_most() -> None:
    assert share_tenths([0.33349, 0.33342, 0.33309]) == [334, 333, 333]
    assert share_tenths([0.33309, 0.33342, 0.33349]) == [333, 333, 334]


def test_a_tied_leftover_goes_to_the_largest_share() -> None:
    assert share_tenths([1, 1, 4]) == [167, 166, 667]
    assert share_tenths([4, 1, 1]) == [667, 167, 166]


@pytest.mark.parametrize(
    "shares",
    [
        [0.9, 0.07, 0.03],
        [0.12345, 0.54321, 0.33334],
        [1.0, 0.0, 0.0],
        [13, 10, 7],
        [1, 1, 1, 1, 1, 1],
    ],
)
def test_always_totals_one_thousand(shares: list[float]) -> None:
    assert sum(share_tenths(shares)) == 1000


def test_shares_need_not_add_up_to_one() -> None:
    assert share_tenths([13, 10, 7]) == [434, 333, 233]


def test_format_keeps_one_decimal() -> None:
    assert format_tenths(1000) == "100.0"
    assert format_tenths(7) == "0.7"
