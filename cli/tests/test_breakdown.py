from __future__ import annotations

from spa.breakdown import break_down, summarise_groups, worst_group_line
from spa.report import Scored

POSITIVE = Scored("x", {"positive": 0.9, "neutral": 0.07, "negative": 0.03})
NEGATIVE = Scored("x", {"positive": 0.05, "neutral": 0.15, "negative": 0.8})


def test_puts_the_largest_negative_share_first_then_the_bigger_group() -> None:
    results = [POSITIVE, NEGATIVE, POSITIVE, NEGATIVE, NEGATIVE, POSITIVE]
    breakdown = break_down(results, "product", ["mug", "lamp", "mug", "vase", "vase", ""])

    assert [(group.name, group.total) for group in breakdown.groups] == [
        ("vase", 2),
        ("lamp", 1),
        ("mug", 2),
    ]
    assert breakdown.blank == 1


def test_names_the_group_with_the_largest_negative_share() -> None:
    breakdown = break_down([NEGATIVE, POSITIVE, NEGATIVE], "product", ["mug", "mug", "lamp"])
    assert worst_group_line(breakdown.groups) == (
        "The largest negative share was in lamp: 1 of 1 (100.0%)."
    )


def test_names_no_group_when_the_lead_is_shared_or_nothing_read_negative() -> None:
    values = ["mug", "lamp"]
    assert worst_group_line(break_down([NEGATIVE, NEGATIVE], "product", values).groups) is None
    assert worst_group_line(break_down([POSITIVE, POSITIVE], "product", values).groups) is None
    assert worst_group_line([]) is None


def test_lines_up_the_groups_for_the_terminal() -> None:
    breakdown = break_down([NEGATIVE, POSITIVE, POSITIVE], "product", ["mug", "lamp", ""])
    assert summarise_groups(breakdown).splitlines() == [
        "By product",
        "",
        "                 positive   neutral  negative",
        "  mug         1      0.0%      0.0%    100.0%",
        "  lamp        1    100.0%      0.0%      0.0%",
        "  1 left out because the product was blank",
    ]
