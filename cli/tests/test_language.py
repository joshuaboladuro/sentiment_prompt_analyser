from __future__ import annotations

import pytest

from spa.__main__ import REPO_MODELS
from spa.language import LanguageCheck

CHECK = LanguageCheck(REPO_MODELS)


@pytest.mark.parametrize(
    "text",
    [
        "C'est vraiment nul, je ne reviendrai jamais.",
        "El pedido llegó tarde y nadie contestó mis correos",
        "Спасибо",
    ],
)
def test_notices_another_language(text: str) -> None:
    assert CHECK.looks_foreign(text)


@pytest.mark.parametrize(
    "text",
    [
        "nah fam dat ting is peng innit",
        "We had crème brûlée at a little café in Montréal and loved it",
        "Merci beaucoup",
        "👍👍👍 10/10",
        "",
    ],
)
def test_leaves_english_and_very_short_messages_alone(text: str) -> None:
    assert not CHECK.looks_foreign(text)
