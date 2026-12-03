"""The four "What do you make?" answers: same ids and first prompts as the dashboard, and safe lookups."""

from __future__ import annotations

import re
from pathlib import Path
from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from deno_api.v1.me import _stored_persona
from deno_api.v1.schemas import MeUpdate
from deno_studio import personas

ROOT = Path(__file__).resolve().parents[3]
DASHBOARD = (ROOT / "web" / "lib" / "v2" / "dashboard.ts").read_text(encoding="utf-8")


def test_same_choices_as_the_dashboard() -> None:
    web_ids = re.findall(r"\{ id: '(\w+)', title:", DASHBOARD)
    assert sorted(web_ids) == sorted(personas.PERSONA_IDS) == sorted(personas.PERSONAS)


@pytest.mark.parametrize("pid", personas.PERSONA_IDS)
def test_first_prompts_match_the_dashboard(pid: str) -> None:
    # The dashboard's prompt ends with an open slot ("...: "); ours is the same sentence, finished.
    block = DASHBOARD.split(f"  {pid}: [", 1)[1].split("],", 1)[0]
    web = [
        re.sub(r"[.:]\s*(My niche is|Our niche is|My market is|The file is)?:?\s*$", "", t).rstrip(": ")
        for t in re.findall(r"text: [\"'](.+?)[\"'] \}", block)
    ]
    ours = personas.PERSONAS[pid]["first_prompts"]
    assert len(web) == len(ours) == 3
    for w, o in zip(web, ours, strict=True):
        assert o.startswith(w.split(",")[0][:30]), (w, o)


def test_lookup_rejects_unknown_values() -> None:
    assert personas.persona("youtube") is not None
    assert personas.persona("admin") is None
    assert personas.persona(None) is None


def test_profile_update_accepts_only_the_four_choices() -> None:
    assert MeUpdate(persona="founders").persona == "founders"
    assert MeUpdate(persona=None).persona is None
    with pytest.raises(ValidationError):
        MeUpdate(persona="hacker")  # type: ignore[arg-type]


def test_a_strange_stored_value_does_not_break_get_me() -> None:
    assert _stored_persona(SimpleNamespace(studio_prefs={"persona": "personal"})) == "personal"
    assert _stored_persona(SimpleNamespace(studio_prefs={"persona": "<script>"})) is None
    assert _stored_persona(SimpleNamespace(studio_prefs=None)) is None
