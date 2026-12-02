"""Videos saved without an idea go to the person's "My videos" project (creators have no startup idea)."""

from __future__ import annotations

import asyncio
import uuid
from dataclasses import dataclass, field
from typing import Any

from deno_api import studio_service as svc
from deno_core.db.repositories import Page


@dataclass
class _Project:
    title: str
    id: uuid.UUID = field(default_factory=uuid.uuid4)


class _FakeScope:
    def __init__(self, titles: list[str], page_size: int = 2) -> None:
        self.projects = [_Project(t) for t in titles]
        self.page_size = page_size
        self.created: list[str] = []
        self.profiles = 0

    async def list_projects(self, limit: int = 20, cursor: str | None = None) -> Page[Any]:
        start = int(cursor or 0)
        items = self.projects[start : start + self.page_size]
        more = start + self.page_size < len(self.projects)
        return Page(items, str(start + self.page_size) if more else None)

    async def ensure_profile(self) -> None:
        self.profiles += 1

    async def create_project(self, idea: str) -> _Project:
        self.created.append(idea)
        p = _Project(idea.splitlines()[0])
        self.projects.append(p)
        return p


def _run(scope: _FakeScope) -> uuid.UUID:
    return asyncio.run(svc.default_project_id(scope))  # type: ignore[arg-type]


def test_reuses_existing_my_videos_project_across_pages() -> None:
    scope = _FakeScope(["Idea one", "Idea two", svc.DEFAULT_PROJECT_TITLE])
    assert _run(scope) == scope.projects[2].id
    assert scope.created == []


def test_creates_my_videos_once_when_missing() -> None:
    scope = _FakeScope(["A startup idea"])
    first = _run(scope)
    assert len(scope.created) == 1 and scope.created[0].startswith(svc.DEFAULT_PROJECT_TITLE)
    assert scope.profiles == 1
    # The second save finds the project it just made.
    assert _run(scope) == first
    assert len(scope.created) == 1
